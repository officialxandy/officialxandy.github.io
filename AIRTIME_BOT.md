# Xandy Airtime Telegram Bot

Nigeria-first Telegram bot for selling airtime on MTN, Airtel, Glo and 9mobile.

The bot uses real integrations only:

- **Telegram Bot API** for the chat flow and webhook.
- **Paystack** for checkout and payment verification.
- **VTPass** for airtime delivery.
- **Upstash Redis** for conversation state, orders and idempotency locks.

No card details or provider secrets are handled in the Telegram client. No mock payment or mock airtime path is included.

## Customer flow

1. User sends `/start` and taps **Buy airtime**.
2. Bot collects network, Nigerian mobile number and amount.
3. Bot creates a unique order reference and Paystack checkout link.
4. Paystack webhook or the **I have paid — check** button verifies the exact reference, NGN currency and amount.
5. VTPass receives the same order reference as its `request_id` and delivers the airtime.
6. The user receives a delivered, pending or support-needed status in Telegram.

## Files

```text
api/telegram.js                 Telegram webhook endpoint
api/paystack.js                 Signed Paystack webhook endpoint
api/health.js                   Deployment health check
lib/airtime-bot/bot.js          Conversation and order flow
lib/airtime-bot/payment.js      Paystack initialize/verify helpers
lib/airtime-bot/provider.js     VTPass airtime vending
lib/airtime-bot/fulfillment.js  Payment-to-airtime idempotency
lib/airtime-bot/store.js        Upstash Redis REST store
scripts/register-webhook.js     Telegram webhook registration
scripts/webhook-info.js         Telegram webhook diagnostics
.env.example                    Environment variable template
```

## Deploy on Vercel

This repository can continue serving the portfolio on GitHub Pages. Vercel can host the same checkout as serverless functions at `/api/`.

1. Create a bot with Telegram's **@BotFather** and copy the bot token.
2. Create a Paystack account and obtain the secret key. Configure the Paystack webhook URL as:
   `https://YOUR-VERCEL-DOMAIN/api/paystack`
3. Create an Upstash Redis database and copy its REST URL and REST token.
4. Create or activate a VTPass account and obtain the API key, public key and secret key.
5. Import this repository into Vercel with the repository root as the project root. No build command is required.
6. Add every variable in `.env.example` to Vercel. Use:
   - `VTPASS_BASE_URL=https://vtpass.com/api` for live airtime.
   - `PAYSTACK_SECRET_KEY=sk_live_...` for live payments.
   - `NODE_ENV=production` is set by Vercel automatically.
7. Deploy and check `https://YOUR-VERCEL-DOMAIN/api/health`.
8. Register the Telegram webhook from a local shell with the production environment variables loaded:

   ```bash
   npm run set-webhook
   ```

   This registers `https://YOUR-VERCEL-DOMAIN/api/telegram` and the configured Telegram secret token.

## Required environment variables

See `.env.example`. In production, the required groups are:

- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_WEBHOOK_SECRET`
- `BOT_PUBLIC_URL`
- `PAYSTACK_SECRET_KEY`
- `VTPASS_API_KEY`, `VTPASS_PUBLIC_KEY`, `VTPASS_SECRET_KEY`
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`

`DEFAULT_PAYMENT_EMAIL` should be a real inbox if Paystack receipts should reach you. If it is empty, the bot creates a deterministic technical email from the Telegram user ID; no customer email is collected yet.

## Safety and payment rules

- The server verifies Paystack's `x-paystack-signature` with HMAC SHA-512.
- A payment is accepted only when its reference, NGN currency and kobo amount exactly match the stored order.
- VTPass receives a stable `request_id`, so webhook retries do not intentionally create a second order.
- Redis locks prevent the Paystack webhook and a user's manual check from vending at the same time.
- A paid-but-undelivered order is marked for support instead of telling the customer to pay again.
- Production refuses to use in-memory state; Redis is mandatory for serverless reliability.

## Local checks

```bash
npm test
```

The tests cover the money and phone-number input boundaries without calling Telegram, Paystack or VTPass.

Before going live, use the provider test environments and a small real-money pilot, then switch both Paystack and VTPass to live credentials only after successful webhook and delivery checks.
