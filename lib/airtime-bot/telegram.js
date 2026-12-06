const { config, requireConfig } = require('./config');

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function telegramRequest(method, payload) {
  requireConfig([['TELEGRAM_BOT_TOKEN', config.botToken]]);
  const response = await fetch(`https://api.telegram.org/bot${config.botToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.ok) {
    throw new Error(body.description || `Telegram ${method} failed with ${response.status}`);
  }
  return body.result;
}

async function sendMessage(chatId, text, options = {}) {
  return telegramRequest('sendMessage', {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
    ...options
  });
}

async function answerCallbackQuery(callbackQueryId, text = '') {
  try {
    return await telegramRequest('answerCallbackQuery', {
      callback_query_id: callbackQueryId,
      text: text || undefined
    });
  } catch (error) {
    console.error('[telegram] answerCallbackQuery:', error.message);
    return null;
  }
}

function inlineKeyboard(rows) {
  return { inline_keyboard: rows };
}

function mainKeyboard() {
  return inlineKeyboard([
    [{ text: '📱 Buy airtime', callback_data: 'buy_airtime' }],
    [
      { text: '📦 Last order', callback_data: 'last_order' },
      { text: '❓ Help', callback_data: 'help' }
    ]
  ]);
}

function networkKeyboard() {
  return inlineKeyboard([
    [
      { text: 'MTN', callback_data: 'network:mtn' },
      { text: 'Airtel', callback_data: 'network:airtel' }
    ],
    [
      { text: 'Glo', callback_data: 'network:glo' },
      { text: '9mobile', callback_data: 'network:9mobile' }
    ],
    [{ text: 'Cancel', callback_data: 'cancel_order' }]
  ]);
}

function amountKeyboard() {
  return inlineKeyboard([
    [
      { text: '₦100', callback_data: 'amount:100' },
      { text: '₦200', callback_data: 'amount:200' },
      { text: '₦500', callback_data: 'amount:500' }
    ],
    [
      { text: '₦1,000', callback_data: 'amount:1000' },
      { text: '₦2,000', callback_data: 'amount:2000' },
      { text: '₦5,000', callback_data: 'amount:5000' }
    ],
    [{ text: 'Enter another amount', callback_data: 'amount_custom' }],
    [{ text: 'Cancel', callback_data: 'cancel_order' }]
  ]);
}

function confirmationKeyboard() {
  return inlineKeyboard([
    [{ text: '✅ Pay now', callback_data: 'confirm_order' }],
    [{ text: 'Change details', callback_data: 'buy_airtime' }],
    [{ text: 'Cancel', callback_data: 'cancel_order' }]
  ]);
}

function paymentKeyboard(reference, paymentUrl) {
  return inlineKeyboard([
    [{ text: '💳 Open secure payment', url: paymentUrl }],
    [{ text: '✅ I have paid — check', callback_data: `check:${reference}` }],
    [{ text: 'Cancel order', callback_data: 'cancel_order' }]
  ]);
}

function orderStatusKeyboard(reference) {
  return inlineKeyboard([
    [{ text: '🔄 Check again', callback_data: `check:${reference}` }],
    [{ text: '📱 Buy more airtime', callback_data: 'buy_airtime' }],
    [{ text: 'Main menu', callback_data: 'main_menu' }]
  ]);
}

module.exports = {
  escapeHtml,
  telegramRequest,
  sendMessage,
  answerCallbackQuery,
  inlineKeyboard,
  mainKeyboard,
  networkKeyboard,
  amountKeyboard,
  confirmationKeyboard,
  paymentKeyboard,
  orderStatusKeyboard
};
