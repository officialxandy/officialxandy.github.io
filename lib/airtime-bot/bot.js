const { config } = require('./config');
const {
  normalizeNigerianPhone,
  parseAmount,
  formatNaira,
  formatPhone,
  getNetwork
} = require('./validation');
const {
  getState,
  saveState,
  clearState,
  getLastOrderReference,
  getOrder,
  createOrder,
  updateOrder,
  createReference
} = require('./orders');
const { initializePayment, verifyPayment, isSuccessfulPayment } = require('./payment');
const { fulfillSuccessfulPayment } = require('./fulfillment');
const {
  sendMessage,
  answerCallbackQuery,
  mainKeyboard,
  networkKeyboard,
  amountKeyboard,
  confirmationKeyboard,
  paymentKeyboard,
  orderStatusKeyboard
} = require('./telegram');

function userName(user) {
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim();
  return name || (user?.username ? `@${user.username}` : 'there');
}

function welcomeText(user) {
  return [
    `Hey ${userName(user)} 😎`,
    '',
    'Welcome to Xandy Airtime. Buy airtime for any Nigerian network in a few taps.',
    '',
    'Choose an option below to get started.'
  ].join('\n');
}

function helpText() {
  return [
    'How it works:',
    '1. Choose a network and enter the Nigerian phone number.',
    '2. Select an amount and confirm your order.',
    '3. Pay securely through Paystack.',
    '4. Airtime is sent after payment is verified.',
    '',
    `Amounts: ${formatNaira(config.minAirtime)} to ${formatNaira(config.maxAirtime)}.`,
    'Commands: /start, /buy, /cancel, /help'
  ].join('\n');
}

async function beginPurchase(chatId) {
  await saveState(chatId, { step: 'awaiting_network' });
  return sendMessage(chatId, 'Which network should receive the airtime?', {
    reply_markup: networkKeyboard()
  });
}

async function askForAmount(chatId, state) {
  await saveState(chatId, { ...state, step: 'awaiting_amount' });
  return sendMessage(chatId, [
    `Great — ${getNetwork(state.network).label} for ${formatPhone(state.phone)}.`,
    `Choose an amount from ${formatNaira(config.minAirtime)} to ${formatNaira(config.maxAirtime)}.`
  ].join('\n'), { reply_markup: amountKeyboard() });
}

async function showConfirmation(chatId, state, amount) {
  const network = getNetwork(state.network);
  const nextState = { ...state, amount, step: 'awaiting_confirmation' };
  await saveState(chatId, nextState);
  return sendMessage(chatId, [
    'Please confirm your order:',
    '',
    `Network: ${network.label}`,
    `Phone: ${formatPhone(state.phone)}`,
    `Amount: ${formatNaira(amount)}`,
    '',
    'You will be redirected to secure Paystack checkout after tapping Pay now.'
  ].join('\n'), { reply_markup: confirmationKeyboard() });
}

async function sendPaymentPrompt(chatId, order) {
  return sendMessage(chatId, [
    'Your order is ready for payment.',
    '',
    `Network: ${getNetwork(order.network).label}`,
    `Phone: ${formatPhone(order.phone)}`,
    `Amount: ${formatNaira(order.amount)}`,
    `Reference: ${order.reference}`,
    '',
    'Tap the payment button, complete checkout, then tap “I have paid — check”.'
  ].join('\n'), { reply_markup: paymentKeyboard(order.reference, order.paymentUrl) });
}

async function startPayment(chatId, user, state) {
  if (state.orderReference) {
    const existing = await getOrder(state.orderReference);
    if (existing?.paymentUrl && ['creating_payment', 'pending_payment'].includes(existing.status)) {
      return sendPaymentPrompt(chatId, existing);
    }
  }

  const reference = createReference();
  const order = await createOrder({
    reference,
    telegramChatId: String(chatId),
    telegramUserId: String(user?.id || chatId),
    telegramUsername: user?.username || '',
    network: state.network,
    phone: state.phone,
    amount: state.amount,
    currency: 'NGN',
    status: 'creating_payment',
    paymentStatus: 'unpaid'
  });

  await saveState(chatId, { ...state, step: 'awaiting_payment', orderReference: reference });

  try {
    const payment = await initializePayment(order);
    const updated = await updateOrder(reference, {
      status: 'pending_payment',
      paymentUrl: payment.authorization_url,
      paymentAccessCode: payment.access_code || null,
      paymentInitializedAt: new Date().toISOString()
    });
    return sendPaymentPrompt(chatId, updated);
  } catch (error) {
    await updateOrder(reference, {
      status: 'payment_init_failed',
      paymentError: error.message
    });
    await clearState(chatId);
    console.error('[bot] payment initialization:', error.message);
    return sendMessage(chatId, 'I could not create the payment link right now. Nothing was charged. Please try again in a moment.', {
      reply_markup: mainKeyboard()
    });
  }
}

