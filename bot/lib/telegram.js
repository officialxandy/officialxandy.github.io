/**
 * Thin Telegram Bot API client. No SDK = no dependency drift, and the whole
 * file is easy to read. Every call returns parsed JSON or throws ApiError.
 */

class ApiError extends Error {
  constructor(method, status, body) {
    super(`telegram ${method} failed (${status}): ${JSON.stringify(body).slice(0, 500)}`);
    this.name = "ApiError";
    this.method = method;
    this.status = status;
    this.body = body;
  }
}

function createTelegram(token, fetchImpl = fetch) {
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is missing");
  const api = (method) => `https://api.telegram.org/bot${token}/${method}`;

  async function call(method, payload = {}) {
    const res = await fetchImpl(api(method), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.ok === false) throw new ApiError(method, res.status, body);
    return body.result;
  }

  const tg = {
    call,
    tokenForLogs: `${token.slice(0, 8)}…`,

    sendMessage(chat_id, text, extra = {}) {
      return call("sendMessage", {
        chat_id,
        text,
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
        ...extra,
      });
    },

    /** Long messages get split on paragraph boundaries — Telegram caps at 4096. */
    async sendLong(chat_id, text, extra = {}) {
      const chunks = [];
      let rest = text;
      while (rest.length > 3800) {
        let cut = rest.lastIndexOf("\n\n", 3800);
        if (cut < 2000) cut = rest.lastIndexOf("\n", 3800);
        if (cut < 2000) cut = 3800;
        chunks.push(rest.slice(0, cut));
        rest = rest.slice(cut).replace(/^\n+/, "");
      }
      chunks.push(rest);
      for (const chunk of chunks) await tg.sendMessage(chat_id, chunk, extra);
    },

    editMessageText(chat_id, message_id, text, extra = {}) {
      return call("editMessageText", {
        chat_id,
        message_id,
        text,
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
        ...extra,
      });
    },

    answerCallbackQuery(id, text = "", show_alert = false) {
      return call("answerCallbackQuery", { callback_query_id: id, text, show_alert }).catch(
        () => null
      );
    },

    /** Invoice for Telegram Stars: currency must be XTR and provider empty. */
    sendInvoiceStars(chat_id, { title, description, payload, prices }) {
      return call("sendInvoice", {
        chat_id,
        title,
        description,
        payload,
        provider_token: "",
        currency: "XTR",
        prices: prices.map((p) => ({ label: p.label, amount: p.amount })),
      });
    },

    /** Pre-checkout must always be answered, or the payment hangs forever. */
    answerPreCheckout(id, ok, error_message) {
      return call("answerPreCheckoutQuery", {
        pre_checkout_query_id: id,
        ok,
        ...(ok ? {} : { error_message: error_message || "Payment could not be verified." }),
      });
    },

    setWebhook(url, secret_token) {
      return call("setWebhook", {
        url,
        ...(secret_token ? { secret_token } : {}),
        allowed_updates: [
          "message",
          "callback_query",
          "pre_checkout_query",
          "successful_payment",
        ],
        max_connections: 40,
      });
    },

    deleteWebhook(drop_pending_updates = false) {
      return call("deleteWebhook", { drop_pending_updates });
    },

    getWebhookInfo() {
      return call("getWebhookInfo");
    },

    getMe() {
      return call("getMe");
    },

    /** In-memory-free file upload: Telegram accepts a URL as a "file". */
    sendDocument(chat_id, document, caption) {
      return call("sendDocument", { chat_id, document, caption, parse_mode: "HTML" });
    },
  };

  return tg;
}

module.exports = { createTelegram, ApiError };
