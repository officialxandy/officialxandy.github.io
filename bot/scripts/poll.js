#!/usr/bin/env node
/**
 * Long-polling runner — the "no server" way to run the bot.
 *
 * Instead of Telegram calling your URL (webhook), this asks Telegram "any new
 * messages?" every few seconds. That means: no Vercel, no public URL, no
 * HTTPS, no dashboard. It runs wherever Node runs — Termux on your phone,
 * a laptop, a spare PC, a cheap VPS.
 *
 * Two rules of Telegram polling:
 *   1. deleteWebhook first, or getUpdates returns 409.
 *   2. Only ONE process may poll a given bot token at a time.
 */

const fs = require("node:fs");
const path = require("node:path");

/* ----------------------------- helpers ----------------------------- */

function loadDotEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const m = line.match(/^([A-Z0-9_]+)\s*=\s*(.*)$/i);
    if (!m) continue;
    if (process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const stamp = () => new Date().toLocaleTimeString("en-GB", { hour12: false });
const clip = (s, n = 70) => {
  const one = String(s || "").replace(/\s+/g, " ").trim();
  return one.length > n ? `${one.slice(0, n - 1)}…` : one;
};

/**
 * The polling loop, factored so it can be tested without Telegram.
 * Returns { run, stop, stats }.
 */
function createPoller({ token, onUpdate, fetchImpl = fetch, log = console.log, timeout = 25 }) {
  if (!token) throw new Error("No bot token");
  let offset = 0;
  let running = false;
  let backoff = 1000;
  const stats = { updates: 0, errors: 0, startedAt: Date.now() };

  const api = (method) => `https://api.telegram.org/bot${token}/${method}`;

  async function call(method, payload) {
    let res;
    try {
      res = await fetchImpl(api(method), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload || {}),
      });
    } catch (cause) {
      // Almost always: no internet, or a network that blocks api.telegram.org.
      const err = new Error(
        "Can't reach Telegram. Check your internet (try opening t.me in your browser)."
      );
      err.code = "offline";
      err.network = true;
      err.cause = cause;
      throw err;
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.ok === false) {
      const err = new Error(body.description || `HTTP ${res.status}`);
      err.code = body.error_code || res.status;
      err.retryAfter = body.parameters?.retry_after;
      throw err;
    }
    return body.result;
  }

  /** One getUpdates round-trip. Exported for tests. */
  async function once() {
    const updates = await call("getUpdates", {
      offset,
      timeout,
      limit: 100,
      allowed_updates: ["message", "callback_query", "pre_checkout_query", "successful_payment"],
    });
    for (const update of updates) {
      offset = update.update_id + 1;
      stats.updates += 1;
      try {
        await onUpdate(update);
      } catch (err) {
        // A single bad update must never kill the shop.
        log(`   ⚠️  handler error: ${err.message}`);
      }
    }
    return updates.length;
  }

  async function run() {
    running = true;
    // Rule #1: a webhook (e.g. from a previous Vercel attempt) blocks polling.
    try {
      await call("deleteWebhook", { drop_pending_updates: false });
    } catch (err) {
      // Harmless: a brand-new bot has no webhook. Network problems are reported
      // properly by getMe below, so stay quiet here unless it's something odd.
      if (!err.network && err.code !== 401) {
        log(`   ⚠️  could not clear an old webhook: ${err.message}`);
      }
    }

    let me = null;
    try {
      me = await call("getMe");
    } catch (err) {
      if (err.code === 401) {
        log("\n❌ That bot token is not valid.");
        log("   Open @BotFather → /mybots → your bot → API Token, and copy it again.");
        log("   Then:  rm .env  &&  bash run.sh");
        process.exit(1);
      }
      if (err.network) {
        log(`\n❌ ${err.message}`);
        log("   If Telegram is blocked on your network, switch to mobile data and retry.");
        process.exit(1);
      }
      throw err;
    }
    log(`🤖 Connected as @${me.username}`);
    log(`   Polling started ${stamp()}. Press Ctrl+C to stop.\n`);

    while (running) {
      try {
        await once();
        backoff = 1000;
      } catch (err) {
        stats.errors += 1;
        if (err.code === 401) {
          log("\n❌ Token rejected (401). Re-run setup: rm .env && bash run.sh");
          process.exit(1);
        }
        if (err.code === 409) {
          log("\n❌ Conflict (409): this bot is already being polled somewhere else.");
          log("   Close other Termux sessions / stop the Vercel webhook, then retry.");
          process.exit(1);
        }
        const wait = err.retryAfter ? err.retryAfter * 1000 : backoff;
        log(`   ⚠️  ${err.message} — retrying in ${Math.round(wait / 1000)}s`);
        await new Promise((r) => setTimeout(r, wait));
        backoff = Math.min(backoff * 2, 30000);
      }
    }
  }

  return { once, run, stop: () => (running = false), stats };
}

