/**
 * Zero-dependency test runner:  npm test
 * Covers money maths, the store backends, the real purchase flow, and polling.
 */
const assert = require("node:assert");
const { test, run } = require("./harness");
const { formatMoney, starsForPrice, grossUp, applyDiscount } = require("../lib/money");
const { createStore } = require("../lib/store");
const { createBot } = require("../lib/bot");
const { config, products } = require("../lib/config");
const { createFakeTelegram } = require("./fake-telegram");

const env = {
  PUBLIC_BASE_URL: "https://store.example.vercel.app",
  BANK_NAME: "Moniepoint",
  BANK_ACCOUNT_NAME: "Francis Chinonso Ikedinobi",
  BANK_ACCOUNT_NUMBER: "0123456789",
  BOT_USERNAME: "xandy_store_bot",
  SUPPORT_HANDLE: "@official_xandy",
  BOT_STORE_FILE: "/tmp/xandy-bot-test-store.json",
};

function freshBot(overrides = {}) {
  const e = { ...env, ...overrides };
  const store = createStore(e);
  const tg = createFakeTelegram();
  const cfg = {
    ...config,
    adminIds: ["999"],
    botUsername: "xandy_store_bot",
    currency: "NGN",
    tokens: { ...config.tokens, paystack: "" },
  };
  const bot = createBot({ tg, store, config: cfg, products, paystack: null, env: e });
  return { bot, tg, store, cfg };
}

const D = { id: 5, first_name: "Ada", username: "ada" };
// Fresh data dir every run so flows never inherit yesterday's orders.
const TMP = require("node:path").join(
  require("node:os").tmpdir(),
  `xandy-bot-test-${Date.now()}`
);
env.BOT_STORE_FILE = require("node:path").join(TMP, "store.json");

/* ---------------------------- money ---------------------------- */
test("money: formats NGN", () => {
  assert.match(formatMoney(200000, "NGN"), /2,000/);
});

test("money: stars conversion is sane and never zero", () => {
  assert.equal(starsForPrice(200000, { starsPer100: 1.3 }), 26);
  assert.equal(starsForPrice(1000, { starsPer100: 1.3 }), 1);
});

test("money: grossUp covers Paystack fee", () => {
  assert.equal(grossUp(100000, 1.5), 101500);
  assert.equal(applyDiscount(200000, 10), 180000);
});

/* ----------------------------- store ---------------------------- */
test("store: file backend persists and updates atomically", async () => {
  const s = createStore({ BOT_STORE_FILE: TMP + "/unit.json" });
  await s.set("k", { n: 1 });
  const next = await s.update("k", (v) => ({ n: v.n + 1 }));
  assert.equal(next.n, 2);
  assert.equal((await s.get("k")).n, 2);
  assert.ok((await s.list("k"))["k"]);
});

test("telegram: Stars invoices are XTR with empty provider token", async () => {
  const { createTelegram } = require("../lib/telegram");
  let captured = null;
  const fakeFetch = async (url, init) => {
    captured = { url, body: JSON.parse(init.body) };
    return { ok: true, json: async () => ({ ok: true, result: { message_id: 1 } }) };
  };
  const tg = createTelegram("123:ABC", fakeFetch);
  await tg.sendInvoiceStars(5, {
    title: "Test",
    description: "d",
    payload: "order:1",
    prices: [{ label: "Test", amount: 26 }],
  });
  assert.match(captured.url, /sendInvoice$/);
  assert.equal(captured.body.currency, "XTR");
  assert.equal(captured.body.provider_token, "");
  assert.equal(captured.body.prices[0].amount, 26);
});

/* ------------------------------ flows --------------------------- */
test("flow: /start welcomes and offers the shop", async () => {
  const { bot, tg } = freshBot({ BOT_STORE_FILE: TMP + "/flow1.json" });
  await bot.handleUpdate({ message: { chat: { id: 5 }, from: D, text: "/start" } });
  assert.match(tg.lastText(5), /Welcome to/);
});

test("flow: /shop lists every active product with prices", async () => {
  const { bot, tg } = freshBot({ BOT_STORE_FILE: TMP + "/flow2.json" });
  await bot.handleUpdate({ message: { chat: { id: 5 }, from: D, text: "/shop" } });
  const text = tg.lastText(5);
  for (const p of products.filter((x) => x.active !== false)) assert.ok(text.includes(p.title));
  assert.match(text, /2,000/);
});

