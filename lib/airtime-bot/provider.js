const { config, requireConfig } = require('./config');
const { getNetwork } = require('./validation');

function providerResult(status, extra = {}) {
  return { status, ...extra };
}

function requireVtpass() {
  if (config.airtimeProvider !== 'vtpass') {
    throw new Error(`Unsupported airtime provider: ${config.airtimeProvider}. This bot is configured for VTPass.`);
  }

  requireConfig([
    ['VTPASS_API_KEY', config.vtpassApiKey],
    ['VTPASS_PUBLIC_KEY', config.vtpassPublicKey],
    ['VTPASS_SECRET_KEY', config.vtpassSecretKey]
  ]);
}

function parseVtpassResponse(body) {
  const transaction = body.content?.transactions || body.transactions || {};
  const code = String(body.code || '').toLowerCase();
  const transactionStatus = String(transaction.status || body.status || '').toLowerCase();
  const providerReference = transaction.transactionId || transaction.transaction_id || body.requestId || null;

  if (code === '000' || ['delivered', 'success', 'successful'].includes(transactionStatus)) {
    return providerResult('success', { provider: 'vtpass', providerReference });
  }

  if (['pending', 'initiated', 'processing', '099'].includes(code) || ['pending', 'initiated', 'processing'].includes(transactionStatus)) {
    return providerResult('pending', { provider: 'vtpass', providerReference });
  }

  return providerResult('failed', {
    provider: 'vtpass',
    providerReference,
    reason: body.response_description || body.message || transactionStatus || `VTPass code ${body.code || 'unknown'}`
  });
}

async function vtpassRequest(path, body) {
  const response = await fetch(`${config.vtpassBaseUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': config.vtpassApiKey,
      'public-key': config.vtpassPublicKey,
      'secret-key': config.vtpassSecretKey
    },
    body: JSON.stringify(body)
  });

  const responseBody = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`VTPass request failed with ${response.status}`);
  return responseBody;
}

async function vendAirtime(order) {
  const network = getNetwork(order.network);
  if (!network) throw new Error(`Unsupported network: ${order.network}`);
  requireVtpass();
  const body = await vtpassRequest('/pay', {
    request_id: order.reference,
    serviceID: network.serviceId,
    amount: order.amount,
    phone: order.phone
  });
  return parseVtpassResponse(body);
}

async function requeryAirtime(order) {
  const network = getNetwork(order.network);
  if (!network) throw new Error(`Unsupported network: ${order.network}`);
  requireVtpass();
  const body = await vtpassRequest('/requery', {
    request_id: order.reference,
    serviceID: network.serviceId
  });
  return parseVtpassResponse(body);
}

module.exports = { vendAirtime, requeryAirtime };
