const crypto = require('node:crypto');
const { config } = require('./config');
const store = require('./store');

function stateKey(chatId) {
  return `airtime:state:${chatId}`;
}

function orderKey(reference) {
  return `airtime:order:${reference}`;
}

function lastOrderKey(chatId) {
  return `airtime:last-order:${chatId}`;
}

async function getState(chatId) {
  return store.getJson(stateKey(chatId));
}

async function saveState(chatId, state) {
  return store.setJson(stateKey(chatId), state, config.stateTtlSeconds);
}

async function clearState(chatId) {
  return store.remove(stateKey(chatId));
}

async function saveLastOrder(chatId, reference) {
  return store.set(lastOrderKey(chatId), reference, config.orderTtlSeconds);
}

async function getLastOrderReference(chatId) {
  return store.get(lastOrderKey(chatId));
}

async function getOrder(reference) {
  return store.getJson(orderKey(reference));
}

async function createOrder(order) {
  const now = new Date().toISOString();
  const completeOrder = {
    ...order,
    createdAt: order.createdAt || now,
    updatedAt: now
  };
  await store.setJson(orderKey(order.reference), completeOrder, config.orderTtlSeconds);
  await saveLastOrder(order.telegramChatId, order.reference);
  return completeOrder;
}

async function updateOrder(reference, patch) {
  const current = await getOrder(reference);
  if (!current) return null;
  const updated = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString()
  };
  await store.setJson(orderKey(reference), updated, config.orderTtlSeconds);
  return updated;
}

async function withOrderLock(reference, callback) {
  const key = `airtime:lock:${reference}`;
  const token = await store.acquireLock(key, 120);
  if (!token) return { locked: true, order: await getOrder(reference) };

  try {
    return { locked: false, value: await callback() };
  } finally {
    await store.releaseLock(key, token);
  }
}

function createReference() {
  const stamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `XANDY-${stamp}-${random}`;
}

module.exports = {
  getState,
  saveState,
  clearState,
  saveLastOrder,
  getLastOrderReference,
  getOrder,
  createOrder,
  updateOrder,
  withOrderLock,
  createReference
};
