(async function registerWebhook() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const configuredUrl = process.env.BOT_PUBLIC_URL;
  const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '';
  const baseUrl = (configuredUrl || vercelUrl || '').replace(/\/+$/, '');

  if (!token || !baseUrl) {
    console.error('Set TELEGRAM_BOT_TOKEN and BOT_PUBLIC_URL (or VERCEL_URL) first.');
    process.exitCode = 1;
    return;
  }

  const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url: `${baseUrl}/api/telegram`,
      ...(secret ? { secret_token: secret } : {})
    })
  });
  const body = await response.json();
  if (!response.ok || !body.ok) {
    console.error(body);
    process.exitCode = 1;
    return;
  }
  console.log(`Webhook registered: ${baseUrl}/api/telegram`);
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
