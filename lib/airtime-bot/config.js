function read(name, fallback) {
  const value = process.env[name];
  return value === undefined || value === '' ? fallback : value;
}

function readInt(name, fallback) {
  const value = Number.parseInt(read(name, String(fallback)), 10);
  return Number.isFinite(value) ? value : fallback;
}

function trimTrailingSlashes(value) {
  return String(value || '').replace(/\/+$/, '');
}

const redisUrl = read('UPSTASH_REDIS_REST_URL', read('KV_REST_API_URL', ''));
const redisToken = read('UPSTASH_REDIS_REST_TOKEN', read('KV_REST_API_TOKEN', ''));
const isProduction = process.env.NODE_ENV === 'production';

const config = Object.freeze({
  botToken: read('TELEGRAM_BOT_TOKEN', ''),
  botUsername: read('TELEGRAM_BOT_USERNAME', ''),
  webhookSecret: read('TELEGRAM_WEBHOOK_SECRET', ''),
  publicUrl: trimTrailingSlashes(read('BOT_PUBLIC_URL', '')),

  paystackSecretKey: read('PAYSTACK_SECRET_KEY', ''),
  paystackCallbackUrl: read('PAYSTACK_CALLBACK_URL', ''),
  defaultPaymentEmail: read('DEFAULT_PAYMENT_EMAIL', ''),
  paymentEmailDomain: read('PAYMENT_EMAIL_DOMAIN', 'example.com'),

  airtimeProvider: read('AIRTIME_PROVIDER', 'vtpass').toLowerCase(),
  vtpassBaseUrl: trimTrailingSlashes(read('VTPASS_BASE_URL', 'https://vtpass.com/api')),
  vtpassApiKey: read('VTPASS_API_KEY', ''),
  vtpassPublicKey: read('VTPASS_PUBLIC_KEY', ''),
  vtpassSecretKey: read('VTPASS_SECRET_KEY', ''),

  redisUrl: trimTrailingSlashes(redisUrl),
  redisToken,
  hasRedis: Boolean(redisUrl && redisToken),
  isProduction,

  minAirtime: readInt('MIN_AIRTIME_NGN', 50),
  maxAirtime: readInt('MAX_AIRTIME_NGN', 50000),
  stateTtlSeconds: readInt('STATE_TTL_SECONDS', 86400),
  orderTtlSeconds: readInt('ORDER_TTL_SECONDS', 604800)
});

function requireConfig(pairs) {
  const missing = pairs.filter(([, value]) => !value).map(([key]) => key);
  if (missing.length) {
    throw new Error(`Missing configuration: ${missing.join(', ')}`);
  }
}

module.exports = { config, requireConfig };
