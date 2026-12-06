/**
 * The bot itself: routing, shop UI, checkout flows, delivery, referrals, admin.
 *
 * Everything here is a pure function of (update, env-ish deps), so it can be
 * exercised in tests without Telegram, Vercel or a database.
 */

const crypto = require("node:crypto");
const { formatMoney, starsForPrice, grossUp, roundToNaira, applyDiscount } = require("./money");

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
const shortId = (n = 6) =>
  crypto.randomBytes(8).toString("base64url").replace(/[-_]/g, "").slice(0, n).toUpperCase();

function createBot({ tg, store, config, products, paystack, env = process.env, now = () => Date.now() }) {
  const { settings } = config;
  const isAdmin = (id) => config.adminIds.includes(String(id));
  const cur = config.currency;
  const zeroDecimal = ["JPY", "KRW", "XOF"].includes(cur);
  const price = (minor) => formatMoney(minor, cur);

  const bank = {
    bankName: env.BANK_NAME || "",
    accountName: env.BANK_ACCOUNT_NAME || "",
    accountNumber: env.BANK_ACCOUNT_NUMBER || "",
  };
  const hasBank = Boolean(bank.bankName && bank.accountNumber);
  const botUsername = () => config.botUsername || "";

  const referralLink = (code) =>
    botUsername() ? `https://t.me/${botUsername()}?start=ref_${code}` : `(set BOT_USERNAME) ref_${code}`;

  /* ------------------------------ users ------------------------------ */

  async function touchUser(from) {
    const key = `user:${from.id}`;
    let generated = null;
    const user = await store.update(key, (cur) => {
      const base =
        cur ||
        {
          id: from.id,
          joinedAt: now(),
          orders: 0,
          spentMinor: 0,
          referralCode: (generated = shortId(6).toUpperCase()),
          referredBy: null,
          referralEarnings: 0,
          referralSales: 0,
          firstPaidAt: null,
        };
      return {
        ...base,
        firstName: from.first_name || "",
        username: from.username || "",
        lastSeen: now(),
      };
    });
    await store.set(`refcode:${user.referralCode}`, user.id);
    return user;
  }

  const getUser = (id) => store.get(`user:${id}`);

  /* ------------------------------ orders ----------------------------- */

  const newOrderId = () => `X${Date.now().toString(36).slice(-5)}${shortId(3)}`.toUpperCase();

  async function createOrder({ userId, product, method, amountMinor, refCode }) {
    const id = newOrderId();
    const order = {
      id,
      userId,
      productId: product.id,
      productTitle: product.title,
      amountMinor,
      method,
      status: "pending", // pending → awaiting_confirm → paid | cancelled
      refCode: refCode || null,
      createdAt: now(),
      paidAt: null,
      delivered: false,
    };
    await store.set(`order:${id}`, order);
    return order;
  }

  const getOrder = (id) => store.get(`order:${id}`);

  async function firstOrderDiscount(userId) {
    const pct = Number(env.REFERRED_DISCOUNT_PERCENT || 0);
    if (!pct) return 0;
    const user = await getUser(userId);
    if (!user?.referredBy) return 0;
    return pct;
  }

  async function setOrderStatus(id, status, patch = {}) {
    return store.update(`order:${id}`, (o) => (o ? { ...o, status, ...patch } : o));
  }

  async function markPaidAndDeliver(order, chatId) {
    if (!order) return;
    if (order.status === "paid") {
      await tg.sendMessage(chatId, `This order is already paid — here's your access again.`);
      return deliver(order, chatId);
    }
    const paid = await setOrderStatus(order.id, "paid", { paidAt: now() });

    await store.update(`user:${order.userId}`, (u) => {
      if (!u) return u;
      return {
        ...u,
        orders: (u.orders || 0) + 1,
        spentMinor: (u.spentMinor || 0) + order.amountMinor,
        firstPaidAt: u.firstPaidAt || now(),
      };
    });

    await store.update("stats:platform", (s) => {
      const base = s || { revenueMinor: 0, paidOrders: 0, byProduct: {} };
      return {
        ...base,
        revenueMinor: base.revenueMinor + order.amountMinor,
        paidOrders: base.paidOrders + 1,
        byProduct: {
          ...base.byProduct,
          [order.productId]: (base.byProduct[order.productId] || 0) + 1,
        },
      };
    });

    await deliver(paid, chatId);
    await payReferral(paid);
    await notifyAdmins(
      `💸 <b>New sale</b>\n${esc(order.productTitle)} — ${price(order.amountMinor)}\n` +
        `via ${esc(order.method)}\nOrder <code>${order.id}</code>`
    );
  }

  async function deliver(order, chatId) {
    const product = products.find((p) => p.id === order.productId);
    if (!product) return tg.sendMessage(chatId, "Product no longer available — contact support.");
    const d = product.delivery || {};
    await tg.sendMessage(
      chatId,
      `✅ <b>Payment confirmed</b>\n\n<b>${esc(product.title)}</b>\nOrder <code>${order.id}</code>`
    );
    if (d.type === "file" && d.file) {
      const base = (env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
      await tg.sendDocument(chatId, `${base}/${d.file.replace(/^\//, "")}`, d.note || "");
    } else if (d.url) {
      await tg.sendMessage(
        chatId,
        `🔓 <b>Your access</b>\n${esc(d.url)}\n\n${d.note ? esc(d.note) : ""}`.trim()
      );
    }
    if (config.supportHandle) {
      await tg.sendMessage(chatId, `Questions? ${esc(config.supportHandle)}`);
    }
    await store.update(`order:${order.id}`, (o) => (o ? { ...o, delivered: true } : o));
  }

  async function payReferral(order) {
    const buyer = await getUser(order.userId);
    if (!buyer?.referredBy) return;
    const referrer = await getUser(buyer.referredBy);
    if (!referrer) return;
    // Commission only on the buyer's FIRST paid order, and never self-referral.
    const buyerOrders = Object.values(await store.list("order:")).filter(
      (o) => o.userId === buyer.id && o.status === "paid"
    );
    if (buyerOrders.length !== 1) return;
    const cut = Math.round((order.amountMinor * settings.referralPercent) / 100);
    if (cut <= 0) return;
    await store.update(`user:${referrer.id}`, (u) =>
      u
        ? {
            ...u,
            referralEarnings: (u.referralEarnings || 0) + cut,
            referralSales: (u.referralSales || 0) + 1,
          }
        : u
    );
    await tg
      .sendMessage(
        referrer.id,
        `🎉 <b>Referral sale!</b>\n${esc(order.productTitle)} sold — you earned ${price(cut)}.`
      )
      .catch(() => null);
  }

  async function notifyAdmins(text) {
    for (const id of config.adminIds) {
      await tg.sendMessage(id, text).catch(() => null);
    }
  }

  /* ------------------------------ screens ---------------------------- */

  const shopText = () =>
    [
      `🛍 <b>${esc(config.storeName)}</b>`,
      ``,
      `Digital products, delivered instantly to this chat.`,
      ``,
      ...products
        .filter((p) => p.active !== false)
        .map(
          (p) =>
            `${p.emoji || "•"} <b>${esc(p.title)}</b> — ${price(p.price)}${
              p.badge ? ` <i>${esc(p.badge)}</i>` : ""
            }\n   ${esc(p.blurb)}`
        ),
      ``,
      `Pick one to see the details.`,
    ].join("\n");

  const shopKeyboard = () => ({
    inline_keyboard: [
      ...products
        .filter((p) => p.active !== false)
        .map((p) => [
          {
            text: `${p.emoji || "•"} ${p.title} · ${price(p.price)}`,
            callback_data: `v:${p.id}`,
          },
        ]),
      [
        { text: "🎁 Invite & earn", callback_data: "refer" },
        { text: "📦 My orders", callback_data: "orders" },
      ],
    ],
  });

  const methodsFor = (product) => {
    const list = [];
    const f = config.flags.payments;
    if (f.stars) list.push({ id: "stars", label: "⭐ Telegram Stars" });
    if (f.paystack && config.tokens.paystack)
      list.push({ id: "paystack", label: `💳 Card / transfer (${price(grossUp(roundToNaira(product.price), config.settings.paystackFeePercent))})` });
    if (f.transfer && hasBank) list.push({ id: "transfer", label: "🏦 Bank transfer (manual confirm)" });
    return list;
  };

  async function productScreen(chatId, productId, messageId) {
    const p = products.find((x) => x.id === productId && x.active !== false);
    if (!p) return tg.sendMessage(chatId, "That product is not available.");
    const stars = p.starsPerPrice || starsForPrice(p.price, { starsPer100: config.settings.starsPer100 });
    const methods = methodsFor(p);
    const howSoon =
      methods.length > 0
        ? `Choose how to pay:`
        : config.supportHandle
        ? `Payment methods are being connected — DM ${esc(config.supportHandle)} to order now:`
        : `Payment methods are being connected. Check back soon.`;
    const text = [
      `${p.emoji || "🛍"} <b>${esc(p.title)}</b>${p.badge ? ` · <i>${esc(p.badge)}</i>` : ""}`,
      ``,
      esc(p.long || p.blurb),
      ``,
      `💵 Price: <b>${price(p.price)}</b>${config.flags.payments.stars ? ` · ⭐ ${stars} Stars` : ""}`,
      `⚡ Delivery: instant, right here in this chat.`,
      ``,
      howSoon,
    ].join("\n");
    const keyboard = {
      inline_keyboard: [
        ...methods.map((m) => [{ text: m.label, callback_data: `buy:${p.id}:${m.id}` }]),
        [{ text: "← Back to shop", callback_data: "shop" }],
      ],
    };
    if (messageId) {
      return tg.editMessageText(chatId, messageId, text, { reply_markup: keyboard }).catch(() =>
        tg.sendMessage(chatId, text, { reply_markup: keyboard })
      );
    }
    return tg.sendMessage(chatId, text, { reply_markup: keyboard });
  }

  async function referScreen(chatId, user, messageId) {
    const code = user?.referralCode || "—";
    const text = [
      `🎁 <b>Invite & earn ${settings.referralPercent}%</b>`,
      ``,
      `Share your link. When someone buys their first product, you get ` +
        `<b>${settings.referralPercent}%</b> of that sale.`,
      ``,
      `Your link:\n<code>${esc(referralLink(code))}</code>`,
      ``,
      `Sales so far: <b>${user?.referralSales || 0}</b>`,
      `Earned: <b>${price(user?.referralEarnings || 0)}</b>`,
      ``,
      `Payouts go out weekly — keep at least ${price(200000)} to withdraw.`,
    ].join("\n");
    const kb = {
      inline_keyboard: [
        [{ text: "📤 Share my link", url: `https://t.me/share/url?url=${encodeURIComponent(referralLink(code))}&text=${encodeURIComponent("Found this store — digital products delivered instantly.")}` }],
        [{ text: "← Back to shop", callback_data: "shop" }],
      ],
    };
    return messageId
      ? tg.editMessageText(chatId, messageId, text, { reply_markup: kb }).catch(() =>
          tg.sendMessage(chatId, text, { reply_markup: kb })
        )
      : tg.sendMessage(chatId, text, { reply_markup: kb });
  }

  async function myOrders(chatId, userId, messageId) {
    const all = Object.values(await store.list("order:"))
      .filter((o) => o.userId === userId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 10);
    if (!all.length) {
      const t = `You have no orders yet. Tap “Shop” to start.`;
      const kb = { inline_keyboard: [[{ text: "🛍 Shop", callback_data: "shop" }]] };
      return messageId
        ? tg.editMessageText(chatId, messageId, t, { reply_markup: kb }).catch(() => null)
        : tg.sendMessage(chatId, t, { reply_markup: kb });
    }
    const icon = { paid: "✅", pending: "🕒", awaiting_confirm: "⏳", cancelled: "❌" };
    const text = [
      `📦 <b>Your orders</b>`,
      ``,
      ...all.map(
        (o) =>
          `${icon[o.status] || "•"} <b>${esc(o.productTitle)}</b> — ${price(o.amountMinor)}\n   <code>${o.id}</code> · ${new Date(o.createdAt).toISOString().slice(0, 10)}`
      ),
      ``,
      `✅ paid · 🕒 awaiting payment · ⏳ confirming · ❌ cancelled`,
    ].join("\n");
    const kb = {
      inline_keyboard: [
        ...all
          .filter((o) => o.status === "paid")
          .map((o) => [{ text: `🔓 Access ${o.productTitle}`, callback_data: `dl:${o.id}` }]),
        [{ text: "← Back to shop", callback_data: "shop" }],
      ],
    };
    return messageId
      ? tg.editMessageText(chatId, messageId, text, { reply_markup: kb }).catch(() => null)
      : tg.sendMessage(chatId, text, { reply_markup: kb });
  }

  /* ------------------------------ checkout --------------------------- */

  async function startCheckout(chatId, userId, productId, method, from) {
    const product = products.find((x) => x.id === productId && x.active !== false);
    if (!product) return tg.sendMessage(chatId, "That product is no longer available.");
    const buyer = await getUser(userId);
    // First-order discount hook (set REFERRED_DISCOUNT_PERCENT to enable).
    const discountPct = await firstOrderDiscount(userId);
    const base = applyDiscount(product.price, discountPct);
    const f = config.flags.payments;

    if (method === "stars") {
      if (!f.stars) return tg.sendMessage(chatId, "Stars payments are off right now.");
      const stars = product.starsPerPrice || starsForPrice(base, { starsPer100: config.settings.starsPer100 });
      const amount = stars;
      const order = await createOrder({ userId, product, method, amountMinor: base, refCode: buyer?.referralCode });
      try {
        await tg.sendInvoiceStars(chatId, {
          title: product.title.slice(0, 32),
          description: (product.blurb || "").slice(0, 255),
          payload: `order:${order.id}`,
          prices: [{ label: product.title.slice(0, 32), amount }],
        });
        return tg.sendMessage(
          chatId,
          `⭐ <b>${esc(product.title)}</b>\n${price(base)} → <b>${amount} Stars</b>\n` +
            `Tap <b>Pay</b> above. Stars are charged instantly and your access arrives in this chat.`
        );
      } catch (err) {
        await setOrderStatus(order.id, "cancelled");
        throw err;
      }
    }

    if (method === "paystack") {
      if (!f.paystack || !config.tokens.paystack)
        return tg.sendMessage(chatId, "Card payments are not configured yet.");
      const amount = roundToNaira(grossUp(base, config.settings.paystackFeePercent));
      const order = await createOrder({ userId, product, method, amountMinor: base, refCode: buyer?.referralCode });
      const baseUrl = (env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
      const tx = await paystack.initialize({
        email: env.PAYSTACK_EMAIL || "buyer@officialxandy.store",
        amountMinor: amount,
        currency: cur,
        reference: order.id,
        callbackUrl: baseUrl ? `${baseUrl}/api/payment-return?order=${order.id}` : undefined,
        metadata: { orderId: order.id, productId: product.id, telegramId: userId },
      });
      await store.update(`order:${order.id}`, (o) => ({ ...o, paystackRef: tx.reference }));
      return tg.sendMessage(
        chatId,
        `💳 <b>${esc(product.title)}</b>\nAmount: <b>${price(amount)}</b> (fee included)\n\n` +
          `Tap the button to pay. Your access unlocks automatically right after.`,
        {
          reply_markup: {
            inline_keyboard: [
              [{ text: `Pay ${price(amount)}`, url: tx.authorization_url }],
              [{ text: "✅ I've paid — check now", callback_data: `check:${order.id}` }],
            ],
          },
        }
      );
    }

    if (method === "transfer") {
      if (!hasBank) return tg.sendMessage(chatId, "Bank transfer is not configured yet.");
      const order = await createOrder({ userId, product, method, amountMinor: base, refCode: buyer?.referralCode });
      const text = [
        `🏦 <b>Bank transfer</b>`,
        ``,
        `Product: <b>${esc(product.title)}</b>`,
        `Amount: <b>${price(base)}</b>`,
        ``,
        `Bank: <b>${esc(bank.bankName)}</b>`,
        `Account name: <b>${esc(bank.accountName)}</b>`,
        `Account number: <code>${esc(bank.accountNumber)}</code>`,
        ``,
        `Use <code>${order.id}</code> as the transfer narration/reference.`,
        ``,
        `Tap “I've sent it” after paying — I'll confirm and unlock your access.`,
      ].join("\n");
      await tg.sendMessage(chatId, text, {
        reply_markup: {
          inline_keyboard: [
            [{ text: "✅ I've sent it", callback_data: `sent:${order.id}` }],
            [{ text: "✖️ Cancel order", callback_data: `cx:${order.id}` }],
          ],
        },
      });
      await notifyAdmins(
        `🏦 <b>Transfer pending</b>\n${esc(product.title)} — ${price(base)}\n` +
          `Buyer: ${esc(from?.first_name || "")} @${esc(from?.username || "—")} (<code>${userId}</code>)\n` +
          `Order <code>${order.id}</code>`
      );
      return;
    }

    return tg.sendMessage(chatId, "Unknown payment method.");
  }

  /* ------------------------------- admin ----------------------------- */

  async function adminScreen(chatId, messageId) {
    const stats = (await store.get("stats:platform")) || { revenueMinor: 0, paidOrders: 0, byProduct: {} };
    const orders = Object.values(await store.list("order:")).sort((a, b) => b.createdAt - a.createdAt);
    const pending = orders.filter((o) => o.status === "awaiting_confirm").length;
    const users = Object.keys(await store.list("user:")).length;
    const top = Object.entries(stats.byProduct || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([id, n]) => {
        const p = products.find((x) => x.id === id);
        return `   ${p?.emoji || "•"} ${esc(p?.title || id)} — ${n}`;
      });
    const text = [
      `📊 <b>${esc(config.storeName)} — admin</b>`,
      ``,
      `Revenue: <b>${price(stats.revenueMinor || 0)}</b>`,
      `Paid orders: <b>${stats.paidOrders || 0}</b> · Users: <b>${users}</b>`,
      `Pending confirmations: <b>${pending}</b>`,
      top.length ? `\nTop sellers:\n${top.join("\n")}` : "",
      ``,
      `Config: ${[
        config.flags.payments.stars && "Stars",
        config.flags.payments.paystack && "Paystack",
        config.flags.payments.transfer && "Transfer",
      ]
        .filter(Boolean)
        .join(" · ")}`,
      `Referral: ${settings.referralPercent}%`,
    ]
      .filter(Boolean)
      .join("\n");
    const kb = {
      inline_keyboard: [
        [
          { text: "🧾 Recent orders", callback_data: "adm:orders" },
          { text: "🛍 Shop preview", callback_data: "shop" },
        ],
        [
          { text: "📢 Broadcast", callback_data: "adm:broadcast" },
          { text: "🔗 Webhook status", callback_data: "adm:hook" },
        ],
      ],
    };
    return messageId
      ? tg.editMessageText(chatId, messageId, text, { reply_markup: kb }).catch(() =>
          tg.sendMessage(chatId, text, { reply_markup: kb })
        )
      : tg.sendMessage(chatId, text, { reply_markup: kb });
  }

  async function adminOrders(chatId, messageId) {
    const orders = Object.values(await store.list("order:"))
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 10);
    if (!orders.length) return tg.sendMessage(chatId, "No orders yet.");
    const rows = [];
    const lines = [`🧾 <b>Last ${orders.length} orders</b>`, ``];
    for (const o of orders) {
      lines.push(
        `<b>${esc(o.productTitle)}</b> · ${price(o.amountMinor)} · <i>${o.status}</i>\n` +
          `<code>${o.id}</code> · ${o.method} · ${new Date(o.createdAt).toISOString().slice(5, 16).replace("T", " ")}`
      );
      if (o.status !== "paid" && o.status !== "cancelled") {
        rows.push([
          { text: `✅ Mark ${o.id} paid`, callback_data: `conf:${o.id}` },
          { text: `❌ ${o.id}`, callback_data: `cx:${o.id}` },
        ]);
      }
    }
    rows.push([{ text: "← Back", callback_data: "adm:home" }]);
    const text = lines.join("\n");
    return messageId
      ? tg.editMessageText(chatId, messageId, text, { reply_markup: { inline_keyboard: rows } }).catch(() => null)
      : tg.sendMessage(chatId, text, { reply_markup: { inline_keyboard: rows } });
  }

  /* ------------------------------ handlers --------------------------- */

  const commands = {
    async start(ctx) {
      const { chatId, from, user, args } = ctx;
      // Deep link: t.me/<bot>?start=ref_CODE
      const payload = (args || "").trim();
      if (payload.startsWith("ref_")) {
        const code = payload.slice(4).toUpperCase();
        const referrerId = await store.get(`refcode:${code}`);
        if (referrerId && String(referrerId) !== String(from.id) && !user.referredBy) {
          await store.update(`user:${from.id}`, (u) =>
            u ? { ...u, referredBy: referrerId, referredByName: `${from.first_name || "a friend"}` } : u
          );
          await tg
            .sendMessage(referrerId, `👋 Someone joined through your link — you earn ${settings.referralPercent}% of their first order.`)
            .catch(() => null);
        }
      }
      const name = esc(from.first_name || "there");
      const text = [
        `Hey ${name} 👋`,
        ``,
        `Welcome to <b>${esc(config.storeName)}</b> — digital products that actually ship value, ` +
          `delivered straight into this chat.`,
        ``,
        `🛍 <b>/shop</b> — browse and buy`,
        `📦 <b>/orders</b> — your purchases`,
        `🎁 <b>/refer</b> — earn ${settings.referralPercent}% sharing`,
        `🆘 <b>/help</b> — talk to a human`,
        ``,
        `Pay with Stars, card, or bank transfer. Every purchase unlocks instantly.`,
      ].join("\n");
      return tg.sendMessage(chatId, text, {
        reply_markup: {
          inline_keyboard: [
            [{ text: "🛍 Open the shop", callback_data: "shop" }],
            [{ text: "🎁 Invite & earn", callback_data: "refer" }],
          ],
        },
      });
    },

    async shop(ctx) {
      return tg.sendMessage(ctx.chatId, shopText(), { reply_markup: shopKeyboard() });
    },

    async orders(ctx) {
      return myOrders(ctx.chatId, ctx.from.id);
    },

    async refer(ctx) {
      return referScreen(ctx.chatId, ctx.user);
    },

    async help(ctx) {
      return tg.sendMessage(
        ctx.chatId,
        [
          `🆘 <b>Support</b>`,
          ``,
          `Reply to this bot or message ${esc(config.supportHandle || "the owner")} directly.`,
          `Include your order code if you have one.`,
          ``,
          `Commands: /start · /shop · /orders · /refer` +
            (isAdmin(ctx.from.id) ? ` · /admin` : ""),
        ].join("\n")
      );
    },

    async admin(ctx) {
      if (!isAdmin(ctx.from.id)) return tg.sendMessage(ctx.chatId, "Not for you. 😄");
      return adminScreen(ctx.chatId);
    },
  };

  async function handleCallback(ctx) {
    const { data } = ctx.cb;
    const [kind, a, b] = data.split(":");

    if (kind === "shop") {
      await tg.answerCallbackQuery(ctx.cb.id);
      return tg
        .editMessageText(ctx.chatId, ctx.cb.message.message_id, shopText(), { reply_markup: shopKeyboard() })
        .catch(() => tg.sendMessage(ctx.chatId, shopText(), { reply_markup: shopKeyboard() }));
    }
    if (kind === "v") {
      await tg.answerCallbackQuery(ctx.cb.id);
      return productScreen(ctx.chatId, a, ctx.cb.message.message_id);
    }
    if (kind === "buy") {
      await tg.answerCallbackQuery(ctx.cb.id);
      return startCheckout(ctx.chatId, ctx.from.id, a, b, ctx.from);
    }
    if (kind === "orders") {
      await tg.answerCallbackQuery(ctx.cb.id);
      return myOrders(ctx.chatId, ctx.from.id, ctx.cb.message.message_id);
    }
    if (kind === "refer") {
      await tg.answerCallbackQuery(ctx.cb.id);
      return referScreen(ctx.chatId, ctx.user, ctx.cb.message.message_id);
    }
    if (kind === "dl") {
      const order = await getOrder(a);
      if (!order || order.userId !== ctx.from.id) {
        return tg.answerCallbackQuery(ctx.cb.id, "Order not found.", true);
      }
      if (order.status !== "paid") return tg.answerCallbackQuery(ctx.cb.id, "Not paid yet.", true);
      await tg.answerCallbackQuery(ctx.cb.id);
      return deliver(order, ctx.chatId);
    }
    if (kind === "check") {
      const order = await getOrder(a);
      if (!order) return tg.answerCallbackQuery(ctx.cb.id, "Order not found.", true);
      if (order.status === "paid") {
        await tg.answerCallbackQuery(ctx.cb.id, "Already paid ✅");
        return deliver(order, ctx.chatId);
      }
      if (!paystack || !order.paystackRef) {
        return tg.answerCallbackQuery(ctx.cb.id, "Payment not found.", true);
      }
      const tx = await paystack.verify(order.paystackRef);
      if (tx?.status === "success" && tx.amountMinor >= order.amountMinor) {
        await tg.answerCallbackQuery(ctx.cb.id, "Payment confirmed 🎉");
        return markPaidAndDeliver(order, ctx.chatId);
      }
      return tg.answerCallbackQuery(ctx.cb.id, "Payment not seen yet — give it a moment.", true);
    }
    if (kind === "sent") {
      const order = await getOrder(a);
      if (!order) return tg.answerCallbackQuery(ctx.cb.id, "Order not found.", true);
      await setOrderStatus(order.id, "awaiting_confirm");
      await tg.answerCallbackQuery(ctx.cb.id, "Sent for confirmation ⏳");
      await tg.sendMessage(
        ctx.chatId,
        `⏳ Got it. I'm confirming order <code>${order.id}</code> and will unlock your access here as soon as it clears.`
      );
      await notifyAdmins(
        `✅ <b>Buyer says paid</b> (transfer)\n${esc(order.productTitle)} — ${price(order.amountMinor)}\n` +
          `Order <code>${order.id}</code>\nConfirm with /admin → Recent orders`
      );
      return;
    }
    if (kind === "conf") {
      if (!isAdmin(ctx.from.id)) return tg.answerCallbackQuery(ctx.cb.id, "Admins only.", true);
      const order = await getOrder(a);
      if (!order) return tg.answerCallbackQuery(ctx.cb.id, "Order not found.", true);
      await tg.answerCallbackQuery(ctx.cb.id, "Confirmed — delivering.");
      await markPaidAndDeliver(order, ctx.chatId);
      await tg
        .sendMessage(
          order.userId,
          `✅ Payment received! Your <b>${esc(order.productTitle)}</b> is ready.`
        )
        .catch(() => null);
      return;
    }
    if (kind === "cx") {
      const order = await getOrder(a);
      if (!order) return tg.answerCallbackQuery(ctx.cb.id, "Order not found.", true);
      if (order.userId !== ctx.from.id && !isAdmin(ctx.from.id))
        return tg.answerCallbackQuery(ctx.cb.id, "Not your order.", true);
      await setOrderStatus(order.id, "cancelled");
      await tg.answerCallbackQuery(ctx.cb.id, "Cancelled");
      return tg.sendMessage(ctx.chatId, `Order <code>${order.id}</code> cancelled.`).catch(() => null);
    }
    if (kind === "adm") {
      if (!isAdmin(ctx.from.id)) return tg.answerCallbackQuery(ctx.cb.id, "Admins only.", true);
      await tg.answerCallbackQuery(ctx.cb.id);
      if (a === "home") return adminScreen(ctx.chatId, ctx.cb.message.message_id).catch(() => adminScreen(ctx.chatId));
      if (a === "orders") return adminOrders(ctx.chatId, ctx.cb.message.message_id);
      if (a === "hook") {
        const info = await tg.getWebhookInfo().catch((e) => ({ error: String(e.message) }));
        return tg.sendMessage(
          ctx.chatId,
          `<b>Webhook</b>\n<code>${esc(info.url || "(none)")}</code>\n` +
            `pending: ${info.pending_update_count ?? "?"}\n` +
            `last error: ${esc(info.last_error_message || "none")}`
        );
      }
      if (a === "broadcast") {
        await store.set(`state:${ctx.from.id}`, { step: "broadcast" });
        return tg.sendMessage(ctx.chatId, "📢 Send the message you want broadcast to every user.");
      }
    }
    return tg.answerCallbackQuery(ctx.cb.id);
  }

  async function handlePreCheckout(q) {
    const orderId = String(q.invoice_payload || "").replace(/^order:/, "");
    const order = await getOrder(orderId);
    if (order && order.method === "stars" && order.status !== "paid") {
      return tg.answerPreCheckout(q.id, true);
    }
    return tg.answerPreCheckout(q.id, false, "This order is no longer valid.");
  }

  async function handleSuccessfulPayment(msg) {
    const orderId = String(msg.successful_payment.invoice_payload || "").replace(/^order:/, "");
    const order = await getOrder(orderId);
    if (!order) {
      return tg.sendMessage(msg.chat.id, "Payment received but the order wasn't found. Contact support with your receipt.");
    }
    return markPaidAndDeliver(order, msg.chat.id);
  }

  async function handleUpdate(update) {
    if (update.pre_checkout_query) return handlePreCheckout(update.pre_checkout_query);

    const msg = update.message || update.edited_message;
    if (msg?.successful_payment) return handleSuccessfulPayment(msg);

    const cb = update.callback_query;
    const from = cb?.from || msg?.from;
    if (!from || from.is_bot) return;

    const user = await touchUser(from);
    const chatId = cb?.message?.chat?.id ?? msg?.chat?.id ?? from.id;

    if (cb) return handleCallback({ cb, from, user, chatId });

    const text = (msg.text || "").trim();

    // Conversation states: broadcast composition, etc.
    const state = await store.get(`state:${from.id}`);
    if (state?.step === "broadcast" && isAdmin(from.id)) {
      await store.set(`state:${from.id}`, null);
      if (text.startsWith("/")) return tg.sendMessage(chatId, "Broadcast cancelled.");
      const users = await store.list("user:");
      let sent = 0;
      for (const u of Object.values(users)) {
        const ok = await tg.sendMessage(u.id, text).then(() => true).catch(() => false);
        if (ok) sent += 1;
      }
      return tg.sendMessage(chatId, `📢 Broadcast delivered to ${sent}/${Object.keys(users).length} users.`);
    }

    if (!text.startsWith("/")) {
      // Plain messages: be a shop assistant, not a brick wall.
      return tg.sendMessage(
        chatId,
        `I'm a shop bot 🤖 — I sell digital products and deliver them here.\n\n` +
          `Tap below to browse, or use /help for a human.`,
        {
          reply_markup: {
            inline_keyboard: [
              [{ text: "🛍 Browse products", callback_data: "shop" }],
              [{ text: "🆘 Support", callback_data: "refer" }],
            ],
          },
        }
      );
    }

    const [rawCommand, ...rest] = text.split(/\s+/);
    const command = rawCommand.slice(1).split("@")[0].toLowerCase();
    const args = rest.join(" ");
    const handler = commands[command];
    if (!handler) {
      return tg.sendMessage(chatId, `Unknown command. Try /shop or /help.`);
    }
    return handler({ chatId, from, user, args, command });
  }

  return { handleUpdate, tg, _internals: { touchUser, createOrder, markPaidAndDeliver, starsForPrice } };
}

module.exports = { createBot, esc };
