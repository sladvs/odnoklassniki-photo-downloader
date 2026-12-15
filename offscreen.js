// Chrome only: runs zip.js's archive host for the background service worker (see background.js).
const host = createZipHost();

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.target !== 'offscreen') return; // messages from the content script are for background.js
  Promise.resolve()
    .then(() => host[msg.op](...msg.args))
    .then((result) => sendResponse({ result }), (e) => sendResponse({ error: String(e.message || e) }));
  return true;
});
