// Runs on ok.ru. Toolbar click -> panel: find every photo on the page -> user picks "files" or "ZIP" -> download.
const api = globalThis.browser ?? chrome;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let busy = false;
let stopRequested = false;
let photos = [];
let ui;

// ---------- panel ----------

const CSS = `
:host { all: initial; }
.card { position: fixed; right: 20px; bottom: 20px; z-index: 2147483647; width: 320px; box-sizing: border-box;
  padding: 16px; border-radius: 14px; background: #fff; color: #1f1f1f; font: 14px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
  box-shadow: 0 8px 28px rgba(0,0,0,.22); }
header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-weight: 600; font-size: 15px; }
header .logo { width: 22px; height: 22px; border-radius: 6px; background: #ee8208; flex: none; }
header .x { margin-left: auto; width: 28px; height: 28px; border: 0; border-radius: 8px; background: transparent; color: #666;
  font-size: 20px; line-height: 1; cursor: pointer; }
header .x:hover { background: #f2f2f2; }
.msg { margin: 0 0 12px; }
.msg small { display: block; color: #666; font-size: 12px; margin-top: 4px; }
.bar { height: 8px; border-radius: 4px; background: #f1e3d3; overflow: hidden; margin-bottom: 12px; }
.bar > div { height: 100%; width: 0; background: #ee8208; transition: width .3s; }
.zip { display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px; margin-bottom: 12px; border-radius: 10px;
  background: #f6f6f6; cursor: pointer; }
.zip input { appearance: none; flex: none; position: relative; width: 36px; height: 20px; margin: 1px 0 0; border-radius: 10px;
  background: #c8c8c8; cursor: pointer; transition: background .2s; }
.zip input::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%;
  background: #fff; transition: transform .2s; }
.zip input:checked { background: #ee8208; }
.zip input:checked::after { transform: translateX(16px); }
.zip small { display: block; color: #666; font-size: 12px; }
.actions { display: flex; gap: 8px; }
button.main, button.alt { flex: 1; height: 38px; border: 0; border-radius: 10px; font: 600 14px system-ui, sans-serif; cursor: pointer; }
button.main { background: #ee8208; color: #fff; }
button.main:hover { background: #d97506; }
button.alt { background: #f0f0f0; color: #1f1f1f; }
button.alt:hover { background: #e4e4e4; }
button:focus-visible, input:focus-visible { outline: 2px solid #1a73e8; outline-offset: 2px; }
[hidden] { display: none !important; }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
`;

function el(tag, props = {}, ...children) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
}

function panel() {
  if (ui) {
    ui.host.hidden = false;
    return ui;
  }
  const host = el('div');
  const root = host.attachShadow({ mode: 'closed' });
  const close = el('button', { className: 'x', type: 'button', title: 'Закрыть', ariaLabel: 'Закрыть' }, '×');
  const msg = el('p', { className: 'msg', role: 'status' });
  msg.setAttribute('aria-live', 'polite');
  const fill = el('div');
  const bar = el('div', { className: 'bar', hidden: true }, fill);
  const zipInput = el('input', { type: 'checkbox', role: 'switch' });
  const zip = el('label', { className: 'zip', hidden: true }, zipInput,
    el('span', {}, 'Скачать одним ZIP-архивом',
      el('small', {}, 'Иначе фото сохранятся по одному в папку Загрузки/OK, разложенные по альбомам.')));
  const main = el('button', { className: 'main', type: 'button' });
  const alt = el('button', { className: 'alt', type: 'button' });
  root.append(el('style', {}, CSS), el('section', { className: 'card', role: 'dialog', ariaLabel: 'OK Photo Downloader' },
    el('header', {}, el('span', { className: 'logo' }), 'OK Photo Downloader', close), msg, bar, zip, el('div', { className: 'actions' }, main, alt)));
  document.body.append(host);
  close.onclick = () => { host.hidden = true; };
  ui = { host, close, msg, bar, fill, zip, zipInput, main, alt };
  return ui;
}

// view: { text, hint, progress (0..1), zip (bool), main: [label, fn], alt: [label, fn], closable }
function show(view) {
  const u = panel();
  u.msg.replaceChildren(view.text, ...(view.hint ? [el('small', {}, view.hint)] : []));
  u.bar.hidden = view.progress === undefined;
  if (view.progress !== undefined) u.fill.style.width = `${Math.round(view.progress * 100)}%`;
  u.zip.hidden = !view.zip;
  for (const [btn, conf] of [[u.main, view.main], [u.alt, view.alt]]) {
    btn.hidden = !conf;
    if (conf) [btn.textContent, btn.onclick] = conf;
  }
  u.close.hidden = view.closable === false;
}

const hide = () => { if (ui) ui.host.hidden = true; };
const stop = () => { stopRequested = true; };

// ---------- finding photos ----------

function decode(s) {
  return new DOMParser().parseFromString(s, 'text/html').documentElement.textContent;
}

