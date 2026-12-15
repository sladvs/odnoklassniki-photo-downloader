// Toolbar click opens the panel on ok.ru; files are saved through the browser's download manager.
// ZIP mode: photos are fetched with the extension's host permission for okcdn.ru (no CORS) and packed with zip.js.
// Firefox runs this as a background page with zip.js loaded. Chrome runs it as a service worker, which has no
// URL.createObjectURL, so there the archive is built in an offscreen document (see offscreen-host.js, Chrome build only).
const api = globalThis.browser ?? chrome;
const zipHost = typeof createZipHost === 'function' ? createZipHost() : offscreenZipHost();

api.action.onClicked.addListener((tab) => {
  api.tabs.sendMessage(tab.id, { cmd: 'toggle' }).catch(() => {
    // Not an ok.ru tab, or the tab was opened before the extension was installed.
    api.action.setBadgeText({ text: '?', tabId: tab.id });
    api.action.setTitle({ title: 'Откройте альбом на ok.ru и обновите страницу (F5)', tabId: tab.id });
  });
});

async function handle(msg, tabId) {
  switch (msg.cmd) {
    case 'download':
      // overwrite: re-running on the same album finishes the missing files instead of creating copies
      await api.downloads.download({ url: msg.url, filename: msg.filename, conflictAction: 'overwrite' });
      return;
    case 'zipStart':
      return zipHost.start(tabId);
    case 'zipAdd':
      return zipHost.add(tabId, msg.url, msg.name);
    case 'zipFinish': {
      const url = await zipHost.finish(tabId);
      if (url) await api.downloads.download({ url, filename: msg.filename, conflictAction: 'uniquify' });
      return;
    }
    case 'zipCancel':
      return zipHost.cancel(tabId);
  }
}

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!sender.tab || !msg.cmd) return; // only the content script talks to us
  handle(msg, sender.tab.id).then(() => sendResponse({ ok: true }), (e) => sendResponse({ error: String(e.message || e) }));
  return true; // async sendResponse (works in both Firefox and Chrome)
});

// Free the archive's memory once its download ends. Looked up by URL, so it also works after Chrome
// restarts the service worker and forgets everything it held.
api.downloads.onChanged.addListener(async (d) => {
  if (!d.state || d.state.current === 'in_progress') return;
  const [item] = await api.downloads.search({ id: d.id });
  if (item?.url.startsWith(`blob:${location.origin}`)) zipHost.revoke(item.url);
});
api.tabs.onRemoved.addListener((tabId) => zipHost.cancel(tabId));
