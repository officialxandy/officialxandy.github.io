const { config } = require('../lib/airtime-bot/config');

module.exports = function health(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  return res.status(200).json({
    ok: true,
    service: 'official-xandy-airtime-bot',
    paymentProvider: 'paystack',
    airtimeProvider: config.airtimeProvider,
    storage: config.hasRedis ? 'redis' : (config.isProduction ? 'missing' : 'local-memory'),
    configuration: {
      telegram: Boolean(config.botToken && config.webhookSecret),
      paystack: Boolean(config.paystackSecretKey),
      vtpass: Boolean(config.vtpassApiKey && config.vtpassPublicKey && config.vtpassSecretKey),
      persistentStorage: config.hasRedis
    },
    timestamp: new Date().toISOString()
  });
};
