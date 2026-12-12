/**
 * LimonArt buyurtmalari: saytdagi formadan kelgan buyurtmani
 * 1) shu Google jadvalga yozadi, 2) Telegram botingiz orqali sizga yuboradi.
 *
 * Sozlash: Loyiha sozlamalari (Project Settings) > Script properties:
 *   BOT_TOKEN = @BotFather bergan token
 *   CHAT_ID   = findChatId() ishga tushirilgach chiqadigan raqam
 */
function doPost(e) {
  var data = {};
  try { data = JSON.parse(e.postData.contents); } catch (err) { data = { text: String(e.postData && e.postData.contents) }; }
  var text = String(data.text || '').slice(0, 3000);
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sheet.getLastRow() === 0) sheet.appendRow(['Vaqt', 'Ism', 'Telefon', 'Buyurtma']);
  sheet.appendRow([new Date(), String(data.name || ''), String(data.phone || ''), text]);
  var p = PropertiesService.getScriptProperties();
  var token = p.getProperty('BOT_TOKEN'), chat = p.getProperty('CHAT_ID');
  if (token && chat) {
    UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ chat_id: chat, text: text })
    });
  }
  return ContentService.createTextOutput('ok');
}

/** Botga Telegramda /start yozing, keyin shu funksiyani ishga tushiring: CHAT_ID o'zi saqlanadi. */
function findChatId() {
  var p = PropertiesService.getScriptProperties();
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + p.getProperty('BOT_TOKEN') + '/getUpdates');
  var upd = JSON.parse(res.getContentText()).result;
  if (!upd.length) throw new Error('Avval botga Telegramda /start yozing.');
  var id = String(upd[upd.length - 1].message.chat.id);
  p.setProperty('CHAT_ID', id);
  Logger.log('CHAT_ID saqlandi: ' + id);
}
