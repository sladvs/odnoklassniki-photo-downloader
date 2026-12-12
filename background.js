// Toolbar click starts/stops the content script; downloads go through the browser's download manager (no CORS on okcdn.ru).
const api = globalThis.browser ?? chrome;

api.action.onClicked.addListener((tab) => {
  api.tabs.sendMessage(tab.id, { cmd: 'toggle' }).catch(() => {
    // Not an ok.ru tab, or the tab was opened before the extension was installed.
    api.action.setBadgeText({ text: '?', tabId: tab.id });
    api.action.setTitle({ title: 'Откройте альбом на ok.ru и обновите страницу (F5)', tabId: tab.id });
  });
});

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.cmd !== 'download') return;
  // overwrite: re-running on the same album finishes the missing files instead of creating copies
  api.downloads.download({ url: msg.url, filename: msg.filename, conflictAction: 'overwrite' })
    .then(() => sendResponse({ ok: true }), (e) => sendResponse({ error: String(e) }));
  return true; // async sendResponse (works in both Firefox and Chrome)
});