function statusMessage(outcome) {
  const order = outcome?.order;
  if (!order) return 'I could not find that order. Start a new purchase from the menu.';

  if (outcome.kind === 'locked') {
    return 'I am still checking that payment. Tap Check again in a few seconds.';
  }

  if (order.status === 'success') {
    return [
      '✅ Airtime sent successfully!',
      '',
      `${getNetwork(order.network).label} ${formatNaira(order.amount)} sent to ${formatPhone(order.phone)}.`,
      `Reference: ${order.reference}`
    ].join('\n');
  }

  if (order.status === 'fulfillment_pending') {
    return [
      '⏳ Payment confirmed — airtime is processing.',
      '',
      `We are waiting for the ${getNetwork(order.network).label} provider to finish sending ${formatNaira(order.amount)} to ${formatPhone(order.phone)}.`,
      `Reference: ${order.reference}`
    ].join('\n');
  }

  if (order.status === 'fulfillment_failed') {
    return [
      '⚠️ Payment confirmed, but the airtime provider did not complete the order automatically.',
      '',
      `Please keep this reference for support: ${order.reference}`,
      'Do not pay again for this order.'
    ].join('\n');
  }

  if (order.status === 'pending_payment' || order.status === 'creating_payment') {
    return 'I have not seen a successful payment for this order yet. Complete checkout, then tap Check again.';
  }

  return `Order ${order.reference} is currently ${order.status}. Please try Check again or start a new order.`;
}

async function sendOrderStatus(chatId, outcome) {
  const order = outcome?.order;
  if (order && ['success', 'fulfillment_pending', 'fulfillment_failed'].includes(order.status)) {
    await clearState(chatId);
  }
  const replyMarkup = order?.reference ? orderStatusKeyboard(order.reference) : mainKeyboard();
  return sendMessage(chatId, statusMessage(outcome), { reply_markup: replyMarkup });
}

async function checkPayment(chatId, reference) {
  const order = await getOrder(reference);
  if (!order) return sendMessage(chatId, 'That order has expired or does not exist. Start a new purchase.', { reply_markup: mainKeyboard() });
  if (String(order.telegramChatId) !== String(chatId)) {
    return sendMessage(chatId, 'That order belongs to a different Telegram chat.', { reply_markup: mainKeyboard() });
  }

  if (['success', 'fulfillment_failed'].includes(order.status)) {
    return sendOrderStatus(chatId, { kind: 'already_processed', order });
  }

  try {
    const payment = await verifyPayment(reference, order);
    if (!isSuccessfulPayment(payment, order)) {
      return sendMessage(chatId, 'I have not received a matching successful payment yet. If you just paid, wait a few seconds and tap Check again.', {
        reply_markup: orderStatusKeyboard(reference)
      });
    }

    const outcome = await fulfillSuccessfulPayment(reference, payment);
    return sendOrderStatus(chatId, outcome);
  } catch (error) {
    console.error('[bot] payment check:', error.message);
    return sendMessage(chatId, 'I could not verify the payment right now. Your order is still safe — please tap Check again shortly.', {
      reply_markup: orderStatusKeyboard(reference)
    });
  }
}

async function showLastOrder(chatId) {
  const reference = await getLastOrderReference(chatId);
  if (!reference) return sendMessage(chatId, 'You do not have an order yet. Tap Buy airtime to get started.', { reply_markup: mainKeyboard() });
  const order = await getOrder(reference);
  if (!order) return sendMessage(chatId, 'Your last order has expired. Tap Buy airtime to place a new one.', { reply_markup: mainKeyboard() });
  if (order.status === 'pending_payment' || order.status === 'creating_payment') return sendPaymentPrompt(chatId, order);
  return sendOrderStatus(chatId, { kind: 'already_processed', order });
}

