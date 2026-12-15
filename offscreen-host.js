// Chrome only (service worker entry, see build-chrome.js): keeps the ZIP in an offscreen document,
// because a service worker cannot create blob URLs. Then loads the shared background.js.
function offscreenZipHost() {
  let creating;
  async function call(op, ...args) {
    if (!(await chrome.offscreen.hasDocument())) {
      creating ??= chrome.offscreen
        .createDocument({ url: 'offscreen.html', reasons: ['BLOBS'], justification: 'Build the ZIP archive of photos for download' })
        .finally(() => (creating = null));
      await creating;
    }
    const r = await chrome.runtime.sendMessage({ target: 'offscreen', op, args });
    if (r?.error) throw new Error(r.error);
    return r?.result;
  }
  return {
    start: (tabId) => call('start', tabId),
    add: (tabId, url, name) => call('add', tabId, url, name),
    finish: (tabId) => call('finish', tabId),
    cancel: (tabId) => call('cancel', tabId),
    revoke: (url) => call('revoke', url),
  };
}

importScripts('background.js');
