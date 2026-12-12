# Notes to reviewer

Вставить в поле **«Notes to Reviewer»** при подаче (по-английски, проверяющие Mozilla читают английский).

```
What it does
OK Photo Downloader saves the photos of an ok.ru (Odnoklassniki) album or "Photos" page in original size, as separate files or as one ZIP archive. It is started only by the user clicking the toolbar button.

How to test (no account needed)
1. Open a public album, e.g. https://ok.ru/ria/album/52640522240149 (19 photos).
2. Click the toolbar button. A panel appears in the bottom-right corner, scrolls the page and shows "Найдено фото: 19" ("Found photos: 19").
3. Optionally turn on "Скачать одним ZIP-архивом" (download as one ZIP), then press "Скачать" (Download).
4. Files appear in Downloads/OK/<album name>/, or Downloads/OK/ok-photos-<date>.zip in ZIP mode.

Permissions
- downloads: to save the photos through the browser's download manager.
- content script on https://ok.ru/*: finds photo links on the page the user is viewing and reads each photo page (same origin) to get the full-size URL that ok.ru's own "Download" button uses.
- host permission https://*.okcdn.ru/*: ok.ru's image CDN. Only used in ZIP mode, where the background script fetches the image bytes to pack them into a ZIP (the CDN sends no CORS headers).

Code
- All code is plain, unminified JavaScript written for this extension; no third-party libraries, no build step, no remote code.
- zip.js is a small "stored" (uncompressed) ZIP writer written for this extension.
- No data is collected or sent anywhere; the only network requests go to ok.ru and okcdn.ru.
- Source: https://github.com/sladvs/odnoklassniki-photo-downloader

The extension is not affiliated with Odnoklassniki/VK; the name describes the site it works with.
```
