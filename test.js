// node test.js — checks the parsing against snippets copied from real ok.ru pages (Dec 2026).
const assert = require('assert');
const { parsePhotoLink, parsePhotoPage, safeName } = require('./parse.js');

assert.deepStrictEqual(parsePhotoLink('/ria/album/52640522240149/815511251605'), { albumId: '52640522240149', photoId: '815511251605' });
assert.deepStrictEqual(parsePhotoLink('/profile/123/pphotos/456?st._aid=x'), { albumId: 'personal', photoId: '456' });
assert.strictEqual(parsePhotoLink('/ria/album/52640522240149?st._aid=Groups_Photo_Album_List_openAlbum'), null); // album, not a photo
assert.strictEqual(parsePhotoLink('/ria/albums'), null);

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
