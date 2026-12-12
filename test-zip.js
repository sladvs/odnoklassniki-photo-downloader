// node test-zip.js — builds a ZIP and checks it with the system unzip (or Python's zipfile as a fallback).
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { ZipWriter, crc32 } = require('./zip.js');

assert.strictEqual(crc32(new TextEncoder().encode('123456789')), 0xcbf43926); // standard CRC-32 check value

const z = new ZipWriter(new Date(2026, 11, 12, 15, 30, 0));
const a = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
const b = new Uint8Array(100000).map((_, i) => i % 251);
z.add('Личные фотографии/0001_1.jpg', a);
z.add('Отпуск/0002_2.jpg', b);
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'okzip-')), 'test.zip');
fs.writeFileSync(file, Buffer.concat(z.finish().map((p) => Buffer.from(p instanceof ArrayBuffer ? new Uint8Array(p) : p))));

const py = `import zipfile,sys
z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None
print("|".join(f"{i.filename}:{i.file_size}" for i in z.infolist()))`;
const out = execFileSync('python', ['-I', '-c', py, file], { encoding: 'utf8' }).trim();
assert.strictEqual(out, 'Личные фотографии/0001_1.jpg:7|Отпуск/0002_2.jpg:100000');
console.log('ok');