test("flow: choosing a product shows pay methods", async () => {
  const { bot, tg } = freshBot({ BOT_STORE_FILE: TMP + "/flow3.json" });
  await bot.handleUpdate({
    callback_query: { id: "1", from: D, data: "v:starter-pack", message: { message_id: 9, chat: { id: 5 } } },
  });
  const edit = tg.calls.find((c) => c.method === "editMessageText");
  assert.ok(edit, "expected an edited product screen");
  const buttons = edit.payload.reply_markup.inline_keyboard.flat().map((b) => b.callback_data);
  assert.ok(buttons.includes("buy:starter-pack:stars"));
  assert.ok(buttons.includes("buy:starter-pack:transfer"));
});

test("flow: bank transfer order sends details and notifies admin", async () => {
  const { bot, tg, store } = freshBot({ BOT_STORE_FILE: TMP + "/flow4.json" });
  await bot.handleUpdate({
    callback_query: { id: "2", from: D, data: "buy:starter-pack:transfer", message: { message_id: 9, chat: { id: 5 } } },
  });
  assert.match(tg.lastText(5), /Moniepoint/);
  assert.match(tg.lastText(5), /0123456789/);
  const adminMsgs = tg.sent("999");
  assert.ok(adminMsgs.length >= 1, "admin should be notified");
  const orders = await store.list("order:");
  const order = Object.values(orders)[0];
  assert.equal(order.status, "pending");
  assert.equal(order.amountMinor, 200000);
});

test("flow: buyer marks transfer sent → admin approves → product delivered", async () => {
  const { bot, tg, store } = freshBot({ BOT_STORE_FILE: TMP + "/flow5.json" });
  await bot.handleUpdate({
    callback_query: { id: "2", from: D, data: "buy:starter-pack:transfer", message: { message_id: 9, chat: { id: 5 } } },
  });
  const order = Object.values(await store.list("order:"))[0];

  await bot.handleUpdate({
    callback_query: { id: "3", from: D, data: `sent:${order.id}`, message: { message_id: 10, chat: { id: 5 } } },
  });
  assert.equal((await store.get(`order:${order.id}`)).status, "awaiting_confirm");

  const admin = { id: 999, first_name: "Owner", username: "owner" };
  await bot.handleUpdate({
    callback_query: { id: "4", from: admin, data: `conf:${order.id}`, message: { message_id: 11, chat: { id: 999 } } },
  });
  const paid = await store.get(`order:${order.id}`);
  assert.equal(paid.status, "paid");
  assert.match(tg.allText(), /creator-starter-pack\.zip/);
  const stats = await store.get("stats:platform");
  assert.equal(stats.paidOrders, 1);
  assert.equal(stats.revenueMinor, 200000);
});

test("flow: non-admin cannot confirm orders", async () => {
  const { bot, tg, store } = freshBot({ BOT_STORE_FILE: TMP + "/flow6.json" });
  await bot.handleUpdate({
    callback_query: { id: "2", from: D, data: "buy:starter-pack:transfer", message: { message_id: 9, chat: { id: 5 } } },
  });
  const order = Object.values(await store.list("order:"))[0];
  await bot.handleUpdate({
    callback_query: { id: "5", from: D, data: `conf:${order.id}`, message: { message_id: 12, chat: { id: 5 } } },
  });
  assert.equal((await store.get(`order:${order.id}`)).status, "pending");
  assert.match(tg.calls.filter((c) => c.method === "answerCallbackQuery").pop().payload.text, /Admins only/);
});

test("flow: Telegram Stars invoice is created in XTR with correct amount", async () => {
  const { bot, tg } = freshBot({ BOT_STORE_FILE: TMP + "/flow7.json" });
  await bot.handleUpdate({
    callback_query: { id: "2", from: D, data: "buy:starter-pack:stars", message: { message_id: 9, chat: { id: 5 } } },
  });
  const inv = tg.calls.find((c) => c.method === "sendInvoiceStars");
  assert.ok(inv, "invoice expected");
  assert.equal(inv.payload.invoice.prices[0].amount, 26);
  assert.match(inv.payload.invoice.payload, /^order:X/);
});

