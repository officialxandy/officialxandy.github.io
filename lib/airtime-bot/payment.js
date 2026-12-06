const { config, requireConfig } = require('./config');

function paymentEmailFor(order) {
  if (config.defaultPaymentEmail) return config.defaultPaymentEmail;
  const safeId = String(order.telegramUserId || order.telegramChatId || 'user').replace(/[^a-zA-Z0-9_-]/g, '');
  return `telegram-${safeId}@${config.paymentEmailDomain}`;
}

async function paystackRequest(path, options = {}) {
  requireConfig([['PAYSTACK_SECRET_KEY', config.paystackSecretKey]]);
  const response = await fetch(`https://api.paystack.co${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${config.paystackSecretKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.status) {
    throw new Error(body.message || `Paystack request failed with ${response.status}`);
  }
  return body.data;
}

async function initializePayment(order) {
  const payload = {
    email: paymentEmailFor(order),
    amount: order.amount * 100,
    currency: 'NGN',
    reference: order.reference,
    metadata: {
      order_reference: order.reference,
      telegram_chat_id: String(order.telegramChatId),
      network: order.network,
      phone: order.phone,
      airtime_amount_ngn: order.amount
    }
  };
  if (config.paystackCallbackUrl) payload.callback_url = config.paystackCallbackUrl;

  return paystackRequest('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

async function verifyPayment(reference) {
  return paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`);
}

function isSuccessfulPayment(payment, order) {
  if (!payment || !order) return false;
  const paymentReference = String(payment.reference || payment.data?.reference || '');
  const amount = Number(payment.amount || payment.data?.amount || 0);
  const currency = String(payment.currency || payment.data?.currency || 'NGN').toUpperCase();
  return payment.status === 'success'
    && paymentReference === order.reference
    && amount === order.amount * 100
    && currency === 'NGN';
}

module.exports = {
  initializePayment,
  verifyPayment,
  isSuccessfulPayment,
  paymentEmailFor
};
