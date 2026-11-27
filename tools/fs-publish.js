#!/usr/bin/env node
'use strict';
/**
 * FreeStation Publishing-Werkzeug für Spiele-Entwickler.
 *
 *   node tools/fs-publish.js validate [ordner ...]   prüft Spiele (ohne Ordner: alle in games/)
 *   node tools/fs-publish.js pack <ordner>           prüft und packt ein .fsgame-Paket (ZIP) nach dist-games/
 *
 * Ein Spiel wird nur angenommen, wenn es wirklich gratis ist (siehe docs/PUBLISHING.md).
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { validateGame } = require('../src/shared/validate-game');

const ROOT = path.join(__dirname, '..');

function listFiles(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) listFiles(p, base, out); else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out.sort();
}

// Kleiner ZIP-Schreiber ohne Fremdpakete (Deflate), läuft auf Windows, macOS und Linux.
function writeZip(dir, outFile) {
  const parts = [], central = [];
  let offset = 0;
  const dosTime = 0, dosDate = ((2025 - 1980) << 9) | (1 << 5) | 1; // fester Zeitstempel: Pakete sind reproduzierbar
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
  fs.writeFileSync(outFile, Buffer.concat([...parts, cdBuf, end]));
}

function report(dir, r) {
  const name = r.manifest && r.manifest.id ? r.manifest.id : path.basename(dir);
  console.log((r.ok ? '✔ ' : '✘ ') + name);
  r.errors.forEach((e) => console.log('    FEHLER: ' + e));
  r.warnings.forEach((w) => console.log('    Hinweis: ' + w));
}

function main(argv) {
  const [cmd, ...args] = argv;
  if (cmd === 'validate' || !cmd) {
    let dirs = args;
    if (!dirs.length) {
      const g = path.join(ROOT, 'games');
      dirs = fs.readdirSync(g, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(g, e.name));
    }
    let bad = 0;
    for (const d of dirs) { const r = validateGame(d); report(d, r); if (!r.ok) bad++; }
    console.log(bad ? `\n${bad} Spiel(e) abgelehnt.` : `\nAlle ${dirs.length} Spiel(e) sind in Ordnung und gratis.`);
    return bad ? 1 : 0;
  }
  if (cmd === 'pack') {
    const dir = args[0];
    if (!dir) { console.error('Benutzung: node tools/fs-publish.js pack <spiele-ordner>'); return 2; }
    const r = validateGame(dir); report(dir, r);
    if (!r.ok) { console.error('\nNicht verpackt: erst die Fehler beheben.'); return 1; }
    const out = path.join(ROOT, 'dist-games'); fs.mkdirSync(out, { recursive: true });
    const file = path.join(out, `${r.manifest.id}-${r.manifest.version}.fsgame`);
    writeZip(path.resolve(dir), file);
    console.log('\nPaket erstellt: ' + file);
    return 0;
  }
  console.error('Unbekannter Befehl. Benutze: validate | pack');
  return 2;
}

if (require.main === module) process.exit(main(process.argv.slice(2)));
module.exports = { writeZip, main };