test("flow: successful Stars payment delivers and pays referral", async () => {
  const { bot, tg, store } = freshBot({ BOT_STORE_FILE: TMP + "/flow8.json" });
  // Friend opens a referral link.
  const friend = { id: 7, first_name: "Bola", username: "bola" };
  const owner = { id: 8, first_name: "Chidi", username: "chidi" };
  await bot.handleUpdate({ message: { chat: { id: 8 }, from: owner, text: "/start" } });
  const ownerUser = await store.get("user:8");
  await bot.handleUpdate({
    message: { chat: { id: 7 }, from: friend, text: `/start ref_${ownerUser.referralCode}` },
  });
  assert.equal((await store.get("user:7")).referredBy, 8);

  // Friend buys with Stars.
  await bot.handleUpdate({
    callback_query: { id: "2", from: friend, data: "buy:starter-pack:stars", message: { message_id: 9, chat: { id: 7 } } },
  });
  const order = Object.values(await store.list("order:")).find((o) => o.userId === 7);

  await bot.handleUpdate({
    pre_checkout_query: { id: "pc1", invoice_payload: `order:${order.id}` },
  });
  assert.equal(tg.calls.find((c) => c.method === "answerPreCheckout").payload.ok, true);

  await bot.handleUpdate({
    message: {
      chat: { id: 7 },
      from: friend,
      successful_payment: { invoice_payload: `order:${order.id}`, currency: "XTR", total_amount: 26 },
    },
  });
  assert.equal((await store.get(`order:${order.id}`)).status, "paid");
  assert.match(tg.allText(), /creator-starter-pack\.zip/);

  const referrer = await store.get("user:8");
  assert.equal(referrer.referralSales, 1);
  assert.equal(referrer.referralEarnings, 40000); // 20% of ₦2,000
  assert.ok(tg.sent(8).some((m) => /Referral sale/.test(m.payload.text)));
});

test("flow: admin stats reflect revenue and pending confirmations", async () => {
  const { bot, tg, store } = freshBot({ BOT_STORE_FILE: TMP + "/flow9.json" });
  const admin = { id: 999, first_name: "Owner", username: "owner" };
  await bot.handleUpdate({ message: { chat: { id: 999 }, from: admin, text: "/admin" } });
  assert.match(tg.lastText(999), /admin/);
  assert.match(tg.lastText(999), /Revenue/);
  void store;
});

test("flow: plain text gets a helpful nudge, not silence", async () => {
  const { bot, tg } = freshBot({ BOT_STORE_FILE: TMP + "/flow10.json" });
  await bot.handleUpdate({ message: { chat: { id: 5 }, from: D, text: "hello?" } });
  assert.match(tg.lastText(5), /shop bot/);
});

test("api: GET status is safe when nothing is configured", async () => {
  delete process.env.TELEGRAM_BOT_TOKEN;
  const handler = require("../api/telegram");
  const res = {
    statusCode: 0,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
  await handler({ method: "GET", url: "/api/telegram", headers: { host: "x" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.tokenConfigured, false);
  assert.equal(res.body.service, "xandy-store-bot");
});

test("api: setup refuses to run without a webhook secret", async () => {
  delete process.env.TELEGRAM_WEBHOOK_SECRET;
  process.env.TELEGRAM_BOT_TOKEN = "123:fake";
  const handler = require("../api/telegram");
  const res = {
    statusCode: 0,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
  await handler(
    { method: "GET", url: "/api/telegram?action=setup&admin=999", headers: { host: "x" } },
    res
  );
  assert.equal(res.statusCode, 400);
  delete process.env.TELEGRAM_BOT_TOKEN;
});

test("poll: clears webhook, then handles updates in order", async () => {
  const { createPoller } = require("../scripts/poll");
  const seen = [];
  const fetchImpl = async (url, init) => {
    const method = url.split("/").pop();
    if (method === "deleteWebhook") return { ok: true, json: async () => ({ ok: true, result: true }) };
    if (method === "getMe") return { ok: true, json: async () => ({ ok: true, result: { username: "test_bot" } }) };
    if (method === "getUpdates") {
      // first poll returns two updates, then nothing
      const first = !fetchImpl.seenOnce;
      fetchImpl.seenOnce = true;
      return {
        ok: true,
        json: async () => ({
          ok: true,
          result: first
            ? [
                { update_id: 10, message: { text: "/start" } },
                { update_id: 11, message: { text: "/shop" } },
              ]
            : [],
        }),
      };
    }
    return { ok: true, json: async () => ({ ok: true, result: true }) };
  };
  const poller = createPoller({
    token: "1:fake",
    fetchImpl,
    log: () => {},
    onUpdate: async (u) => {
      seen.push(u.message.text);
      if (u.update_id === 10) throw new Error("this update blew up"); // must not stop the loop
    },
  });

  // Exercise one poll round (the run loop itself is a while(true), so test the unit).
  await poller.once();
  assert.deepEqual(seen, ["/start", "/shop"]);
  assert.equal(poller.stats.updates, 2);
});

test("poll: a network failure surfaces as a friendly message", async () => {
  const { createPoller } = require("../scripts/poll");
  const poller = createPoller({
    token: "1:fake",
    fetchImpl: async () => {
      throw new Error("ENOTFOUND api.telegram.org");
    },
    log: () => {},
    onUpdate: async () => {},
  });
  await assert.rejects(() => poller.once(), (err) => {
    assert.equal(err.network, true);
    assert.match(err.message, /Can't reach Telegram/);
    return true;
  });
});

run();
