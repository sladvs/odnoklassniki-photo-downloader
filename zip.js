// Minimal ZIP writer: "stored" entries (JPEGs don't compress), UTF-8 names. Used by background.js and test.js.
// shortcut: no ZIP64, so max 65535 files and 4 GB per archive; upgrade if people hit it (they can use per-file mode meanwhile).

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

class ZipWriter {
  constructor(date = new Date()) {
    this.parts = [];
    this.central = [];
    this.offset = 0;
    this.count = 0;
    this.time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
    this.date = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  }

  add(name, data) {
    if (this.count >= 0xffff || this.offset + data.length > 0xffffffff) throw new Error('архив слишком большой (больше 4 ГБ или 65535 фото)');
    const nameBytes = new TextEncoder().encode(name);
    const crc = crc32(data);
    const head = new DataView(new ArrayBuffer(30));
    head.setUint32(0, 0x04034b50, true);
    head.setUint16(4, 20, true);
    head.setUint16(6, 0x0800, true); // UTF-8 names
    head.setUint16(8, 0, true); // stored
    head.setUint16(10, this.time, true);
    head.setUint16(12, this.date, true);
    head.setUint32(14, crc, true);
    head.setUint32(18, data.length, true);
    head.setUint32(22, data.length, true);
    head.setUint16(26, nameBytes.length, true);
    this.parts.push(head.buffer, nameBytes, data);

    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true);
    cd.setUint16(4, 20, true);
    cd.setUint16(6, 20, true);
    cd.setUint16(8, 0x0800, true);
    cd.setUint16(10, 0, true);
    cd.setUint16(12, this.time, true);
    cd.setUint16(14, this.date, true);
    cd.setUint32(16, crc, true);
    cd.setUint32(20, data.length, true);
    cd.setUint32(24, data.length, true);
    cd.setUint16(28, nameBytes.length, true);
    cd.setUint32(42, this.offset, true);
    this.central.push(cd.buffer, nameBytes);

    this.offset += 30 + nameBytes.length + data.length;
    this.count++;
  }

  // Returns the parts of the finished archive, ready for new Blob(parts).
  finish() {
    const cdSize = this.central.reduce((s, p) => s + p.byteLength, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, this.count, true);
    end.setUint16(10, this.count, true);
    end.setUint32(12, cdSize, true);
    end.setUint32(16, this.offset, true);
    return [...this.parts, ...this.central, end.buffer];
  }
}

// Archives being built, one per tab. Lives in the Firefox background page, or in Chrome's offscreen document
// (Chrome's service worker has no URL.createObjectURL).
function createZipHost() {
  const zips = new Map();
  return {
    start(tabId) {
      zips.set(tabId, new ZipWriter());
    },
    async add(tabId, url, name) {
      const zip = zips.get(tabId);
      if (!zip) throw new Error('архив не начат');
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      zip.add(name, new Uint8Array(await res.arrayBuffer()));
    },
    // Returns an object URL of the finished archive, or null if nothing was added.
    finish(tabId) {
      const zip = zips.get(tabId);
      zips.delete(tabId);
      if (!zip || !zip.count) return null;
      return URL.createObjectURL(new Blob(zip.finish(), { type: 'application/zip' }));
    },
    cancel(tabId) {
      zips.delete(tabId);
    },
    revoke(url) {
      URL.revokeObjectURL(url);
    },
  };
}

if (typeof module !== 'undefined') module.exports = { ZipWriter, crc32 };