function collect() {
  const found = new Map();
  for (const a of document.querySelectorAll('a[href]')) {
    const p = parsePhotoLink(a.getAttribute('href'));
    if (p && a.querySelector('img') && !found.has(p.photoId)) found.set(p.photoId, { ...p, href: a.href });
  }
  return found;
}

// ok.ru loads ~20-50 photos per scroll and shows "Показать ещё" every few pages.
async function scan() {
  busy = true;
  stopRequested = false;
  let last = -1;
  let idle = 0;
  while (!stopRequested && idle < 4) {
    show({ text: `Ищу фото на странице… найдено ${Math.max(last, 0)}`, hint: 'Страница пролистывается сама, подождите.',
      main: ['Остановить', stop], closable: false });
    window.scrollTo(0, document.body.scrollHeight);
    const more = [...document.querySelectorAll('a.js-show-more')].find((b) => b.offsetParent);
    if (more) more.click();
    await sleep(1500);
    const n = collect().size;
    idle = n === last ? idle + 1 : 0;
    last = n;
  }
  photos = [...collect().values()].map((p, index) => ({ ...p, index }));
  window.scrollTo(0, 0);
  busy = false;
  if (!photos.length) {
    show({ text: 'На этой странице нет фото.', hint: 'Откройте раздел «Фото» или альбом и нажмите на значок ещё раз.', main: ['Закрыть', hide] });
    return;
  }
  const minutes = Math.max(1, Math.round((photos.length * 1.5) / 60));
  show({ text: `${stopRequested ? 'Поиск остановлен. ' : ''}Найдено фото: ${photos.length}`, hint: `Скачивание займёт около ${minutes} мин.`,
    zip: true, main: ['Скачать', () => download(ui.zipInput.checked)], alt: ['Отмена', hide] });
}

// ---------- downloading ----------

async function send(msg) {
  const r = await api.runtime.sendMessage(msg);
  if (!r || r.error) throw new Error(r ? r.error : 'нет ответа от расширения');
}

async function saveOne(photo, zip) {
  const res = await fetch(photo.href, { credentials: 'include' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const info = parsePhotoPage(await res.text());
  if (!info.url) throw new Error('на странице фото нет ссылки на оригинал');
  const album = safeName(info.album ? decode(info.album) : `album_${photo.albumId}`);
  const name = `${album}/${String(photo.index + 1).padStart(4, '0')}_${photo.photoId}.jpg`;
  await send(zip ? { cmd: 'zipAdd', url: info.url, name } : { cmd: 'download', url: info.url, filename: `OK/${name}` });
}

async function download(zip, list = photos) {
  busy = true;
  stopRequested = false;
  const failed = [];
  let saved = 0;
  try {
    if (zip) await send({ cmd: 'zipStart' });
    for (let i = 0; i < list.length && !stopRequested; i++) {
      show({ text: `Скачано ${i} из ${list.length}`, hint: failed.length ? `Не удалось: ${failed.length}` : 'Не закрывайте вкладку.',
        progress: i / list.length, main: ['Остановить', stop], closable: false });
      try {
        await saveOne(list[i], zip);
        saved++;
      } catch (e) {
        if (/слишком большой/.test(e.message)) throw e;
        await sleep(3000); // one retry: ok.ru sometimes rejects bursts
        try {
          await saveOne(list[i], zip);
          saved++;
        } catch (e2) {
          failed.push(list[i]);
          console.warn('[OK Photo Downloader]', list[i].href, e2);
        }
      }
      await sleep(1000); // be gentle, or ok.ru may rate-limit the account
    }
    if (zip && saved) {
      show({ text: 'Сохраняю архив…', progress: 1, closable: false });
      const d = new Date();
      const p2 = (n) => String(n).padStart(2, '0');
      const stamp = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}_${p2(d.getHours())}-${p2(d.getMinutes())}`;
      await send({ cmd: 'zipFinish', filename: `OK/ok-photos-${stamp}.zip` });
    }
  } catch (e) {
    if (zip) send({ cmd: 'zipCancel' }).catch(() => {});
    busy = false;
    show({ text: `Ошибка: ${e.message}`, hint: 'Попробуйте скачать фото по одному, без архива.', main: ['Закрыть', hide] });
    return;
  }
  busy = false;
  if (failed.length) console.warn('[OK Photo Downloader] не скачались:\n' + failed.map((p) => p.href).join('\n'));
  const where = zip ? 'Архив сохранён в Загрузки/OK.' : 'Фото сохранены в Загрузки/OK.';
  show({
    text: `${stopRequested ? 'Остановлено' : 'Готово'}. Скачано фото: ${saved} из ${list.length}.`,
    hint: failed.length ? `${where} Не удалось: ${failed.length}${zip ? '' : ' — нажмите «Докачать»'}.` : where,
    progress: saved / list.length,
    main: ['Закрыть', hide],
    alt: failed.length && !zip ? ['Докачать', () => download(false, failed)] : undefined,
  });
}

api.runtime.onMessage.addListener((msg) => {
  if (msg.cmd !== 'toggle') return;
  if (busy) panel(); // already working: just bring the panel back
  else scan();
});