async function handleCallback(query) {
  const chatId = query.message?.chat?.id;
  if (chatId === undefined || chatId === null) return;
  const data = String(query.data || '');
  const user = query.from || {};
  await answerCallbackQuery(query.id);

  if (data === 'buy_airtime') return beginPurchase(chatId);
  if (data === 'main_menu') {
    await clearState(chatId);
    return sendMessage(chatId, 'Main menu:', { reply_markup: mainKeyboard() });
  }
  if (data === 'help') return sendMessage(chatId, helpText(), { reply_markup: mainKeyboard() });
  if (data === 'last_order') return showLastOrder(chatId);
  if (data === 'cancel_order') {
    await clearState(chatId);
    return sendMessage(chatId, 'Order cancelled. No payment was taken.', { reply_markup: mainKeyboard() });
  }

  if (data.startsWith('network:')) {
    const networkKey = data.slice('network:'.length);
    if (!getNetwork(networkKey)) return sendMessage(chatId, 'Please choose one of the listed networks.', { reply_markup: networkKeyboard() });
    await saveState(chatId, { step: 'awaiting_phone', network: networkKey });
    return sendMessage(chatId, `Send the ${getNetwork(networkKey).label} phone number to recharge.\n\nExample: 08031234567`, {
      reply_markup: { inline_keyboard: [[{ text: 'Cancel', callback_data: 'cancel_order' }]] }
    });
  }

  if (data === 'amount_custom') {
    const state = await getState(chatId);
    if (!state || !state.network || !state.phone) return beginPurchase(chatId);
    await saveState(chatId, { ...state, step: 'awaiting_amount' });
    return sendMessage(chatId, `Type an amount between ${formatNaira(config.minAirtime)} and ${formatNaira(config.maxAirtime)}.\n\nExample: 750`, {
      reply_markup: { inline_keyboard: [[{ text: 'Cancel', callback_data: 'cancel_order' }]] }
    });
  }

  if (data.startsWith('amount:')) {
    const state = await getState(chatId);
    if (!state || state.step !== 'awaiting_amount') return beginPurchase(chatId);
    const amount = parseAmount(data.slice('amount:'.length), config.minAirtime, config.maxAirtime);
    if (!amount) return sendMessage(chatId, 'That amount is not available. Please choose again.', { reply_markup: amountKeyboard() });
    return showConfirmation(chatId, state, amount);
  }

  if (data === 'confirm_order') {
    const state = await getState(chatId);
    if (!state || !state.network || !state.phone || !state.amount) return beginPurchase(chatId);
    return startPayment(chatId, user, state);
  }

  if (data.startsWith('check:')) return checkPayment(chatId, data.slice('check:'.length));

  return sendMessage(chatId, 'I did not understand that option. Tap Buy airtime to start again.', { reply_markup: mainKeyboard() });
}

async function handleMessage(message) {
  const chatId = message.chat?.id;
  if (chatId === undefined || chatId === null) return;
  const text = String(message.text || '').trim();
  const user = message.from || {};

  if (text === '/start' || text.startsWith('/start ')) {
    await clearState(chatId);
    return sendMessage(chatId, welcomeText(user), { reply_markup: mainKeyboard() });
  }
  if (text === '/help') return sendMessage(chatId, helpText(), { reply_markup: mainKeyboard() });
  if (text === '/cancel') {
    await clearState(chatId);
    return sendMessage(chatId, 'Order cancelled. No payment was taken.', { reply_markup: mainKeyboard() });
  }
  if (text === '/buy' || /^buy( airtime)?$/i.test(text)) return beginPurchase(chatId);

  const state = await getState(chatId);
  if (!state) return sendMessage(chatId, 'Tap Buy airtime to place an order.', { reply_markup: mainKeyboard() });

  if (state.step === 'awaiting_phone') {
    const phone = normalizeNigerianPhone(text);
    if (!phone) {
      return sendMessage(chatId, 'That does not look like a valid Nigerian mobile number. Try 08031234567 or +2348031234567.');
    }
    return askForAmount(chatId, { ...state, phone });
  }

  if (state.step === 'awaiting_amount') {
    const amount = parseAmount(text, config.minAirtime, config.maxAirtime);
    if (!amount) {
      return sendMessage(chatId, `Enter a whole naira amount from ${formatNaira(config.minAirtime)} to ${formatNaira(config.maxAirtime)}. Example: 750.`);
    }
    return showConfirmation(chatId, state, amount);
  }

  if (state.step === 'awaiting_confirmation') {
    return sendMessage(chatId, 'Use the buttons below to confirm or change the order.', { reply_markup: confirmationKeyboard() });
  }

  if (state.step === 'awaiting_payment' && state.orderReference) {
    const order = await getOrder(state.orderReference);
    if (order?.paymentUrl) return sendPaymentPrompt(chatId, order);
  }

  return sendMessage(chatId, 'Tap Buy airtime to start a fresh order.', { reply_markup: mainKeyboard() });
}

async function handleUpdate(update) {
  if (update?.callback_query) return handleCallback(update.callback_query);
  if (update?.message) return handleMessage(update.message);
  return null;
}

module.exports = {
  handleUpdate,
  checkPayment,
  sendOrderStatus,
  statusMessage,
  welcomeText,
  helpText
};
