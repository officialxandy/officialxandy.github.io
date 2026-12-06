/**
 * Config + product catalogue.
 *
 * Everything a normal shop owner needs to change lives in THIS file:
 *   - store name / currency / support handle
 *   - products (price, description, delivery payload)
 *   - referral commission
 *
 * Delivery payloads support two kinds:
 *   { type: "link",   url: "https://…", note: "access instructions" }
 *   { type: "file",   file: "assets/xandy-starter-pack.pdf" }   // path inside /bot
 *
 * Prices are integers in the smallest sensible unit of CURRENCY
 * (NGN: naira, USD: cents) to avoid floating-point money bugs.
 */

const env = (key, fallback = "") => String(process.env[key] ?? fallback).trim();
const num = (key, fallback) => {
  const v = Number(env(key, ""));
  return Number.isFinite(v) && v > 0 ? v : fallback;
};
const bool = (key, fallback = false) => {
  const v = env(key, "").toLowerCase();
  if (!v) return fallback;
  return ["1", "true", "yes", "on"].includes(v);
};

const config = {
  storeName: env("STORE_NAME", "XANDY STORE"),
  botUsername: env("BOT_USERNAME", ""), // set by /admin setusername or env
  currency: env("CURRENCY", "NGN").toUpperCase(),
  supportHandle: env("SUPPORT_HANDLE", ""), // e.g. @official_xandy

  adminIds: env("ADMIN_IDS", "")
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(String),

  tokens: {
    telegram: env("TELEGRAM_BOT_TOKEN"),
    telegramTest: env("TELEGRAM_TEST_BOT_TOKEN"),
    paystack: env("PAYSTACK_SECRET_KEY"),
    supabaseUrl: env("SUPABASE_URL"),
    supabaseKey: env("SUPABASE_SERVICE_KEY"),
    cron: env("CRON_SECRET"),
    webhookSecret: env("TELEGRAM_WEBHOOK_SECRET"),
  },

  settings: {
    minStars: 1,
    // Telegram Stars rate: stars per 100 major currency units (₦2,000 @1.3 → 26 Stars)
    starsPer100: num("STARS_PER_100_UNITS", 1.3),
    // Referral commission, in percent of the sale price.
    referralPercent: num("REFERRAL_PERCENT", 20),
    // Pending order lifetime.
    orderTtlMinutes: num("ORDER_TTL_MINUTES", 90),
    // Paystack convenience fee (percent) added to the link so you receive full price.
    paystackFeePercent: num("PAYSTACK_FEE_PERCENT", 1.5),
    // What a buyer can do before an admin exists.
    autoApproveStars: true, // Telegram Stars are pre-paid → nothing to verify
  },

  flags: {
    payments: {
      stars: bool("ENABLE_STARS", true),
      paystack: bool("ENABLE_PAYSTACK", true),
      transfer: bool("ENABLE_TRANSFER", true),
      crypto: bool("ENABLE_CRYPTO", false),
    },
  },
};

/* ------------------------------------------------------------------ */
/*  CATALOGUE                                                          */
/*  Add a product = add an object. Products with `active: false` stay  */
/*  hidden from the shop but keep resolving for already-paid orders.   */
/* ------------------------------------------------------------------ */
const products = [
  {
    id: "starter-pack",
    title: "Creator Starter Pack",
    price: 200000,
    emoji: "🎒",
    active: true,
    badge: "BEST SELLER",
    blurb: "Templates, checklists and the exact launch sequence I use to ship a project in a weekend.",
    long:
      "Everything you need to go from idea to live link: proposal template, 30-day content calendar, " +
      "launch checklist and a one-page brand kit guide.",
    delivery: {
      type: "link",
      url: "https://officialxandy.github.io/downloads/creator-starter-pack.zip",
      note: "Download the pack, then reply here if any link is broken.",
    },
    // starsPerPrice: 26, // optional manual override; omit to auto-convert from price
  },
  {
    id: "prompt-vault",
    title: "AI Prompt Vault",
    price: 350000,
    emoji: "🧠",
    active: true,
    badge: "NEW",
    blurb: "120 prompt patterns for building, writing, studying and selling — organised by job to be done.",
    long:
      "A living Notion-style vault: 120 prompts across coding, content, school and business. " +
      "Each pattern explains when to use it and how to adapt it.",
    delivery: {
      type: "link",
      url: "https://officialxandy.github.io/downloads/ai-prompt-vault.pdf",
      note: "Save the PDF — the vault is updated quarterly, you get every update.",
    },
  },
  {
    id: "consult",
    title: "1-on-1 Strategy Call",
    price: 1500000,
    emoji: "📞",
    active: true,
    badge: "",
    blurb: "45 minutes on your product, brand or bot — recorded, with an action plan after.",
    long:
      "We talk about what you're building. You leave with a written plan: what to cut, what to ship first, " +
      "and how to make money from it.",
    delivery: {
      type: "link",
      url: "https://cal.com/officialxandy/strategy",
      note: "Grab a slot, then send me your topic before the call.",
    },
  },
];

const getProduct = (id) => products.find((p) => p.id === id && p.active !== false);
const allProducts = () => products.filter((p) => p.active !== false);

module.exports = { config, products, getProduct, allProducts };
