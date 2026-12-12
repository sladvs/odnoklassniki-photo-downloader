// Runs on ok.ru. Toolbar click -> load the whole photo list -> fetch each photo page -> ask background.js to save the original.
const api = globalThis.browser ?? chrome;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let running = false;
let box;

function status(text) {
  if (!box) {
    box = document.createElement('div');
    box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;padding:10px 14px;' +
      'background:#ee8208;color:#fff;font:14px/1.4 sans-serif;border-radius:8px;box-shadow:0 2px 8px #0005;max-width:320px';
    box.setAttribute('role', 'status');
    document.body.append(box);
  }
  box.textContent = text;
}

function decode(s) {
  return new DOMParser().parseFromString(s, 'text/html').documentElement.textContent;
}

function collect() {
  const photos = new Map();
  for (const a of document.querySelectorAll('a[href]')) {
    const p = parsePhotoLink(a.getAttribute('href'));
    if (p && a.querySelector('img') && !photos.has(p.photoId)) photos.set(p.photoId, { ...p, href: a.href });
  }
  return photos;
}

// ok.ru loads ~20 photos per scroll and shows "Показать ещё" every few pages.
async function loadAll() {
  let last = -1;
  let idle = 0;
  while (running && idle < 4) {
    window.scrollTo(0, document.body.scrollHeight);
    const more = [...document.querySelectorAll('a.js-show-more')].find((b) => b.offsetParent);
    if (more) more.click();
    await sleep(1500);
    const n = collect().size;
    status(`Ищу фото на странице: ${n}… (нажмите на значок ещё раз, чтобы остановить)`);
    idle = n === last ? idle + 1 : 0;
    last = n;
  }
  return [...collect().values()];
}

async function fetchOriginal(photo) {
  const res = await fetch(photo.href, { credentials: 'include' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const info = parsePhotoPage(await res.text());
  if (!info.url) throw new Error('на странице фото нет ссылки на оригинал');
  return info;
}

async function saveOne(photo, index) {
  const info = await fetchOriginal(photo);
  const album = safeName(info.album ? decode(info.album) : `album_${photo.albumId}`);
  const filename = `OK/${album}/${String(index + 1).padStart(4, '0')}_${photo.photoId}.jpg`;
  const r = await api.runtime.sendMessage({ cmd: 'download', url: info.url, filename });
  if (!r || r.error) throw new Error(r ? r.error : 'нет ответа от фонового скрипта');
}

async function run() {
  running = true;
  const photos = await loadAll();
  if (!photos.length) {
    status('На этой странице нет фото. Откройте альбом или раздел «Фото».');
    running = false;
    return;
  }
  const failed = [];
  for (let i = 0; i < photos.length && running; i++) {
    status(`Скачиваю ${i + 1} из ${photos.length}${failed.length ? `, ошибок: ${failed.length}` : ''}`);
    try {
      await saveOne(photos[i], i);
    } catch (e) {
      await sleep(3000); // one retry: ok.ru sometimes rejects bursts
      try { await saveOne(photos[i], i); } catch (e2) { failed.push(photos[i].href); console.warn('[OK Photo Downloader]', photos[i].href, e2); }
    }
    await sleep(1000); // be gentle, or ok.ru may rate-limit the account
  }
  const done = running ? 'Готово' : 'Остановлено';
  status(`${done}. Фото: ${photos.length}, ошибок: ${failed.length}.` + (failed.length ? ' Список в консоли (F12). Запустите ещё раз, чтобы докачать.' : ''));
  if (failed.length) console.warn('[OK Photo Downloader] не скачались:\n' + failed.join('\n'));
  running = false;
}

api.runtime.onMessage.addListener((msg) => {
  if (msg.cmd !== 'toggle') return;
  if (running) running = false;
  else run();
});
