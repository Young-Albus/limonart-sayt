/**
 * LimonArt buyurtmalari (v2): saytdagi formadan kelgan buyurtmani
 * 1) Google jadvalga yozadi, 2) Telegram botingiz orqali sizga yuboradi.
 *
 * Sozlash: Project Settings > Script properties:
 *   BOT_TOKEN = @BotFather bergan token (shu yerda turadi, hech kimga yubormang)
 *   CHAT_ID   = shart emas: botga /start yozsangiz, birinchi buyurtmada o'zi topiladi
 *
 * Holatni tekshirish: web app havolasini brauzerda oching (token ko'rsatilmaydi).
 */
function doPost(e) {
  var p = PropertiesService.getScriptProperties();
  var data = {};
  try { data = JSON.parse(e.postData.contents); } catch (err) { data = { text: String(e.postData && e.postData.contents) }; }
  var text = String(data.text || '').slice(0, 3500);
  p.setProperty('LAST_ORDER', new Date().toISOString());
  try {
    var sheet = getSheet_();
    if (sheet.getLastRow() === 0) sheet.appendRow(['Vaqt', 'Ism', 'Telefon', 'Buyurtma']);
    sheet.appendRow([new Date(), String(data.name || ''), String(data.phone || ''), text]);
    p.setProperty('SHEET_ERR', '');
  } catch (err) { p.setProperty('SHEET_ERR', String(err).slice(0, 300)); }
  try { sendTelegram_('Yangi buyurtma (limonart.uz)\n\n' + text); }
  catch (err) { p.setProperty('TG_ERR', String(err).slice(0, 300)); }
  return ContentService.createTextOutput('ok');
}

function doGet() {
  var p = PropertiesService.getScriptProperties();
  var out = {
    versiya: 2,
    bot_token_bor: !!p.getProperty('BOT_TOKEN'),
    chat_id_bor: !!p.getProperty('CHAT_ID'),
    jadval_ulangan: !!(SpreadsheetApp.getActiveSpreadsheet() || p.getProperty('SHEET_ID')),
    oxirgi_buyurtma: p.getProperty('LAST_ORDER') || '',
    jadval_xatosi: p.getProperty('SHEET_ERR') || '',
    telegram_xatosi: p.getProperty('TG_ERR') || ''
  };
  return ContentService.createTextOutput(JSON.stringify(out, null, 2)).setMimeType(ContentService.MimeType.JSON);
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    var p = PropertiesService.getScriptProperties(), id = p.getProperty('SHEET_ID');
    if (id) ss = SpreadsheetApp.openById(id);
    else { ss = SpreadsheetApp.create('LimonArt buyurtmalar'); p.setProperty('SHEET_ID', ss.getId()); }
  }
  return ss.getSheets()[0];
}

function sendTelegram_(text) {
  var p = PropertiesService.getScriptProperties();
  var token = (p.getProperty('BOT_TOKEN') || '').trim();
  if (!token) throw new Error('BOT_TOKEN yo\'q (Script properties)');
  var chat = p.getProperty('CHAT_ID') || findChatId();
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ chat_id: chat, text: text })
  });
  var j = JSON.parse(res.getContentText());
  if (!j.ok) throw new Error('Telegram: ' + j.description);
  p.setProperty('TG_ERR', '');
}

/** Botga Telegramda /start yozing. CHAT_ID o'zi topiladi; qo'lda ham ishga tushirsa bo'ladi. */
function findChatId() {
  var p = PropertiesService.getScriptProperties();
  var token = (p.getProperty('BOT_TOKEN') || '').trim();
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getUpdates', { muteHttpExceptions: true });
  var j = JSON.parse(res.getContentText());
  if (!j.ok) throw new Error('Telegram: ' + j.description + ' (token noto\'g\'ri bo\'lishi mumkin)');
  var upd = (j.result || []).filter(function (u) { return u.message && u.message.chat; });
  if (!upd.length) throw new Error('Avval botingizga Telegramda /start yozing.');
  var id = String(upd[upd.length - 1].message.chat.id);
  p.setProperty('CHAT_ID', id);
  Logger.log('CHAT_ID saqlandi: ' + id);
  return id;
}