/* ------------------------- the actual runner ------------------------ */

async function main() {
  const ROOT = path.join(__dirname, "..");
  loadDotEnv(path.join(ROOT, ".env"));

  const token = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  if (!token) {
    console.error("No token found.\nRun:  bash run.sh   (it will ask for it once)");
    process.exit(1);
  }

  process.env.BOT_STORE_FILE = process.env.BOT_STORE_FILE || path.join(ROOT, "data", "store.json");

  const { createBot } = require("../lib/bot");
  const { createTelegram } = require("../lib/telegram");
  const { createStore } = require("../lib/store");
  const { createPaystack } = require("../lib/paystack");
  const { config, products } = require("../lib/config");

  const tg = createTelegram(token);
  // Human-readable activity log: who did what, and what went out.
  const raw = {};
  for (const method of Object.keys(tg)) {
    if (typeof tg[method] !== "function") continue;
    raw[method] = tg[method];
    tg[method] = async (...args) => {
      const result = await raw[method](...args);
      if (method === "sendMessage") {
        console.log(`   📤 ${clip(args[1], 80)}`);
      } else if (method === "sendInvoiceStars") {
        console.log(`   🧾 invoice: ${args[1]?.title} · ${args[1]?.prices?.[0]?.amount} ⭐`);
      } else if (method === "sendDocument") {
        console.log(`   📎 file sent`);
      }
      return result;
    };
  }

  const paystackKey = (process.env.PAYSTACK_SECRET_KEY || "").trim();
  const store = createStore(process.env);
  const bot = createBot({
    tg,
    store,
    config,
    products,
    paystack: paystackKey ? createPaystack(paystackKey) : null,
  });

  const who = (u) => {
    const name = u.first_name || u.username || "someone";
    return `${name} (${u.id})`;
  };

  const poller = createPoller({
    token,
    log: console.log,
    onUpdate: async (update) => {
      const from =
        update.message?.from || update.callback_query?.from || update.pre_checkout_query?.from;
      if (from) {
        const what =
          update.callback_query?.data ||
          update.message?.text ||
          (update.message?.successful_payment ? "⭐ payment" : "update");
        console.log(`[${stamp()}] 📥 ${who(from)}: ${clip(what)}`);
      }
      await bot.handleUpdate(update);
    },
  });

  process.on("SIGINT", () => {
    console.log(`\n👋 Stopping. ${poller.stats.updates} updates handled.`);
    process.exit(0);
  });

  console.log(`\n🛍  ${config.storeName}`);
  console.log(`   Storage: ${store.kind} (${process.env.BOT_STORE_FILE})`);
  console.log(`   Payments: ${[
    config.flags.payments.stars && "Stars",
    config.flags.payments.paystack && paystackKey && "Paystack",
    config.flags.payments.transfer && process.env.BANK_ACCOUNT_NUMBER && "Bank transfer",
  ].filter(Boolean).join(" · ") || "none configured yet"}\n`);

  await poller.run();
}

module.exports = { createPoller, loadDotEnv };

if (require.main === module) {
  main().catch((err) => {
    console.error("❌", err.message);
    process.exit(1);
  });
}
