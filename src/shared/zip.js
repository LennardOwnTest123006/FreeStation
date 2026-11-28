'use strict';
/**
 * Kleines ZIP-Werkzeug ohne Fremdpakete (Deflate und Stored).
 * readZip prüft jeden Pfad: keine absoluten Pfade, kein "..", keine Laufwerksbuchstaben, Größenlimits.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const MAX_FILES = 5000;
const MAX_TOTAL = 200 * 1024 * 1024;

function listFiles(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) listFiles(p, base, out); else if (e.isFile()) out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out.sort();
}

function writeZip(dir, outFile) {
  const parts = [], central = [];
  let offset = 0;
  const dosTime = 0, dosDate = ((2025 - 1980) << 9) | (1 << 5) | 1;
  for (const rel of listFiles(dir)) {
    const raw = fs.readFileSync(path.join(dir, rel));
    const comp = zlib.deflateRawSync(raw, { level: 9 });
    const name = Buffer.from(rel, 'utf8');
    const crc = zlib.crc32(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt16LE(dosTime, 10); local.writeUInt16LE(dosDate, 12); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(name.length, 26);
    parts.push(local, name, comp);
    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(20, 4); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(0x0800, 8); cd.writeUInt16LE(8, 10);
    cd.writeUInt16LE(dosTime, 12); cd.writeUInt16LE(dosDate, 14); cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(comp.length, 20); cd.writeUInt32LE(raw.length, 24); cd.writeUInt16LE(name.length, 28); cd.writeUInt32LE(offset, 42);
    central.push(cd, name);
    offset += local.length + name.length + comp.length;
  }
  const cdBuf = Buffer.concat(central), count = central.length / 2;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(count, 8); end.writeUInt16LE(count, 10);
  end.writeUInt32LE(cdBuf.length, 12); end.writeUInt32LE(offset, 16);
  const buf = Buffer.concat([...parts, cdBuf, end]);
  if (outFile) fs.writeFileSync(outFile, buf);
  return buf;
}

function safeName(name) {
  if (!name || name.length > 300) return null;
  const n = name.replace(/\\/g, '/');
  if (n.startsWith('/') || /^[a-zA-Z]:/.test(n) || n.split('/').some((s) => s === '..' || s === '')) return null;
  return n;
}

/** Entpackt einen ZIP-Puffer sicher nach destDir. Gibt die Liste der Dateien zurück. */
function readZip(buf, destDir) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('Kein gültiges ZIP-Paket');
  const count = buf.readUInt16LE(eocd + 10), cdOff = buf.readUInt32LE(eocd + 16);
  if (count > MAX_FILES) throw new Error('Zu viele Dateien im Paket');
  let p = cdOff, total = 0; const files = [];
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('Beschädigtes ZIP-Verzeichnis');
    const method = buf.readUInt16LE(p + 10), crc = buf.readUInt32LE(p + 16), csize = buf.readUInt32LE(p + 20), usize = buf.readUInt32LE(p + 24);
    const nlen = buf.readUInt16LE(p + 28), elen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32), lho = buf.readUInt32LE(p + 42);
    const raw = buf.slice(p + 46, p + 46 + nlen).toString('utf8');
    p += 46 + nlen + elen + clen;
    if (raw.endsWith('/')) continue; // Ordner
    const name = safeName(raw);
    if (!name) throw new Error('Unsicherer Pfad im Paket: ' + raw);
    total += usize; if (total > MAX_TOTAL) throw new Error('Paket ist ausgepackt zu groß');
    if (buf.readUInt32LE(lho) !== 0x04034b50) throw new Error('Beschädigter ZIP-Eintrag: ' + name);
    const start = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
    const data = buf.slice(start, start + csize);
    let out;
    if (method === 0) out = data; else if (method === 8) out = zlib.inflateRawSync(data, { maxOutputLength: usize + 1 }); else throw new Error('Nicht unterstützte Kompression: ' + method);
    if (out.length !== usize || zlib.crc32(out) !== crc) throw new Error('Prüfsumme falsch: ' + name);
    const target = path.join(destDir, ...name.split('/'));
    if (!path.resolve(target).startsWith(path.resolve(destDir) + path.sep)) throw new Error('Unsicherer Pfad: ' + name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, out);
    files.push(name);
  }
  return files;
}

module.exports = { writeZip, readZip, listFiles, safeName };
