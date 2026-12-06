#!/usr/bin/env node
/**
 * Send one message to every user who ever started the bot.
 *   node bot/scripts/broadcast.js "New drop: AI Prompt Vault is live 🧠 /shop"
 * Rate-limited to ~25 msg/sec (Telegram's comfortable limit is ~30).
 */
const fs = require("node:fs");
const path = require("node:path");

const envFile = path.join(__dirname, "..", ".env");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const { createStore } = require("../lib/store");
const { createTelegram } = require("../lib/telegram");
const { config } = require("../lib/config");

const text = process.argv.slice(2).join(" ").trim();
if (!text) {
  console.error('Usage: node bot/scripts/broadcast.js "your message"');
  process.exit(1);
}

(async () => {
  const store = createStore(process.env);
  const tg = createTelegram(config.tokens.telegram);
  const users = Object.values(await store.list("user:"));
  if (!users.length) {
    console.log("No users yet — share the bot link first.");
    return;
  }
  let sent = 0;
  let blocked = 0;
  for (const u of users) {
    try {
      await tg.sendMessage(u.id, text);
      sent += 1;
    } catch (err) {
      blocked += 1;
      if (/403|blocked/i.test(String(err.message))) {
        await store.update(`user:${u.id}`, (cur) => (cur ? { ...cur, blocked: true } : cur));
      }
    }
    await new Promise((r) => setTimeout(r, 40));
  }
  console.log(`✅ sent ${sent}/${users.length} (${blocked} unreachable)`);
})();
