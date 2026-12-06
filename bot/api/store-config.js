/**
 * GET /api/store-config — the browser-safe slice of config for storefront.html.
 * Never returns tokens, bank details, or admin IDs.
 */
const { config, allProducts } = require("../lib/config");
const { formatMoney, starsForPrice } = require("../lib/money");

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=300");
  res.status(200).json({
    storeName: config.storeName,
    botUsername: config.botUsername,
    supportHandle: config.supportHandle,
    currency: config.currency,
    payments: config.flags.payments,
    referralPercent: config.settings.referralPercent,
    products: allProducts().map((p) => ({
      id: p.id,
      title: p.title,
      emoji: p.emoji,
      badge: p.badge,
      blurb: p.blurb,
      long: p.long,
      priceLabel: formatMoney(p.price, config.currency),
      stars: p.starsPerPrice || starsForPrice(p.price, { starsPer100: config.settings.starsPer100 }),
    })),
  });
};
