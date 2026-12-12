// node test.js — checks the parsing against snippets copied from real ok.ru pages (Dec 2026).
const assert = require('assert');
const { parsePhotoLink, parsePhotoPage, safeName } = require('./parse.js');

assert.deepStrictEqual(parsePhotoLink('/ria/album/52640522240149/815511251605'), { albumId: '52640522240149', photoId: '815511251605' });
assert.deepStrictEqual(parsePhotoLink('/profile/123/pphotos/456?st._aid=x'), { albumId: 'personal', photoId: '456' });
assert.strictEqual(parsePhotoLink('/ria/album/52640522240149?st._aid=Groups_Photo_Album_List_openAlbum'), null); // album, not a photo
assert.strictEqual(parsePhotoLink('/ria/albums'), null);
// logged-in photo stream
assert.deepStrictEqual(parsePhotoLink('/dk?cmd=PopLayerPhoto&st.layer.cmd=PopLayerPhoto&st.layer.plc=photoStream&st.layer.photoId=123456789&st.layer.type=FRIEND'), { albumId: 'photos', photoId: '123456789' });
assert.strictEqual(parsePhotoLink('/profile/1/album/111222333?st.cmd=friendAlbumPhotos&st.albumId=111222333'), null); // album card

// logged-in photo page: lists several albums of the profile; the right one has the photo's albumId
const q = (s) => s.replace(/"/g, '&quot;');
const loggedIn = (owner, albumId) => '<title>Одноклассники</title>' + q(
  `"entity":{"photo":{"info":{"imgSrc":"x","id":"1","ownerType":"${owner}",${albumId ? `"albumId":"${albumId}",` : ''}"sequence":"5","likeSummary":{"count":1}}}` +
  '"album":{"title":"Личные фотографии","count":10},"album":{"title":"Другой альбом","count":5},' +
  '"album":{"albumId":"111222333","title":"Отпуск","count":3},"downloadUrl":"https://i.okcdn.ru/i?r=X"');
assert.deepStrictEqual(parsePhotoPage(loggedIn('USERALBUM', '111222333')), { url: 'https://i.okcdn.ru/i?r=X', album: 'Отпуск' });
assert.deepStrictEqual(parsePhotoPage(loggedIn('USERPERSONAL')), { url: 'https://i.okcdn.ru/i?r=X', album: 'Личные фотографии' });
assert.strictEqual(parsePhotoPage(loggedIn('USERALBUM', '999')).album, null); // unknown album -> content.js falls back to album_<id>

const page = '<title>Фото 5415101065877 из альбома Разное. Смотрите в группе РИА Новости в ОК</title>' +
  '<meta property="og:image" content="https://vki999.okcdn.ru/i?r=OG"></meta>' +
  '&quot;deleteUrl&quot;:&quot;x&quot;,&quot;downloadUrl&quot;:&quot;https://vki999.okcdn.ru/i?r=FULL\\u0026an=image.jpg&quot;,';
assert.deepStrictEqual(parsePhotoPage(page), { url: 'https://vki999.okcdn.ru/i?r=FULL&an=image.jpg', album: 'Разное' });

const noDownload = '<title>Фото</title><meta property="og:image" content="https://vki999.okcdn.ru/i?r=OG&amp;x=1">';
assert.deepStrictEqual(parsePhotoPage(noDownload), { url: 'https://vki999.okcdn.ru/i?r=OG&x=1', album: null });
assert.deepStrictEqual(parsePhotoPage('<html></html>'), { url: null, album: null });

assert.strictEqual(safeName('Лето: 2015/дача?'), 'Лето_ 2015_дача_');
assert.strictEqual(safeName(' ...'), 'album');
assert.strictEqual(safeName('Новый год.'), 'Новый год');

console.log('ok');
