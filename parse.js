// Pure helpers: shared by content.js and test.js (no DOM, no extension APIs).

// Photo link on ok.ru: /…/album/<albumId>/<photoId> or /…/pphotos/<photoId>
const PHOTO_RE = /\/(?:album\/(\d+)|pphotos)\/(\d+)(?:[?#]|$)/;

function parsePhotoLink(href) {
  const m = href.match(PHOTO_RE);
  return m ? { albumId: m[1] || 'personal', photoId: m[2] } : null;
}

// From a photo page's HTML: full-size URL (ok.ru's own "Download" link, else og:image) and album name.
function parsePhotoPage(html) {
  const t = html.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const dl = t.match(/"downloadUrl":"((?:[^"\\]|\\.)*)"/);
  const og = t.match(/property="og:image" content="([^"]+)"/);
  const album = t.match(/<title>[^<]*?из альбома (.*?)\. Смотрите/);
  return {
    url: dl ? JSON.parse('"' + dl[1] + '"') : og ? og[1] : null,
    album: album ? album[1] : null,
  };
}

// Folder/file name safe for Windows, macOS and Linux.
function safeName(s) {
  return s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^[\s.]+|[\s.]+$/g, '').slice(0, 80) || 'album';
}

if (typeof module !== 'undefined') module.exports = { parsePhotoLink, parsePhotoPage, safeName };
