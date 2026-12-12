# Карточка на addons.mozilla.org

Всё, что нужно вставить в форму при подаче на https://addons.mozilla.org/developers/addon/submit/
Файл для загрузки — `web-ext-artifacts/ok_photo_downloader-<версия>.zip` (собирается командой из README).

## Основное

| Поле | Значение |
|---|---|
| Как распространять | **On this site** (публикация в каталоге) |
| Платформы | Firefox for desktop |
| Нужен ли исходный код | **Нет** — код не минифицирован и не собран сборщиком |
| Категории (Firefox) | **Photos, Music & Videos**; **Download Management** |
| Лицензия | MIT License |
| Домашняя страница | https://github.com/sladvs/odnoklassniki-photo-downloader |
| Сайт поддержки | https://github.com/sladvs/odnoklassniki-photo-downloader/issues |
| Политика конфиденциальности | Не нужна: расширение ничего не собирает (`data_collection_permissions: none`). Если форма всё равно попросит — текст ниже. |
| Теги | `photos`, `download`, `odnoklassniki`, `ok.ru`, `zip`, `album` |

---

## Русский (основной язык)

**Название** (до 50 символов)
```
OK Photo Downloader
```

**Краткое описание** (до 250 символов)
```
Скачивайте все фото из Одноклассников (ok.ru) в оригинальном качестве — целыми альбомами, по папкам или одним ZIP-архивом. Бесплатно, без сторонних сайтов и без ввода пароля.
```

**Описание**
```
Хотите сохранить свои фотографии из Одноклассников, но по одной скачивать долго, а сторонние сервисы просят денег или пароль? Это расширение скачает все фото за вас.

Как это работает:
1. Откройте на ok.ru раздел «Фото» в профиле или любой альбом.
2. Нажмите на значок расширения — оно само пролистает страницу и найдёт все фото.
3. Выберите, как скачать: по одному или одним ZIP-архивом, и нажмите «Скачать».

Возможности:
• Оригинальное качество — так же, как кнопка «Скачать» в самих Одноклассниках, а не уменьшенные превью.
• Все альбомы сразу — на странице «Фото» профиля или группы фото раскладываются по папкам с названиями альбомов, «Личные фотографии» — отдельно.
• Файлами или архивом — фото сохраняются в Загрузки/OK/Название альбома или одним ZIP-файлом.
• Прогресс и остановка — видно, сколько скачано; можно остановить в любой момент и докачать то, что не получилось.
• Бережно к аккаунту — фото скачиваются с небольшой паузой, чтобы сайт не ограничил доступ.

Безопасность и приватность:
• Не нужен пароль — расширение работает в вашем браузере, где вы уже вошли в ОК.
• Ничего не собирает и никуда не отправляет — обращается только к ok.ru и его серверу картинок.
• Скачивает только то, что вы и так видите на сайте; закрытые чужие альбомы недоступны.
• Открытый исходный код: https://github.com/sladvs/odnoklassniki-photo-downloader

Нашли ошибку или Одноклассники что-то поменяли? Напишите: https://github.com/sladvs/odnoklassniki-photo-downloader/issues

Расширение не связано с компанией «Одноклассники» и VK.
```

**Подписи к скриншотам** (`store/screenshots/`, по порядку)
1. `1-found.png` — Расширение само находит все фото на странице
2. `2-zip.png` — Скачивайте по одному или одним ZIP-архивом
3. `3-progress.png` — Видно ход загрузки, можно остановить в любой момент
4. `4-done.png` — Готово: фото в папке «Загрузки», разложены по альбомам

---

## English (translation)

**Name**
```
OK Photo Downloader
```

**Summary**
```
Download all your photos from Odnoklassniki (ok.ru) in original quality — whole albums at once, sorted into folders or packed into one ZIP. Free, no third-party sites, no password needed.
```

**Description**
```
Save all your photos from Odnoklassniki (ok.ru) without clicking through them one by one and without paid third-party services.

How it works:
1. Open the "Photos" section of a profile or any album on ok.ru.
2. Click the toolbar button — the extension scrolls the page and finds every photo.
3. Choose separate files or one ZIP archive and press "Download".

Features:
• Original quality — the same file ok.ru's own "Download" button gives you, not a thumbnail.
• All albums at once — on a profile's or group's "Photos" page, photos are sorted into folders named after their albums.
• Files or ZIP — saved to Downloads/OK/<album> or as a single ZIP file.
• Progress and stop — see how many are done, stop any time, retry only the failed ones.
• Gentle on your account — photos are fetched with a short pause so the site doesn't rate-limit you.

Privacy:
• No password — works in your browser, where you're already signed in to ok.ru.
• Collects nothing and sends nothing anywhere — talks only to ok.ru and its image server.
• Downloads only what you can already see on the site.
• Open source: https://github.com/sladvs/odnoklassniki-photo-downloader

Not affiliated with Odnoklassniki or VK.
```

**Screenshot captions**
1. Finds every photo on the page by itself
2. Download as separate files or one ZIP archive
3. Shows progress; stop any time
4. Done: photos are in Downloads, sorted by album

---

## Политика конфиденциальности (если попросят)

```
OK Photo Downloader не собирает, не хранит и не передаёт никаких данных. Расширение обращается только к сайту ok.ru и его серверу изображений (okcdn.ru), чтобы скачать фотографии, которые пользователь сам видит на странице, и сохраняет их на компьютер пользователя через менеджер загрузок браузера. Никакой аналитики, рекламы и сторонних серверов.

OK Photo Downloader does not collect, store or transmit any data. It only talks to ok.ru and its image server (okcdn.ru) to download the photos the user can already see, and saves them to the user's computer through the browser's download manager. No analytics, ads or third-party servers.
```
