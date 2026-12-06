/**
 * POST /api/telegram  — Telegram webhook (production bot)
 * POST /api/telegram?bot=test — same code against a separate TEST bot token
 *
 * Vercel can't easily serve two functions with one body-reading flow, so the
 * token is chosen by query param. Set the test webhook with:
 *   node bot/scripts/setup-webhook.js --test
 *
 * GET /api/telegram?action=info  → webhook status (no secrets)
 * GET /api/telegram?action=setup → self-register the webhook
 *   Requires ?key=<TELEGRAM_WEBHOOK_SECRET>, or admin auth with
 *   ?admin=<numeric telegram id listed in ADMIN_IDS>. Use when you'd rather not
 *   run a script or paste a token into a terminal — see bot/README.md §3b.
 *
 * This module must stay CommonJS (package.json has no "type": "module") because
 * lib/*.js use require().
 */

const crypto = require("node:crypto");
const { createBot } = require("../lib/bot");
const { createTelegram } = require("../lib/telegram");
const { createStore } = require("../lib/store");
const { createPaystack } = require("../lib/paystack");
const { config, products } = require("../lib/config");

// Read at request time, not module load: envs added in Vercel after a deploy
// (and tests) then behave as expected.
const tokenFor = (isTest) =>
  String((isTest ? process.env.TELEGRAM_TEST_BOT_TOKEN : process.env.TELEGRAM_BOT_TOKEN) || "").trim();
const adminIds = () =>
  String(process.env.ADMIN_IDS || "").split(/[,\s]+/).filter(Boolean);

function pickToken(req) {
  const isTest = new URL(req.url, "http://x").searchParams.get("bot") === "test";
  return { isTest, token: tokenFor(isTest) };
}

function build(req) {
  const { isTest, token } = pickToken(req);
  const tg = createTelegram(token);
  const paystackKey = String(process.env.PAYSTACK_SECRET_KEY || "").trim();
  const paystack = paystackKey ? createPaystack(paystackKey) : null;
  const bot = createBot({ tg, store: createStore(process.env), config, products, paystack });
  return { bot, token, isTest };
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a || ""));
  const y = Buffer.from(String(b || ""));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
}

function publicBase(req) {
  if (process.env.BOT_PUBLIC_URL) return process.env.BOT_PUBLIC_URL.replace(/\/$/, "");
  const host = req.headers["x-forwarded-host"] || req.headers.host || "";
  const proto = req.headers["x-forwarded-proto"] || "https";
  return `${proto}://${host}`;
}

module.exports = async function handler(req, res) {
  const url = new URL(req.url, `https://${req.headers.host || "localhost"}`);

  /* ---------------------------- GET ---------------------------- */
  if (req.method === "GET") {
    const action = url.searchParams.get("action") || "status";
    const { token, isTest } = pickToken(req);
    const secret = process.env.TELEGRAM_WEBHOOK_SECRET || "";

    if (action === "status" || !token) {
      return res.status(200).json({
        ok: Boolean(token),
        service: "xandy-store-bot",
        bot: isTest ? "test" : "production",
        tokenConfigured: Boolean(token),
        secretConfigured: Boolean(secret),
        adminsConfigured: adminIds().length,
        storage: process.env.SUPABASE_URL ? "supabase" : process.env.BOT_STORE_FILE ? "file" : "memory",
        webhook: token ? (await createTelegram(token).getWebhookInfo().catch((e) => ({ error: e.message }))) : null,
      });
    }

    if (action === "setup") {
      if (!secret) {
        return res.status(400).json({ ok: false, error: "Set TELEGRAM_WEBHOOK_SECRET first, then retry." });
      }
      const authorized =
        safeEqual(url.searchParams.get("key"), secret) ||
        (url.searchParams.get("admin") && adminIds().includes(url.searchParams.get("admin")));
      if (!authorized) {
        return res.status(403).json({
          ok: false,
          error: "Not authorized. Add ?key=<TELEGRAM_WEBHOOK_SECRET> or ?admin=<your telegram id>.",
        });
      }
      const hookUrl = `${publicBase(req)}/api/telegram${isTest ? "?bot=test" : ""}`;
      try {
        const tg = createTelegram(token);
        // Pass the secret only when real; Telegram rejects empty secret_token.
        await tg.setWebhook(hookUrl, secret || undefined);
        const me = await tg.getMe();
        const info = await tg.getWebhookInfo();
        console.log(`[telegram] webhook registered → ${hookUrl}`);
        return res.status(200).json({
          ok: true,
          message: "Webhook registered. Open Telegram and send /start.",
          bot: me.username ? `@${me.username}` : me.id,
          webhook: info.url,
          pendingUpdates: info.pending_update_count,
          allowedUpdates: info.allowed_updates,
        });
      } catch (err) {
        return res.status(502).json({ ok: false, error: err.message });
      }
    }

    return res.status(200).json({ ok: Boolean(token), service: "xandy-store-bot" });
  }

  /* ---------------------------- POST --------------------------- */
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
