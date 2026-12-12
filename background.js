// Toolbar click opens the panel on ok.ru; files are saved through the browser's download manager.
// ZIP mode: photos are fetched here (host permission for okcdn.ru, no CORS) and packed with zip.js.
const api = globalThis.browser ?? chrome;
const zips = new Map(); // tabId -> ZipWriter
const blobUrls = new Map(); // downloadId -> object URL to free when done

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
      zips.set(tabId, new ZipWriter());
      return;
    case 'zipAdd': {
      const zip = zips.get(tabId);
      if (!zip) throw new Error('архив не начат');
      const res = await fetch(msg.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      zip.add(msg.name, new Uint8Array(await res.arrayBuffer()));
      return;
    }
    case 'zipFinish': {
      const zip = zips.get(tabId);
      zips.delete(tabId);
      if (!zip || !zip.count) return;
      // shortcut: URL.createObjectURL needs a background page (Firefox); Chrome's service worker lacks it, so ZIP is Firefox-only for now
      const url = URL.createObjectURL(new Blob(zip.finish(), { type: 'application/zip' }));
      const id = await api.downloads.download({ url, filename: msg.filename, conflictAction: 'uniquify' });
      blobUrls.set(id, url);
      return;
    }
    case 'zipCancel':
      zips.delete(tabId);
      return;
  }
}

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  handle(msg, sender.tab.id).then(() => sendResponse({ ok: true }), (e) => sendResponse({ error: String(e.message || e) }));
  return true; // async sendResponse (works in both Firefox and Chrome)
});

api.downloads.onChanged.addListener((d) => {
  if (blobUrls.has(d.id) && d.state && d.state.current !== 'in_progress') {
    URL.revokeObjectURL(blobUrls.get(d.id));
    blobUrls.delete(d.id);
  }
});
api.tabs.onRemoved.addListener((tabId) => zips.delete(tabId));
