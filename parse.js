// Pure helpers: shared by content.js and test.js (no DOM, no extension APIs).

// Photo link on ok.ru: /…/album/<albumId>/<photoId>, /…/pphotos/<photoId>,
// or (logged-in photo stream) /dk?cmd=PopLayerPhoto&…&st.layer.photoId=<photoId>
const PHOTO_RE = /\/(?:album\/(\d+)|pphotos)\/(\d+)(?:[?#]|$)/;
const LAYER_RE = /[?&]st\.layer\.photoId=(\d+)/;

function parsePhotoLink(href) {
  const m = href.match(PHOTO_RE);
  if (m) return { albumId: m[1] || 'personal', photoId: m[2] };
  const l = href.match(LAYER_RE);
  return l ? { albumId: 'photos', photoId: l[1] } : null;
}

// From a photo page's HTML: full-size URL (ok.ru's own "Download" link, else og:image) and album name.
function parsePhotoPage(html) {
  const t = html.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const dl = t.match(/"downloadUrl":"((?:[^"\\]|\\.)*)"/);
  const og = t.match(/property="og:image" content="([^"]+)"/);
  // The page also lists other albums of the profile, so match the album by the photo's own albumId.
  const info = t.match(/"entity":\{"photo":\{"info":\{([^{}]*)/);
  const albumId = info && (info[1].match(/"albumId":"(\d+)"/) || [])[1];
  const album = albumId && t.match(new RegExp(`"album":\\{"albumId":"${albumId}","title":"((?:[^"\\\\]|\\\\.)*)"`));
  const title = t.match(/<title>[^<]*?из альбома (.*?)\. Смотрите/); // public pages
  const personal = info && info[1].includes('"ownerType":"USERPERSONAL"');
  return {
    url: dl ? JSON.parse('"' + dl[1] + '"') : og ? og[1] : null,
    album: album ? JSON.parse('"' + album[1] + '"') : title ? title[1] : personal ? 'Личные фотографии' : null,
  };
}

// Folder/file name safe for Windows, macOS and Linux.
function safeName(s) {
  return s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^[\s.]+|[\s.]+$/g, '').slice(0, 80) || 'album';
}

if (typeof module !== 'undefined') module.exports = { parsePhotoLink, parsePhotoPage, safeName };
