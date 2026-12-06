/**
 * POST /api/paystack-webhook — Paystack charge.success → deliver automatically.
 *
 * Configure in Paystack → Settings → API Keys & Webhooks:
 *   https://<your-domain>/api/paystack-webhook
 *
 * Signature check uses PAYSTACK_SECRET_KEY (HMAC-SHA512 of the raw body).
 * We verify the amount against the stored order before delivering anything.
 */

const { createBot } = require("../lib/bot");
const { createTelegram } = require("../lib/telegram");
const { createStore } = require("../lib/store");
const { createPaystack } = require("../lib/paystack");
const { config, products } = require("../lib/config");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false });

  const secret = String(process.env.PAYSTACK_SECRET_KEY || "").trim();
  if (!secret) return res.status(200).json({ ok: false, error: "paystack not configured" });

  const raw = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
  const signature = req.headers["x-paystack-signature"];
  if (!createPaystack(secret).verifySignature(raw, signature)) {
    console.warn("[paystack] bad signature");
    return res.status(401).json({ ok: false });
  }

  let event;
  try {
    event = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ ok: false });
  }

  if (event?.event !== "charge.success") return res.status(200).json({ ok: true, ignored: true });

  const tx = event.data || {};
  const orderId = tx.reference || tx.metadata?.orderId;
  const store = createStore(process.env);
  const order = await store.get(`order:${orderId}`);
  if (!order) {
    console.warn("[paystack] unknown order", orderId);
    return res.status(200).json({ ok: true, ignored: "unknown order" });
  }
  if (order.status === "paid") return res.status(200).json({ ok: true, already: true });
  if (order.status === "paying") return res.status(200).json({ ok: true, in_progress: true });
  if (Number(tx.amount) < Number(order.amountMinor)) {
    console.warn("[paystack] underpayment", orderId, tx.amount, order.amountMinor);
    return res.status(200).json({ ok: false, error: "amount mismatch" });
  }

  const tg = createTelegram(String(process.env.TELEGRAM_BOT_TOKEN || "").trim());
  const bot = createBot({
    tg,
    store,
    config,
    products,
    paystack: createPaystack(secret),
  });

  // Claim the order first so a webhook and a /check click can't both deliver.
  const claimed = await store.update(`order:${orderId}`, (o) =>
    o && o.status !== "paid" ? { ...o, status: "paying" } : o
  );
  if (claimed?.status === "paid") return res.status(200).json({ ok: true, already: true });
  try {
    await bot._internals.markPaidAndDeliver(claimed, order.userId);
  } catch (err) {
    console.error("[paystack] delivery failed:", err?.stack || err);
    // Still 200: Paystack retries are fine, but we don't want infinite loops.
  }
  return res.status(200).json({ ok: true });
};
