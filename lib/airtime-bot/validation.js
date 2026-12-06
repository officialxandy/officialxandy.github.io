const NETWORKS = Object.freeze({
  mtn: Object.freeze({ label: 'MTN', serviceId: 'mtn' }),
  airtel: Object.freeze({ label: 'Airtel', serviceId: 'airtel' }),
  glo: Object.freeze({ label: 'Glo', serviceId: 'glo' }),
  '9mobile': Object.freeze({ label: '9mobile', serviceId: '9mobile' })
});

function normalizeNigerianPhone(input) {
  let value = String(input || '').trim().replace(/[()\-\s]/g, '');
  if (value.startsWith('+234')) value = `0${value.slice(4)}`;
  if (value.startsWith('234') && value.length === 13) value = `0${value.slice(3)}`;
  if (!/^0[789]\d{9}$/.test(value)) return null;
  return value;
}

function parseAmount(input, min = 50, max = 50000) {
  const cleaned = String(input || '')
    .replace(/[₦,\s]/g, '')
    .trim();
  if (!/^\d+$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  if (!Number.isSafeInteger(amount) || amount < min || amount > max) return null;
  return amount;
}

function formatNaira(amount) {
  return `₦${new Intl.NumberFormat('en-NG').format(amount)}`;
}

function formatPhone(phone) {
  if (!phone) return '';
  return `${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}`;
}

function getNetwork(key) {
  return NETWORKS[key] || null;
}

module.exports = {
  NETWORKS,
  normalizeNigerianPhone,
  parseAmount,
  formatNaira,
  formatPhone,
  getNetwork
};
