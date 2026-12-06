/**
 * Paystack: hosted checkout + webhook signature verification.
 * Docs: https://paystack.com/docs/api/transaction/
 */

const crypto = require("node:crypto");

function createPaystack(secretKey, { fetchImpl = fetch } = {}) {
  if (!secretKey) throw new Error("PAYSTACK_SECRET_KEY is missing");
  const base = "https://api.paystack.co";

  async function call(path, payload) {
    const res = await fetchImpl(`${base}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.status === false) {
      throw new Error(`paystack ${path} failed (${res.status}): ${body.message || ""}`);
    }
    return body.data;
  }

  return {
    /**
     * Initialize a transaction. Returns { authorization_url, reference, access_code }.
     * `email` is required by Paystack even when you don't want it.
     */
    initialize({ email, amountMinor, currency = "NGN", reference, callbackUrl, metadata }) {
      return call("/transaction/initialize", {
        email: email || "buyer@example.com",
        amount: amountMinor,
        currency,
        reference,
        callback_url: callbackUrl,
        metadata,
      });
    },

    async verify(reference) {
      const res = await fetchImpl(`${base}/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${secretKey}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body.status === false) return null;
      const d = body.data || {};
      return {
        reference: d.reference,
        status: d.status, // "success" | "failed" | "abandoned" | …
        amountMinor: d.amount,
        currency: d.currency,
        metadata: d.metadata,
        paidAt: d.paid_at,
      };
    },

    verifySignature(rawBody, signature) {
      if (!signature || !rawBody) return false;
      const hash = crypto
        .createHmac("sha512", secretKey)
        .update(typeof rawBody === "string" ? rawBody : JSON.stringify(rawBody))
        .digest("hex");
      const a = Buffer.from(hash, "utf8");
      const b = Buffer.from(String(signature), "utf8");
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    },
  };
}

module.exports = { createPaystack };
