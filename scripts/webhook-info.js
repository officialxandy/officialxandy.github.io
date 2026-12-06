(async function webhookInfo() {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    console.error('Set TELEGRAM_BOT_TOKEN first.');
    process.exitCode = 1;
    return;
  }

  const response = await fetch(`https://api.telegram.org/bot${token}/getWebhookInfo`);
  const body = await response.json();
  if (!response.ok || !body.ok) {
    console.error(body);
    process.exitCode = 1;
    return;
  }
  console.log(JSON.stringify(body.result, null, 2));
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
