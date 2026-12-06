# 💰 Xandy Store Bot

> **Not a developer? Read [RUN-ON-PHONE.md](RUN-ON-PHONE.md) instead.**
> One command in Termux, two questions, no Vercel, no webhooks.

A Telegram **digital-product store** that actually collects money and delivers the goods.
Lives in `bot/` next to the portfolio site, deploys to Vercel as serverless functions.

| You get | How |
| --- | --- |
| 🛍 Catalogue in chat | `/shop` → product → pay. Add products in one file. |
| ⭐ Telegram Stars | Zero setup. Buyers tap *Pay*, Stars land in your Telegram balance. |
| 💳 Card & bank transfer | Paystack checkout link, auto-delivery on `charge.success`. |
| 🏦 Manual bank transfer | Buyer sees your account + an order code, you tap **✅ Mark paid**, they get the product. |
| 🔓 Instant delivery | Access link / file / booking link sent the second payment clears. |
| 🎁 Referral engine | Every user gets a link. They earn `REFERRAL_PERCENT`% of a friend's first purchase. |
| 📊 Admin dashboard | Revenue, paid orders, users, top sellers, pending confirmations — `/admin`. |
| 📢 Broadcast | Message every user from `/admin` or the CLI. |
| 🧪 Simulator | Click through the whole shop locally, no Telegram account needed. |
| 🩺 Self-check | `GET /api/telegram` reports webhook state; `/connect` registers it from the browser. |

Zero runtime dependencies. Plain Node 20+, two small libraries, one JSON-file or Supabase KV store.

---

## 1. See it before you build anything

```bash
cd bot
node scripts/dev-server.js        # no install step — there are no deps
```

* **Storefront** → http://localhost:3000
* **Chat simulator** → http://localhost:3000/simulator

In the simulator: `/start`, `/shop`, click a product, pick **Bank transfer**, then open the
admin panel by setting *Buyer id* to `999` and sending `/admin` → **Recent orders** → **✅ Mark paid**.
The buyer chat gets the download link. That's the entire money loop, offline.

Run the test suite any time:

```bash
cd bot && npm test     # 19 tests: money, store, checkout, delivery, referrals, polling, admin gates
```

---

## 2. Fastest path: a phone (Termux, long polling)

```bash
cd bot && bash run.sh      # asks for your token + Telegram ID, then runs the shop
```

No public URL, no deployment, no env-var dashboards — `scripts/poll.js` long-polls Telegram instead
of receiving a webhook. Friendly walkthrough: **[RUN-ON-PHONE.md](RUN-ON-PHONE.md)**.

## 2b. Create the bot (2 minutes)

