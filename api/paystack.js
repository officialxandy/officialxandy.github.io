const crypto = require('node:crypto');
const { config, requireConfig } = require('../lib/airtime-bot/config');
const { getOrder } = require('../lib/airtime-bot/orders');
const { isSuccessfulPayment } = require('../lib/airtime-bot/payment');
const { fulfillSuccessfulPayment } = require('../lib/airtime-bot/fulfillment');
const { sendOrderStatus } = require('../lib/airtime-bot/bot');

async function rawBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks).toString('utf8');
}

function hasValidSignature(raw, signature) {
  if (!signature) return false;
  const expected = crypto.createHmac('sha512', config.paystackSecretKey).update(raw).digest('hex');
  const received = Buffer.from(String(signature));
  const actual = Buffer.from(expected);
  return received.length === actual.length && crypto.timingSafeEqual(received, actual);
}

async function handlePaystackWebhook(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    requireConfig([['PAYSTACK_SECRET_KEY', config.paystackSecretKey]]);
    const raw = await rawBody(req);
    if (!hasValidSignature(raw, req.headers['x-paystack-signature'])) {
      return res.status(401).json({ ok: false, error: 'Invalid signature' });
    }

    const event = JSON.parse(raw);
    if (event.event !== 'charge.success') return res.status(200).json({ received: true });

    const payment = event.data || {};
    const reference = String(payment.reference || '');
    const order = await getOrder(reference);
    if (!order) {
      console.warn('[api/paystack] received an event for an unknown reference:', reference);
      return res.status(200).json({ received: true });
    }

    if (!isSuccessfulPayment(payment, order)) {
      console.warn('[api/paystack] payment did not match the order:', reference);
      return res.status(200).json({ received: true });
    }

    const outcome = await fulfillSuccessfulPayment(reference, payment);
    if (outcome.order?.telegramChatId) {
      await sendOrderStatus(outcome.order.telegramChatId, outcome);
    }
    return res.status(200).json({ received: true, status: outcome.order?.status || outcome.kind });
  } catch (error) {
    console.error('[api/paystack]', error.message);
    // A 500 makes Paystack retry transient failures. Fulfillment is idempotent
    // because the order is locked and its reference is reused with VTPass.
    return res.status(500).json({ ok: false, error: 'Webhook processing failed' });
  }
}

module.exports = handlePaystackWebhook;
module.exports.config = { api: { bodyParser: false } };
