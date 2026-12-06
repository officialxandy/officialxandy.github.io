/**
 * A fake Telegram Bot API that records every call.
 * The bot code is plain JS, so this is enough to test real flows end-to-end.
 */
function createFakeTelegram() {
  const calls = [];
  let invoices = 0;
  const ok = (result) => Promise.resolve(result);

  const tg = {
    calls,
    sent(chatId) {
      return calls.filter((c) => c.method === "sendMessage" && String(c.payload.chat_id) === String(chatId));
    },
    lastText(chatId) {
      const list = tg.sent(chatId);
      return list.length ? list[list.length - 1].payload.text : "";
    },
    allText() {
      return calls.filter((c) => c.method === "sendMessage").map((c) => c.payload.text).join("\n");
    },
    call(method, payload = {}) {
      calls.push({ method, payload });
      return ok(true);
    },
    sendMessage(chat_id, text, extra = {}) {
      calls.push({ method: "sendMessage", payload: { chat_id, text, ...extra } });
      return ok({ message_id: calls.length, chat: { id: chat_id } });
    },
    sendLong(chat_id, text, extra = {}) {
      return tg.sendMessage(chat_id, text, extra);
    },
    editMessageText(chat_id, message_id, text, extra = {}) {
      calls.push({ method: "editMessageText", payload: { chat_id, message_id, text, ...extra } });
      return ok(true);
    },
    answerCallbackQuery(id, text = "", show_alert = false) {
      calls.push({ method: "answerCallbackQuery", payload: { id, text, show_alert } });
      return ok(true);
    },
    sendInvoiceStars(chat_id, invoice) {
      invoices += 1;
      calls.push({ method: "sendInvoiceStars", payload: { chat_id, invoice } });
      return ok({ message_id: invoices });
    },
    answerPreCheckout(id, okFlag, error_message) {
      calls.push({ method: "answerPreCheckout", payload: { id, ok: okFlag, error_message } });
      return ok(true);
    },
    getWebhookInfo() {
      return ok({ url: "https://example.test/api/telegram", pending_update_count: 0 });
    },
    getMe() {
      return ok({ id: 1, username: "xandy_store_bot" });
    },
    sendDocument(chat_id, document, caption) {
      calls.push({ method: "sendDocument", payload: { chat_id, document, caption } });
      return ok(true);
    },
    setWebhook() {
      return ok(true);
    },
    deleteWebhook() {
      return ok(true);
    },
  };
  return tg;
}
module.exports = { createFakeTelegram };
