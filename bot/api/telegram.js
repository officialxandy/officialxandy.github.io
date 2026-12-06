/**
 * POST /api/telegram  — Telegram webhook (production bot)
 * POST /api/telegram?bot=test — same code against a separate TEST bot token
 *
 * Vercel can't easily serve two functions with one body-reading flow, so the
 * token is chosen by query param. Set the test webhook with:
 *   node bot/scripts/setup-webhook.js --test
 */

const { createBot } = require("../lib/bot");
const { createTelegram } = require("../lib/telegram");
const { createStore } = require("../lib/store");
const { createPaystack } = require("../lib/paystack");
const { config, products } = require("../lib/config");

function build(req) {
  const isTest = new URL(req.url, "http://x").searchParams.get("bot") === "test";
  const token = isTest ? config.tokens.telegramTest : config.tokens.telegram;
  const tg = createTelegram(token);
  const paystack = config.tokens.paystack ? createPaystack(config.tokens.paystack) : null;
  const bot = createBot({ tg, store: createStore(process.env), config, products, paystack });
  return { bot, token, isTest };
}

module.exports = async function handler(req, res) {
  if (req.method === "GET") {
    return res.status(200).json({ ok: true, service: "xandy-store-bot" });
  }
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "POST only" });
  }

  let update;
  try {
    update = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ ok: false, error: "invalid JSON" });
  }
  if (!update || typeof update !== "object") {
    return res.status(400).json({ ok: false, error: "empty update" });
  }
  // Cheap flood guard: real Telegram updates are small. Anyone posting megabytes
  // here is not Telegram.
  if (JSON.stringify(update).length > 100_000) {
    return res.status(413).json({ ok: false, error: "update too large" });
  }

  const { bot, token, isTest } = build(req);
  if (!token) {
    // Always 200 on webhook failures: Telegram retries non-2xx for 24h.
    console.error(`[telegram] missing ${isTest ? "TEST " : ""}bot token`);
    return res.status(200).json({ ok: false, error: "bot token not configured" });
  }

  // Verify the secret Telegram echoes back (blocks forged updates hitting your
  // endpoint and burning your database quota).
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET || "";
  if (secret) {
    const got = req.headers["x-telegram-bot-api-secret-token"];
    if (got !== secret) {
      console.warn("[telegram] bad secret token — rejected");
      return res.status(401).json({ ok: false });
    }
  }

  try {
    await bot.handleUpdate(update);
  } catch (err) {
    // Log loudly, but acknowledge so Telegram doesn't resend in a loop.
    console.error("[telegram] handler error:", err?.stack || err);
  }
  return res.status(200).json({ ok: true });
};
