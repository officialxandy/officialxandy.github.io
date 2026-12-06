const { config } = require('../lib/airtime-bot/config');
const { handleUpdate } = require('../lib/airtime-bot/bot');

function parseBody(body) {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch (error) {
      return {};
    }
  }
  return body;
}

module.exports = async function telegramWebhook(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (config.isProduction && !config.webhookSecret) {
    return res.status(500).json({ ok: false, error: 'Telegram webhook secret is not configured' });
  }
  if (config.webhookSecret && req.headers['x-telegram-bot-api-secret-token'] !== config.webhookSecret) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  try {
    await handleUpdate(parseBody(req.body));
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('[api/telegram]', error.message);
    // Telegram retries failed webhook responses. Return 200 after logging so one
    // malformed update does not cause a retry storm.
    return res.status(200).json({ ok: false });
  }
};
