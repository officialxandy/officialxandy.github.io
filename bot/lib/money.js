/**
 * Money + Stars helpers, kept dependency-free and unit-tested.
 *
 * Rules of thumb baked in here:
 *  - Prices live as integers in the currency's smallest unit (kobo/cents).
 *  - Telegram Stars conversion is deliberately NOT a fixed "X naira = 1 star".
 *    It's a config value (STARS_PER_100_UNITS) so you can tune it to what
 *    buyers actually accept. Defaults: ₦100 ≈ 1.3 Stars → ₦2,000 ≈ 26 Stars.
 */

function formatMoney(amountMinor, currency = "NGN") {
  const zeroDecimal = ["JPY", "KRW", "XOF", "XAF", "XTR"].includes(currency);
  const n = zeroDecimal ? amountMinor : amountMinor / 100;
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: zeroDecimal ? 0 : 2,
    }).format(n);
  } catch {
    // Node without full ICU, or odd currency code.
    return `${currency} ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  }
}

/**
 * Convert a fiat price into Telegram Stars (integer, min 1).
 * rate = stars per 100 major units (e.g. 1.3 stars per ₦100).
 */
function starsForPrice(priceMinor, { starsPer100 = 1.3, zeroDecimal = false } = {}) {
  const major = zeroDecimal ? priceMinor : priceMinor / 100;
  return Math.max(1, Math.round((major / 100) * starsPer100));
}

/**
 * Paystack charges a percentage on top. We add it so the store receives the
 * full advertised price, then round to the nearest naira.
 */
function grossUp(priceMinor, feePercent = 0) {
  if (!feePercent) return priceMinor;
  const factor = 1 + feePercent / 100;
  return Math.round(priceMinor * factor);
}

/** Whole-naira rounding, to keep prices human. */
function roundToNaira(amountMinor) {
  return Math.round(amountMinor / 100) * 100;
}

/** Discounted price if the buyer has a valid referral (percent off). */
function applyDiscount(priceMinor, percent = 0) {
  if (!percent) return priceMinor;
  return Math.max(0, Math.round(priceMinor * (1 - percent / 100)));
}

module.exports = { formatMoney, starsForPrice, grossUp, roundToNaira, applyDiscount };
