#!/usr/bin/env node
/**
 * Point Telegram at your deployed function.
 *
 *   node bot/scripts/setup-webhook.js                 # production bot
 *   node bot/scripts/setup-webhook.js --test          # test bot (?bot=test)
 *   node bot/scripts/setup-webhook.js --info          # what is Telegram sending where?
 *   node bot/scripts/setup-webhook.js --delete        # stop delivery
 *
 * Reads BOT_PUBLIC_URL + TELEGRAM_BOT_TOKEN (+ TELEGRAM_TEST_BOT_TOKEN,
 * TELEGRAM_WEBHOOK_SECRET) from your shell or from bot/.env.
 */
const fs = require("node:fs");
const path = require("node:path");

function loadEnv() {
  const file = path.join(__dirname, "..", ".env");
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m) continue;
    if (process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}
loadEnv();

const args = process.argv.slice(2);
const isTest = args.includes("--test");
const wantInfo = args.includes("--info");
const wantDelete = args.includes("--delete");

if (process.env.TELEGRAM_BOT_TOKEN && !process.env.TELEGRAM_WEBHOOK_SECRET) {
  console.warn(
    "⚠️  TELEGRAM_WEBHOOK_SECRET is empty. Anyone who finds your function URL can post fake updates.\n" +
      "    Generate one: openssl rand -hex 24\n"
  );
}

const token = isTest ? process.env.TELEGRAM_TEST_BOT_TOKEN : process.env.TELEGRAM_BOT_TOKEN;
const base = (process.env.BOT_PUBLIC_URL || "").replace(/\/$/, "");
const secret = process.env.TELEGRAM_WEBHOOK_SECRET || "";

async function api(method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {}),
  });
  const body = await res.json().catch(() => ({}));
  if (!body.ok) throw new Error(`${method}: ${body.description || res.status}`);
  return body.result;
}

(async () => {
  if (!token) {
    console.error(
      `Missing ${isTest ? "TELEGRAM_TEST_BOT_TOKEN" : "TELEGRAM_BOT_TOKEN"}.` +
        ` Put it in bot/.env or export it.`
    );
    process.exit(1);
  }

  const me = await api("getMe");
  console.log(`Bot: @${me.username} (${me.id})`);

  if (wantDelete) {
    await api("deleteWebhook", { drop_pending_updates: true });
    console.log("Webhook removed. The bot will not receive updates.");
    return;
  }

  if (wantInfo) {
    const info = await api("getWebhookInfo");
    console.log(JSON.stringify(info, null, 2));
    return;
  }

  if (!base) {
    console.error("Missing BOT_PUBLIC_URL (e.g. https://xandy-store.vercel.app).");
    process.exit(1);
  }

  const url = `${base}/api/telegram${isTest ? "?bot=test" : ""}`;
  await api("setWebhook", {
    url,
    secret_token: secret || undefined,
    allowed_updates: ["message", "callback_query", "pre_checkout_query", "successful_payment"],
    drop_pending_updates: true,
    max_connections: 40,
  });
  console.log(`✅ Webhook set → ${url}`);
  console.log(`   secret header: ${secret ? "enabled" : "NOT SET (add TELEGRAM_WEBHOOK_SECRET)"}`);
  console.log(`   Open https://t.me/${me.username} and send /start`);
})().catch((err) => {
  console.error("❌", err.message);
  if (/404|not found/i.test(err.message)) {
    console.error("   Is the deployment live? Do Git → Vercel need a push?");
  }
  process.exit(1);
});
