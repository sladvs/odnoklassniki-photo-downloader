// Builds the Chromium version (Chrome, Edge, Yandex, Opera, Brave) from the same sources:
//   build/chrome/                                     - folder for "Load unpacked"
//   web-ext-artifacts/ok_photo_downloader-chrome-<version>.zip - upload to Chrome Web Store / Edge Add-ons
// Usage: node build-chrome.js
const fs = require('fs');
const path = require('path');
const { ZipWriter } = require('./zip.js');

const FILES = ['offscreen-host.js', 'background.js', 'content.js', 'parse.js', 'zip.js', 'offscreen.html', 'offscreen.js', 'LICENSE',
  ...fs.readdirSync(path.join(__dirname, 'icons')).map((f) => `icons/${f}`)];

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'manifest.json'), 'utf8'));
delete manifest.browser_specific_settings; // Firefox-only (add-on id, data collection)
manifest.background = { service_worker: 'offscreen-host.js' };
manifest.permissions = [...manifest.permissions, 'offscreen'];
manifest.minimum_chrome_version = '116'; // chrome.offscreen.hasDocument

const out = path.join(__dirname, 'build', 'chrome');
fs.rmSync(out, { recursive: true, force: true });
const zip = new ZipWriter();
const put = (name, bytes) => {
  fs.mkdirSync(path.dirname(path.join(out, name)), { recursive: true });
  fs.writeFileSync(path.join(out, name), bytes);
  zip.add(name, new Uint8Array(bytes));
};
put('manifest.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n'));
for (const f of FILES) put(f, fs.readFileSync(path.join(__dirname, f)));

const zipPath = path.join(__dirname, 'web-ext-artifacts', `ok_photo_downloader-chrome-${manifest.version}.zip`);
fs.mkdirSync(path.dirname(zipPath), { recursive: true });
fs.writeFileSync(zipPath, Buffer.concat(zip.finish().map((p) => new Uint8Array(p.buffer ?? p))));
console.log(`${out}\n${zipPath}`);
