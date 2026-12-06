#!/usr/bin/env bash
#
# Xandy Store Bot — one-command setup for Termux (or any Linux).
#
#   cd bot && bash run.sh
#
# Asks 2 questions (bot token + your Telegram id), then runs the shop.
# Everything else is optional and can be added later by editing .env.
set -u

cd "$(dirname "$0")" || exit 1

BOLD=$(tput bold 2>/dev/null || true)
DIM=$(tput dim 2>/dev/null || true)
GOLD=$(tput setaf 3 2>/dev/null || true)
GREEN=$(tput setaf 2 2>/dev/null || true)
RED=$(tput setaf 1 2>/dev/null || true)
OFF=$(tput sgr0 2>/dev/null || true)

say() { printf '%s\n' "$*"; }
title() { say ""; say "${GOLD}${BOLD}$*${OFF}"; }
ok() { say "${GREEN}✓${OFF} $*"; }
warn() { say "${GOLD}!${OFF} $*"; }
die() { say "${RED}✗ $*${OFF}"; exit 1; }

ask() {
  # ask "question" "default" → echoes the answer
  local q="$1" def="${2:-}" ans=""
  if [ -n "$def" ]; then
    printf '%s [%s]: ' "$q" "$def" >&2
  else
    printf '%s: ' "$q" >&2
  fi
  read -r ans || true
  printf '%s' "${ans:-$def}"
}

ask_secret() {
  # Same, but nothing is echoed — keeps the token out of your screen history.
  local q="$1" ans=""
  printf '%s: ' "$q" >&2
  read -rs ans || true
  printf '' >&2
  say "" >&2
  printf '%s' "$ans"
}

title "🛍  Xandy Store Bot — phone setup"

# ---------------------------------------------------------------- 1. Node
say "${DIM}Checking Node.js…${OFF}"
if ! command -v node >/dev/null 2>&1; then
  warn "Node.js not found — installing (about 1 minute)."
  if command -v pkg >/dev/null 2>&1; then
    pkg update -y >/dev/null 2>&1 || true
    pkg install -y nodejs >/dev/null 2>&1 || die "Could not install Node. Run: pkg install nodejs"
  else
    die "Install Node.js 18+ first (you're not in Termux)."
  fi
fi
NODE_V=$(node -v | sed 's/v//')
MAJOR=$(printf '%s' "$NODE_V" | cut -d. -f1)
[ "${MAJOR:-0}" -ge 18 ] || die "Node $NODE_V is too old. Run: pkg install nodejs"
ok "Node $NODE_V"

# ------------------------------------------------------ 2. Update (if repo)
if [ -d ../.git ] && command -v git >/dev/null 2>&1; then
  say "${DIM}Updating the shop files…${OFF}"
  if git -C .. pull --ff-only --quiet 2>/dev/null; then
    ok "Up to date"
  else
    warn "Couldn't auto-update (offline, or you changed files). Continuing with what's here."
  fi
fi

# ---------------------------------------------------------------- 3. Config
FIRST_RUN=0
if [ ! -f .env ]; then
  FIRST_RUN=1

  title "Step 1 · Your bot token"
  say "Open Telegram, message ${BOLD}@BotFather${OFF}, send /newbot, follow the prompts,"
  say "then copy the token it gives you (looks like ${DIM}8123456789:AAH...${OFF})."
  say "${DIM}(Nothing appears as you paste — that's normal.)${OFF}"
  say ""
  TOKEN=$(ask_secret "Paste the token")
  printf '%s' "$TOKEN" | grep -Eq '^[0-9]{6,}:[A-Za-z0-9_-]{30,}$' ||
    die "That doesn't look like a bot token. Copy the whole line from BotFather."

  title "Step 2 · Your Telegram ID"
  say "Message ${BOLD}@userinfobot${OFF} — it replies with your numeric ID (e.g. 542311907)."
  say "This makes YOU the admin: only you can confirm payments and see sales."
  say ""
  ADMIN=$(ask "Paste your ID")
  printf '%s' "$ADMIN" | grep -Eq '^[0-9]{5,}$' || die "That should be digits only."

  title "Step 3 · Bot username (optional)"
  BOTUSER=$(ask "Your bot's username without @ (leave blank if unsure)")
  BOTUSER=$(printf '%s' "$BOTUSER" | tr -d '@ ')

  title "Step 4 · Payment"
  say "Telegram ${BOLD}Stars${OFF} works immediately — no bank account, no API keys, no KYC."
  say "Buyers can pay in Stars the moment this starts. Card and bank transfer can be"
  say "switched on later by editing ${BOLD}.env${OFF}."
  ok "Stars: on"

  {
    echo "# Created by run.sh — keep private. Never share this file or commit it."
    echo "TELEGRAM_BOT_TOKEN=$TOKEN"
    echo "ADMIN_IDS=$ADMIN"
    echo "BOT_USERNAME=$BOTUSER"
    echo "STORE_NAME=XANDY STORE"
    echo "CURRENCY=NGN"
    echo "ENABLE_STARS=true"
    echo "ENABLE_PAYSTACK=false"
    echo "ENABLE_TRANSFER=false"
    echo "REFERRAL_PERCENT=20"
    echo "STARS_PER_100_UNITS=1.3"
    echo "BOT_STORE_FILE=$(pwd)/data/store.json"
  } > .env
  chmod 600 .env
  ok "Saved settings to .env (private)"
else
  ok "Existing .env found — skipping questions"
fi

mkdir -p data

# ---------------------------------------------------------------- 4. Run
title "Starting your shop"
say "${DIM}Leave Termux open while the shop runs. Press Ctrl+C to stop.${OFF}"

# Keep the phone awake so the bot survives the screen locking (Termux only).
if command -v termux-wake-lock >/dev/null 2>&1; then
  termux-wake-lock 2>/dev/null && ok "Wake lock on — bot stays online when the screen sleeps"
fi

node scripts/poll.js
STATUS=$?

say ""
if [ "$STATUS" -ne 0 ]; then
  warn "The bot stopped with an error above."
else
  warn "The bot has stopped."
fi
say "  Restart:      ${BOLD}bash run.sh${OFF}"
say "  Add payments: edit ${BOLD}.env${OFF}, then ${BOLD}bash run.sh${OFF}"
