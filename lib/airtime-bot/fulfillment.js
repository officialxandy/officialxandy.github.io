const { getOrder, updateOrder, withOrderLock } = require('./orders');
const { isSuccessfulPayment } = require('./payment');
const { vendAirtime, requeryAirtime } = require('./provider');

const FINAL_STATUSES = new Set(['success', 'fulfillment_failed']);

async function fulfillSuccessfulPayment(reference, payment) {
  const lockedResult = await withOrderLock(reference, async () => {
    const order = await getOrder(reference);
    if (!order) return { kind: 'missing', order: null };
    if (!isSuccessfulPayment(payment, order)) return { kind: 'invalid_payment', order };
    if (FINAL_STATUSES.has(order.status)) return { kind: 'already_processed', order };

    const wasPending = order.status === 'fulfillment_pending';
    const paidOrder = await updateOrder(reference, {
      status: 'paid',
      paymentStatus: 'success',
      paidAt: order.paidAt || new Date().toISOString(),
      paymentChannel: payment.channel || payment.data?.channel || null
    });

    let result;
    try {
      result = wasPending ? await requeryAirtime(paidOrder) : await vendAirtime(paidOrder);
    } catch (error) {
      const failed = await updateOrder(reference, {
        status: 'fulfillment_failed',
        fulfillmentStatus: 'failed',
        fulfillmentError: error.message
      });
      return { kind: 'fulfillment_failed', order: failed, error };
    }

    if (result.status === 'success') {
      const delivered = await updateOrder(reference, {
        status: 'success',
        fulfillmentStatus: 'delivered',
        provider: result.provider,
        providerReference: result.providerReference || null,
        fulfilledAt: new Date().toISOString()
      });
      return { kind: 'success', order: delivered };
    }

    if (result.status === 'pending') {
      const pending = await updateOrder(reference, {
        status: 'fulfillment_pending',
        fulfillmentStatus: 'pending',
        provider: result.provider,
        providerReference: result.providerReference || null
      });
      return { kind: 'fulfillment_pending', order: pending };
    }

    const failed = await updateOrder(reference, {
      status: 'fulfillment_failed',
      fulfillmentStatus: 'failed',
      provider: result.provider,
      providerReference: result.providerReference || null,
      fulfillmentError: result.reason || 'The airtime provider rejected the order.'
    });
    return { kind: 'fulfillment_failed', order: failed };
  });

  if (lockedResult.locked) {
    return { kind: 'locked', order: lockedResult.order || await getOrder(reference) };
  }
  return lockedResult.value;
}

module.exports = { fulfillSuccessfulPayment, FINAL_STATUSES };
