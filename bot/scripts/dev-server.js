#!/usr/bin/env node
/**
 * Local simulator: no Telegram account, no deploy, no network.
 *
 *   node bot/scripts/dev-server.js            # http://localhost:3000
 *   node bot/scripts/dev-server.js 4000
 *
 * Serves the storefront at / and a little chat playground at /simulator where
 * you type as a buyer: "/start", "/shop", "buy:starter-pack:transfer"…
 * Rendered bot messages appear on a phone frame. State persists in
 * bot/data/dev-store.json so orders survive restarts.
 */
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { createBot } = require("../lib/bot");
const { createStore } = require("../lib/store");
const { config, products } = require("../lib/config");

const port = Number(process.argv[2] || process.env.PORT || 3000);
const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "data", "dev-store.json");

function loadDotEnv() {
  const file = path.join(ROOT, ".env");
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
loadDotEnv();

const env = {
  ...process.env,
  BOT_STORE_FILE: process.env.BOT_STORE_FILE || DATA,
  PUBLIC_BASE_URL: process.env.PUBLIC_BASE_URL || `http://localhost:${port}`,
  // In the simulator a fake admin id is enough to open /admin.
  ADMIN_IDS: process.env.ADMIN_IDS || "999",
};
const store = createStore(env);
const cfg = {
  ...config,
  adminIds: (process.env.ADMIN_IDS || "999").split(",").map((s) => s.trim()).filter(Boolean),
  botUsername: process.env.BOT_USERNAME || "",
};

/** Fake Telegram that streams calls back to the browser over SSE. */
const streams = new Set();
const lastInvoice = new Map(); // chat_id → invoice (so the simulator can "pay" it)
const pretty = (text) =>
  String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/&lt;(\/?)(b|i|code|a)([^&]*?)&gt;/g, "<$1$2$3>")
    .replace(/&lt;a href="([^"]+)"&gt;/g, '<a href="$1">');

function emit(event) {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (const res of streams) res.write(payload);
}

const tg = {
  sendMessage(chat_id, text, extra = {}) {
    emit({ type: "message", chat_id, text, markup: extra.reply_markup || null });
    return Promise.resolve({ message_id: Date.now() });
  },
  sendLong(chat_id, text, extra) {
    return tg.sendMessage(chat_id, text, extra);
  },
  editMessageText(chat_id, message_id, text, extra = {}) {
    emit({ type: "edit", chat_id, message_id, text, markup: extra.reply_markup || null });
    return Promise.resolve(true);
  },
  answerCallbackQuery(id, text = "", show_alert = false) {
    emit({ type: "toast", text, show_alert });
    return Promise.resolve(true);
  },
  sendInvoiceStars(chat_id, invoice) {
    lastInvoice.set(Number(chat_id), invoice);
    emit({ type: "invoice", chat_id, invoice });
    return Promise.resolve({ message_id: Date.now() });
  },
  answerPreCheckout(id, ok, error_message) {
    emit({ type: "precheckout", ok, error_message });
    return Promise.resolve(true);
  },
  sendDocument(chat_id, document, caption) {
    emit({ type: "document", chat_id, document, caption });
    return Promise.resolve(true);
  },
  getWebhookInfo() {
    return Promise.resolve({ url: "(simulator — no webhook)", pending_update_count: 0 });
  },
  getMe() {
    return Promise.resolve({ username: "simulator_bot" });
  },
};

const bot = createBot({ tg, store, config: cfg, products, paystack: null, env });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

function sendFile(res, file) {
  try {
    const buf = fs.readFileSync(file);
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(buf);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);

  if (url.pathname === "/api/store-config") {
    const { allProducts } = require("../lib/config");
    const { formatMoney, starsForPrice } = require("../lib/money");
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        storeName: cfg.storeName,
        botUsername: cfg.botUsername,
        supportHandle: cfg.supportHandle,
        currency: cfg.currency,
        payments: cfg.flags.payments,
        referralPercent: cfg.settings.referralPercent,
        products: allProducts().map((p) => ({
          id: p.id,
          title: p.title,
          emoji: p.emoji,
          badge: p.badge,
          blurb: p.blurb,
          long: p.long,
          priceLabel: formatMoney(p.price, cfg.currency),
          stars: p.starsPerPrice || starsForPrice(p.price, { starsPer100: cfg.settings.starsPer100 }),
        })),
      })
    );
    return;
  }

  if (url.pathname === "/simulator") return sendFile(res, path.join(ROOT, "public", "simulator.html"));
  if (url.pathname === "/connect") return sendFile(res, path.join(ROOT, "public", "connect.html"));
  // Mirrors api/telegram.js GET so the connect page works locally too.
  if (url.pathname === "/api/telegram") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      ok: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      service: "xandy-store-bot (local simulator)",
      tokenConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      secretConfigured: Boolean(process.env.TELEGRAM_WEBHOOK_SECRET),
      adminsConfigured: String(process.env.ADMIN_IDS || "999").split(",").length,
      storage: "file",
      webhook: "local simulator — webhooks register on the deployed URL only",
    }));
    return;
  }

  if (url.pathname === "/api/simulate" && req.method === "POST") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw || "{}");
    const from = { id: Number(body.userId) || 501, first_name: body.name || "Tester", username: "tester" };
    const text = String(body.text || "").trim();
    try {
      if (text === "cb:__pay_stars__") {
        // Simulate Telegram's successful_payment update for the last invoice.
        const invoice = lastInvoice.get(from.id);
        if (!invoice) throw new Error("No invoice to pay yet — open a product first.");
        emit({ type: "toast", text: "⭐ Stars payment simulated" });
        await bot.handleUpdate({
          message: {
            chat: { id: from.id },
            from,
            successful_payment: {
              invoice_payload: invoice.payload,
              currency: "XTR",
              total_amount: invoice.prices?.[0]?.amount || 0,
            },
          },
        });
      } else if (text.startsWith("cb:")) {
        const data = text.slice(3);
        await bot.handleUpdate({
          callback_query: {
            id: String(Date.now()),
            from,
            data,
            message: { message_id: 1, chat: { id: from.id } },
          },
        });
      } else {
        await bot.handleUpdate({ message: { chat: { id: from.id }, from, text } });
      }
    } catch (err) {
      emit({ type: "error", text: String(err.message) });
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (url.pathname === "/api/events") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    res.write(": connected\n\n");
    streams.add(res);
    const ping = setInterval(() => res.write(": ping\n\n"), 20000);
    req.on("close", () => {
      clearInterval(ping);
      streams.delete(res);
    });
    return;
  }

  if (url.pathname === "/api/reset" && req.method === "POST") {
    try { fs.unlinkSync(DATA); } catch {}
    // Fresh store instance: reload the module-level cache.
    store.set("_reset", true).catch(() => {});
    emit({ type: "reset" });
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, note: "Restart the simulator process to fully clear memory." }));
    return;
  }

  if (url.pathname === "/" ) return sendFile(res, path.join(ROOT, "public", "storefront.html"));
  return sendFile(res, path.join(ROOT, "public", url.pathname.replace(/^\//, "")));
});

server.listen(port, "0.0.0.0", () => {
  console.log(`\n  🛍  Storefront      http://localhost:${port}/`);
  console.log(`  💬  Simulator       http://localhost:${port}/simulator`);
  console.log(`  Data file           ${DATA}\n`);
});
