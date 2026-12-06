# 📱 Run the shop bot on your phone (Termux)

No Vercel. No webhooks. No dashboards. No code. **One command, two questions.**

You need: an Android phone with internet, and about 10 minutes.

---

## Before you start (5 minutes, in Telegram)

**A. Make the bot**
1. Open Telegram → search **@BotFather** → tap **Start**
2. Send `/newbot`
3. Name it: *Xandy Store*
4. Username: must end in **bot** — e.g. `xandystore_bot`
5. BotFather replies with a **token** that looks like `8123456789:AAH...`

👉 Tap and hold the token → **Copy**. You'll paste it in a minute.

**B. Find your ID**
1. Search **@userinfobot** → tap **Start**
2. It replies with **Id: 542311907** (your number is different)

👉 Copy that number. This is what makes *you* the boss of the bot.

---

## Step 1 — Install Termux

Get it from **F-Droid** (best) or the Play Store:

- F-Droid: https://f-droid.org/packages/com.termux/
- Play Store: search "Termux"

Open Termux. You'll see a black screen with a `$` prompt. **That's normal — it's a terminal, it takes typed commands.**

---

## Step 2 — Paste one line

Copy this whole line, then in Termux **long-press the screen → Paste → Enter**:

```bash
cd ~ && rm -rf officialxandy.github.io && git clone -b arena/f42707eb-officialxandy-github-io https://github.com/officialxandy/officialxandy.github.io.git && cd officialxandy.github.io/bot && bash run.sh
```

> If Termux asks anything, just press **Enter** to accept the default.

First time takes ~1–2 minutes. The command is safe to paste again later — it updates the shop
automatically instead of re-downloading.

Then it asks you two things:

```
Step 1 · Your bot token
Paste the token:          ← paste from BotFather (nothing shows, that's normal) → Enter
Step 2 · Your Telegram ID
Paste your ID:            ← paste your number from @userinfobot → Enter
Step 3 · Bot username:    ← type your bot's username → Enter
```

Then:

```
🤖 Connected as @xandystore_bot
   Polling started. Press Ctrl+C to stop.
```

**Your shop is live.** Open Telegram, find your bot, tap **Start**. You'll see the shop.

---

## Step 3 — Buy something as a test (do this once)

In your bot: `/shop` → tap a product → **Telegram Stars** → pay the smallest amount.

Stars come out of your own Telegram balance (buy them with a card in Telegram settings if needed).
When the payment clears, **you get the product in the chat** — that's your store working, end to end.

> Cost of this test: whatever the cheapest product costs in Stars. Refund it later by setting the price
> to a low number, or just consider it a ₦20 sanity check on a business.

---

## Keeping it online

The bot runs **while Termux is open**. That's the trade-off for having zero servers to pay for.

| Situation | What happens | Fix |
| --- | --- | --- |
| You close Termux | Bot goes offline (messages wait) | Open Termux, `bash run.sh` |
| Screen locks | Stays online ✅ (wake-lock is automatic) | — |
| Phone restarts | Bot offline | Open Termux → `cd ~/officialxandy.github.io/bot && bash run.sh` |
| Wi-Fi drops | Bot retries by itself | Nothing needed |

**Want it running 24/7 without keeping Termux open?** Two options, both cost less than a data bundle:

1. **Spare Android phone** — plug it in, run Termux there, leave it in a drawer. Free.
2. **Cheap VPS** (~$4/mo, e.g. Hetzner/Contabo) — same one-line command works, with `screen` or
   `systemd` to keep it alive. I can write that config when you're ready.

---

## Common problems

**"That doesn't look like a bot token"**
You pasted the bot's *name* instead of the token. Go back to BotFather → `/mybots` → your bot →
**API Token**.

**"Can't reach Telegram"**
Your network blocks Telegram (some Nigerian ISPs throttle it). Switch to mobile data, or use a VPN,
then run `bash run.sh` again.

**"Conflict (409): this bot is already being polled somewhere else"**
Two copies are running. In Termux: hold volume-down + **C**, or just close Termux completely and
reopen. (Also: if you ever deployed the Vercel version, it must be deleted first.)

**Nothing happens when I message the bot**
Check the Termux window — it should print a line for every message you send. If it's silent, the bot
isn't running: `cd ~/officialxandy.github.io/bot && bash run.sh`.

**I want to start over**
```bash
cd ~/officialxandy.github.io/bot && rm .env && bash run.sh
```

**"fatal: destination path 'officialxandy.github.io' already exists"**
You ran the command before. Don't clone again — just run the shop:
```bash
cd ~/officialxandy.github.io/bot && bash run.sh
```
(or paste the full line from Step 2 again — it wipes the old folder and re-clones cleanly)

**I need to update the shop after a change**
```bash
cd ~/officialxandy.github.io/bot && bash run.sh
```
It pulls the newest files before starting.

---

## Changing the shop

Everything you sell lives in **`lib/config.js`** — it looks like this:

```js
{
  id: "starter-pack",
  title: "Creator Starter Pack",
  price: 200000,        // ₦2,000  ← prices are in kobo (×100)
  emoji: "🎒",
  blurb: "One line shown in /shop",
  delivery: { type: "link", url: "https://…" },
}
```

Editing on a phone is fiddly. Easiest way: **tell me what to change** ("make the prompt vault ₦5,000,
add a ₦1,000 ebook") and I'll change it here — then on your phone:

```bash
cd ~/officialxandy.github.io/bot && bash run.sh
```

---

## Adding real money (when you're ready)

**Telegram Stars** already works and pays out via BotFather → **Payments** (payouts in TON, then to
your bank). No paperwork.

**Naira cards & bank transfer** need Paystack, which needs a registered business + KYC. When you have
that, it's 3 lines in `.env`:

```
ENABLE_PAYSTACK=true
PAYSTACK_SECRET_KEY=sk_live_…
PAYSTACK_EMAIL=your@email.com
```

…and Paystack needs a public webhook URL, which means the Vercel version (the one from earlier) —
`bot/README.md` §5 covers it. **You don't need any of that to start earning today.**

---

## Cheat sheet

| I want to… | Do this |
| --- | --- |
| Start the shop | `cd ~/officialxandy.github.io/bot && bash run.sh` |
| Stop it | `Ctrl + C` (or close Termux) |
| See sales | `/admin` in the bot |
| See orders | `/admin` → 🧾 Recent orders |
| Message all buyers | `/admin` → 📢 Broadcast |
| Test as a buyer | `/shop` (it's the same screen your buyers see) |
| Check it's healthy | `/api/telegram` isn't needed here — the Termux log shows everything |

---

*Stuck? Screenshot the Termux window and send it to me — the log says exactly what's wrong.*