1. Open [@BotFather](https://t.me/BotFather) → `/newbot` → name + username (must end in `bot`).
2. Copy the **token** it gives you.
3. Optional but recommended — a second bot for testing: `/newbot` again.
4. Optional: `/setcommands` → paste:

   ```
   start - Open the store
   shop - Browse products
   orders - My purchases
   refer - Invite friends, earn commission
   help - Talk to a human
   admin - Owner dashboard
   ```

5. Get your numeric Telegram ID from [@userinfobot](https://t.me/userinfobot) → that's `ADMIN_IDS`.

---

## 3. Deploy to Vercel (optional — only needed for Paystack/webhooks)

The bot is its own Vercel project (root directory `bot/`) so it doesn't touch the static site.

**Dashboard route (easiest):**

1. Vercel → **Add New → Project** → import `officialxandy/officialxandy.github.io`.
2. Set **Root Directory** to `bot`. Framework preset: **Other**. No build command. No install command.
3. Add the environment variables from `.env.example` (§4).
4. Deploy. Copy the production URL, e.g. `https://xandy-store.vercel.app`.

**CLI route:**

```bash
cd bot
npx vercel --prod        # first run links/creates the project
```

Then point Telegram at it — two ways, pick one.

**3a. From a terminal** (nothing secret leaves your machine):

```bash
cd bot
cp .env.example .env     # fill in TELEGRAM_BOT_TOKEN, BOT_PUBLIC_URL, TELEGRAM_WEBHOOK_SECRET
node scripts/setup-webhook.js
node scripts/setup-webhook.js --info     # confirm Telegram is calling your URL
```

**3b. From the browser** (no scripts, token never leaves Vercel):

1. Open `https://<your-domain>/connect`
2. Paste your **Telegram numeric ID** (from [@userinfobot](https://t.me/userinfobot)) — it must be in `ADMIN_IDS`
3. Tap **Connect the bot**

Health check any time: `https://<your-domain>/api/telegram` returns the bot state and live
webhook info — token configured, secret configured, pending updates, last error. No secrets in it.

Message your bot `/start`. Done — it's live, worldwide, 24/7, on Vercel's free tier.

---

## 4. Environment variables

Everything is optional except the first two — the bot degrades gracefully (methods you
haven't configured simply don't appear).

```bash
TELEGRAM_BOT_TOKEN=123456:ABC…        # from BotFather (required)
BOT_PUBLIC_URL=https://xandy-store.vercel.app
TELEGRAM_WEBHOOK_SECRET=$(openssl rand -hex 24)
BOT_USERNAME=xandy_store_bot
ADMIN_IDS=123456789                    # comma-separated

STORE_NAME=XANDY STORE
CURRENCY=NGN
SUPPORT_HANDLE=@official_xandy
PUBLIC_BASE_URL=https://xandy-store.vercel.app

# --- payments: enable what you have ---
ENABLE_STARS=true
ENABLE_PAYSTACK=false
PAYSTACK_SECRET_KEY=sk_live_…
ENABLE_TRANSFER=false
BANK_NAME=Moniepoint MFB
BANK_ACCOUNT_NAME=Francis Chinonso Ikedinobi
BANK_ACCOUNT_NUMBER=0123456789

# --- money knobs ---
REFERRAL_PERCENT=20
STARS_PER_100_UNITS=1.3      # ₦100 ≈ 1.3 Stars → ₦2,000 = 26 Stars
PAYSTACK_FEE_PERCENT=1.5     # added on top so you keep the full price
```

> **Stars vs naira:** Telegram sets no official NGN↔Star rate. `STARS_PER_100_UNITS` is *your*
> pricing decision; tune it until buyers say yes. Stars are worth ~$0.013 each when you cash out
> to TON, so a 26-Star sale nets you roughly the naira equivalent you'd get from a transfer fee.

### Where data lives

You need somewhere to keep users and orders. Pick one:

| Backend | Setup | Use for |
| --- | --- | --- |
| **Supabase** | Create a free project → SQL Editor → paste [`data/supabase-setup.sql`](data/supabase-setup.sql) → set `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` | **production** |
| JSON file | `BOT_STORE_FILE=/tmp/store.json` | local dev only (Vercel's disk is ephemeral) |
| Memory | nothing | tests |

No Supabase yet? The bot still runs, but orders vanish on redeploy — fine for a test bot,
bad for real money. Set Supabase up before you take a live payment.

---

## 5. Paystack setup (Nigerian buyers, cards + transfers)

1. [paystack.com](https://paystack.com) → create a business account → complete KYC.
2. **Settings → API Keys & Webhooks** → copy the **Secret key** → `PAYSTACK_SECRET_KEY`.
3. Same page, **Webhook URL**:

   ```
   https://<your-vercel-domain>/api/paystack-webhook
   ```

4. Set `ENABLE_PAYSTACK=true`. Test mode keys (`sk_test_…`) work end-to-end with Paystack's
   test cards — do that before going live.

Flow: buyer taps **Pay** → hosted checkout → Paystack fires `charge.success` → signature
verified → amount re-checked against the order → product delivered → referrer credited.
No webhook? The buyer can also tap **✅ I've paid — check now** and the bot verifies the
transaction directly. Belt and braces.

---

## 6. Add or edit products

Everything is in [`lib/config.js`](lib/config.js) — one object per product:

```js
{
  id: "notion-os",              // stable, used in orders — don't reuse
  title: "Notion OS for Students",
  price: 250000,                // integer, minor units → ₦2,500
  emoji: "📚",
  badge: "NEW",                 // optional chip
  blurb: "One line shown in /shop",
  long: "The pitch shown on the product screen.",
  delivery: {
    type: "link",               // or "file"
    url: "https://…",           // file: { file: "public/downloads/x.zip" }
    note: "Extra instructions after delivery.",
  },
  // starsPerPrice: 30,         // optional manual Stars override
}
```

Deactivate instead of deleting (`active: false`) so old paid orders still resolve.

**Selling files?** Put them in `bot/public/downloads/` and set
`delivery: { type: "file", file: "downloads/x.zip" }` with `PUBLIC_BASE_URL` pointing at your
domain. Telegram fetches the URL directly — no upload step. (Anyone with the URL can grab the
file, so use unguessable filenames or a signed URL for anything expensive.)

---

## 7. Running the money side like a business

* **Referrals are your cheapest ad.** Every buyer's `/refer` screen has a share button. 20% of a
  first sale is nothing compared to a paid ad; raise it for a launch week.
* **Bank transfer is the trust builder.** It's the flow most Nigerian buyers are comfortable with.
  Confirm fast (you get a Telegram ping per order) — speed *is* the product.
* **Price in whole naira.** Keep `price` ending in `00`; Paystack's fee is grossed up automatically.
* **Watch `/admin`.** Revenue, paid orders, users, top sellers, pending confirmations — all live.
* **Broadcast with restraint.** One message per drop. `node scripts/broadcast.js "…"` or
  `/admin → Broadcast`.

### What this bot will not do

* It won't magically sell. Distribution (your audience, TikTok, YouTube, referrals) is the work.
* It won't legally handle VAT/invoicing for you — for serious volume, talk to an accountant.
* It won't stop chargebacks. Paystack disputes are your responsibility.
* It won't hold a Telegram Stars balance you can spend anywhere; cash out via BotFather → Payments.

---

## 8. Architecture

```
bot/
├── api/                     Vercel serverless functions
│   ├── telegram.js          webhook: all bot logic entry point
│   ├── paystack-webhook.js  charge.success → verify → deliver (idempotent)
│   ├── payment-return.js    branded "thanks" page after checkout
│   └── store-config.js      public JSON for the storefront (no secrets)
├── lib/
│   ├── bot.js               routing, shop UI, checkout, delivery, referrals, admin
│   ├── telegram.js          Bot API client (no SDK)
│   ├── paystack.js          initialize / verify / HMAC signature check
│   ├── store.js             Supabase | JSON file | memory behind one interface
│   ├── money.js             formatting, Stars conversion, fee gross-up
│   └── config.js            ⬅ products + all the knobs
├── public/
│   ├── storefront.html      shareable shop page (reads /api/store-config)
│   └── simulator.html       local chat playground
├── run.sh                   one-command setup for Termux/Linux (polling mode)
├── RUN-ON-PHONE.md          plain-English phone guide
├── scripts/
│   ├── poll.js              long-polling runner — runs the shop with no webhook at all
│   ├── dev-server.js        local server + simulator + fake Telegram
│   ├── setup-webhook.js     set/inspect/delete the Telegram webhook
│   └── broadcast.js         message every user
├── data/supabase-setup.sql  one-time KV table + RLS lockdown
└── test/                    npm test — 19 end-to-end flows
```

**Security posture**

* Webhook secret checked on every Telegram update (`X-Telegram-Bot-Api-Secret-Token`).
* Paystack signature verified with a timing-safe compare; amount re-checked before delivery.
* Admin actions gated on `ADMIN_IDS`, checked server-side on every callback.
* Order claiming is idempotent — a webhook and a manual check can't deliver twice.
* No secrets in the frontend; `store-config` exposes the catalogue only.
* Products are delivered only after payment state is `paid`. No "try before pay" path exists.

---

## 9. Going live checklist

- [ ] `npm test` green
- [ ] Simulator: bought something, confirmed it as admin, saw the link arrive
- [ ] Supabase table created, env vars set
- [ ] Paystack **test** key → paid with a test card → auto-delivery worked
- [ ] Webhook secret set, `--info` shows your URL and `pending_update_count: 0`
- [ ] `ADMIN_IDS` correct — `/admin` refuses other users
- [ ] One product edited in `lib/config.js`, redeployed, visible in `/shop`
- [ ] Storefront page loads (open the Vercel URL, not just the API)
- [ ] Live keys swapped in, first real sale confirmed, then a refund tested

---

*Built for OFFICIAL XANDY — Francis Chinonso Ikedinobi. Keep your tokens in Vercel env vars, never in Git.*
