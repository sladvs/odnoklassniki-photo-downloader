// node store/make-screenshots.js — renders the store screenshots (1280x800) with headless Edge/Chrome.
// The panel uses the real CSS from content.js; the "photos" are drawn landscapes, so no real people or third-party images.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const http = require('http');

const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
const browser = BROWSERS.find((b) => fs.existsSync(b));
if (!browser) throw new Error('Edge or Chrome not found');

const css = fs.readFileSync(path.join(__dirname, '..', 'content.js'), 'utf8').match(/const CSS = `([\s\S]*?)`;/)[1]
  .replace(':host { all: initial; }', '');

// Deterministic drawn landscape: sky gradient, sun, two hills.
function tile(i) {
  const h = (i * 47) % 360;
  const sky = [`hsl(${h},70%,78%)`, `hsl(${(h + 30) % 360},65%,90%)`];
  const hill1 = `hsl(${(h + 120) % 360},35%,${45 + (i % 3) * 6}%)`;
  const hill2 = `hsl(${(h + 150) % 360},40%,${32 + (i % 4) * 5}%)`;
  const sx = 30 + ((i * 37) % 140);
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="s${i}" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
<rect width="200" height="200" fill="url(#s${i})"/><circle cx="${sx}" cy="${50 + (i % 5) * 8}" r="${14 + (i % 3) * 4}" fill="#fff6d5" opacity=".9"/>
<path d="M0 ${130 + (i % 4) * 6} Q 60 ${95 + (i % 5) * 7} 120 ${125} T 200 ${115 + (i % 3) * 8} V200 H0Z" fill="${hill1}"/>
<path d="M0 ${165} Q 80 ${135 + (i % 4) * 5} 150 ${160} T 200 ${150} V200 H0Z" fill="${hill2}"/></svg>`;
}

function panel(s) {
  return `<section class="card" role="dialog">
<header><span class="logo"></span>OK Photo Downloader${s.closable === false ? '' : '<button class="x">×</button>'}</header>
<p class="msg">${s.text}${s.hint ? `<small>${s.hint}</small>` : ''}</p>
${s.progress !== undefined ? `<div class="bar"><div style="width:${s.progress}%"></div></div>` : ''}
${s.zip !== undefined ? `<label class="zip"><input type="checkbox" ${s.zip ? 'checked' : ''}><span>Скачать одним ZIP-архивом<small>Иначе фото сохранятся по одному в папку Загрузки/OK, разложенные по альбомам.</small></span></label>` : ''}
<div class="actions"><button class="main">${s.main}</button>${s.alt ? `<button class="alt">${s.alt}</button>` : ''}</div></section>`;
}

const SHOTS = [
  { file: '1-found.png', caption: 'Нажмите на значок — расширение само найдёт все фото на странице',
    panel: { text: 'Найдено фото: 248', hint: 'Скачивание займёт около 6 мин.', zip: false, main: 'Скачать', alt: 'Отмена' } },
  { file: '2-zip.png', caption: 'Скачивайте по одному или сразу одним ZIP-архивом',
    panel: { text: 'Найдено фото: 248', hint: 'Скачивание займёт около 6 мин.', zip: true, main: 'Скачать', alt: 'Отмена' } },
  { file: '3-progress.png', caption: 'Оригинальное качество, фото разложены по альбомам',
    panel: { text: 'Скачано 131 из 248', hint: 'Не закрывайте вкладку.', progress: 53, main: 'Остановить', closable: false } },
  { file: '4-done.png', caption: 'Готово — архив в папке «Загрузки»',
    panel: { text: 'Готово. Скачано фото: 248 из 248.', hint: 'Архив сохранён в Загрузки/OK.', progress: 100, main: 'Закрыть' } },
];

const outDir = path.join(__dirname, 'screenshots');
fs.mkdirSync(outDir, { recursive: true });
// work in a short temp path: the browser can't write to very long Windows paths
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'okshots-'));
const profile = path.join(tmp, 'profile');
const icon = fs.readFileSync(path.join(__dirname, '..', 'icons', 'icon-128.png')).toString('base64');
const pages = {};
for (const shot of SHOTS) {
  const html = `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><style>
html,body{margin:0;width:1280px;height:800px;overflow:hidden;background:#f4f1ec;font-family:system-ui,"Segoe UI",sans-serif}
.cap{height:96px;display:flex;align-items:center;gap:18px;padding:0 48px;background:#2b2118;color:#fff;font-size:30px;font-weight:600}
.cap .logo{width:44px;height:44px;border-radius:11px;background:#ee8208 url(data:image/png;base64,${icon}) center/cover}
.page{margin:28px 48px;padding:24px 28px;background:#fff;border-radius:18px;box-shadow:0 2px 10px rgba(0,0,0,.06);height:600px;overflow:hidden}
.page h1{margin:0 0 18px;font-size:22px;color:#333}.page h1 span{color:#999;font-weight:400;font-size:16px;margin-left:10px}
.grid{display:grid;grid-template-columns:repeat(6,1fr);gap:12px}.grid svg{width:100%;aspect-ratio:1;border-radius:10px;display:block}
${css}
.card{position:absolute;right:72px;bottom:60px;transform:scale(1.25);transform-origin:bottom right}
</style></head><body><div class="cap"><span class="logo"></span>${shot.caption}</div>
<div class="page"><h1>Альбом «Лето» <span>248 фото</span></h1><div class="grid">${Array.from({ length: 18 }, (_, i) => tile(i)).join('')}</div></div>
${panel(shot.panel)}</body></html>`;
  pages['/' + shot.file] = html;
}

// Pages go through a local HTTP server: file:// URLs may be blocked by browser policy.
const server = http.createServer((req, res) => {
  res.writeHead(pages[req.url] ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(pages[req.url] || '');
});
server.listen(0, '127.0.0.1', async () => {
  try {
    for (const shot of SHOTS) {
      const shotFile = path.join(tmp, shot.file);
      // own profile dir: otherwise the call is handed to an already running browser and nothing is saved
      await new Promise((resolve) => execFile(browser, ['--headless=new', '--no-first-run', `--user-data-dir=${profile}`, '--disable-gpu',
        '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1280,800', `--screenshot=${shotFile}`,
        `http://127.0.0.1:${server.address().port}/${shot.file}`], resolve));
      // the launcher may exit before the headless browser writes the file
      for (let t = 0; t < 60 && !fs.existsSync(shotFile); t++) await new Promise((r) => setTimeout(r, 500));
      await new Promise((r) => setTimeout(r, 500));
      if (!fs.existsSync(shotFile)) throw new Error(`screenshot not saved: ${shotFile}`);
      fs.copyFileSync(shotFile, path.join(outDir, shot.file));
      console.log('saved', path.join('store', 'screenshots', shot.file));
    }
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
