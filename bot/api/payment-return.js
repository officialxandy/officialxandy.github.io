/**
 * GET /api/payment-return?order=X — where Paystack drops the buyer after paying.
 * The webhook is the source of truth; this page just tells the buyer to go back
 * to Telegram, and (best effort) kicks a delivery if the webhook is slow.
 */
const { createTelegram } = require("../lib/telegram");
const { createStore } = require("../lib/store");
const { createPaystack } = require("../lib/paystack");
const { createBot } = require("../lib/bot");
const { config, products } = require("../lib/config");

const tokenOf = (name) => String(process.env[name] || "").trim();

module.exports = async function handler(req, res) {
  const url = new URL(req.url, `https://${req.headers.host || "localhost"}`);
  const orderId = url.searchParams.get("order") || "";
  const botUsername = config.botUsername || "";
  const back = botUsername ? `https://t.me/${botUsername}` : "Telegram";

  let note = "Your access arrives in the bot chat as soon as the payment shows up.";
  try {
    const paystackKey = tokenOf("PAYSTACK_SECRET_KEY");
    const botToken = tokenOf("TELEGRAM_BOT_TOKEN");
    if (orderId && paystackKey && botToken) {
      const store = createStore(process.env);
      const order = await store.get(`order:${orderId}`);
      if (order?.status === "paid") {
        note = "This order is already paid — open Telegram to see your access.";
      } else if (order?.paystackRef) {
        const paystack = createPaystack(paystackKey);
        const tx = await paystack.verify(order.paystackRef);
        if (tx?.status === "success" && tx.amountMinor >= order.amountMinor) {
          const tg = createTelegram(botToken);
          const bot = createBot({ tg, store, config, products, paystack });
          await bot._internals.markPaidAndDeliver(order, order.userId);
          note = "Payment confirmed ✅ Your access is in the bot chat now.";
        } else {
          note = "We haven't seen the payment yet. If you were charged, wait a minute and check Telegram.";
        }
      }
    }
  } catch (err) {
    console.error("[payment-return]", err?.message || err);
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Payment · ${config.storeName}</title>
<style>
  :root{color-scheme:dark}
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b0f;color:#f4f1ea;
       font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;padding:24px}
  .card{max-width:460px;width:100%;background:#14141b;border:1px solid #2a2a36;border-radius:20px;padding:32px;text-align:center}
  h1{font-size:1.35rem;margin:0 0 8px}
  p{color:#a9a7b0;margin:0 0 24px}
  a{display:inline-block;background:#d8b25c;color:#171308;text-decoration:none;font-weight:700;
    padding:14px 22px;border-radius:999px}
  code{color:#8f8b98;font-size:.82rem}
</style></head>
<body><div class="card">
  <div style="font-size:2rem">⭐</div>
  <h1>Thanks — payment received</h1>
  <p>${note}</p>
  <a href="${back}">Open the bot 👋</a>
  <p style="margin-top:20px"><code>${orderId ? `Order ${orderId}` : ""}</code></p>
</div></body></html>`);
};
