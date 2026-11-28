#!/usr/bin/env node
'use strict';
/**
 * FreeStation Publishing-Werkzeug für Spiele-Entwickler.
 *
 *   node tools/fs-publish.js validate [ordner ...]   prüft Spiele (ohne Ordner: alle in games/)
 *   node tools/fs-publish.js pack <ordner>           prüft und packt ein .fsgame-Paket (ZIP) nach dist-games/
 *
 * Store (Supabase). Login über die Umgebungsvariablen FS_EMAIL und FS_PASSWORD:
 *   node tools/fs-publish.js signup <email> <passwort>  Entwicklerkonto anlegen
 *   node tools/fs-publish.js upload <ordner>            Spiel zur Prüfung einreichen
 *   node tools/fs-publish.js submissions                eigene Einreichungen (Admins: alle offenen)
 *   node tools/fs-publish.js approve <einreichungs-id>  (Admin) prüfen und im Store freigeben
 *   node tools/fs-publish.js reject <id> "<grund>"      (Admin) ablehnen
 *   node tools/fs-publish.js publish <ordner>           (Admin) eigenes Spiel direkt veröffentlichen
 *
 * Ein Spiel wird nur angenommen, wenn es wirklich gratis ist (siehe docs/PUBLISHING.md).
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { validateGame } = require('../src/shared/validate-game');
const crypto = require('crypto');
const os = require('os');
const zipLib = require('../src/shared/zip');
const sb = require('./supabase');

const ROOT = path.join(__dirname, '..');

function listFiles(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) listFiles(p, base, out); else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out.sort();
}

const writeZip = zipLib.writeZip;

function report(dir, r) {
  const name = r.manifest && r.manifest.id ? r.manifest.id : path.basename(dir);
  console.log((r.ok ? '✔ ' : '✘ ') + name);
  r.errors.forEach((e) => console.log('    FEHLER: ' + e));
  r.warnings.forEach((w) => console.log('    Hinweis: ' + w));
}

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

/** Prüft einen Spiele-Ordner und gibt Manifest und ZIP-Puffer zurück. */
function packChecked(dir) {
  const r = validateGame(dir); report(dir, r);
  if (!r.ok) throw new Error('Nicht hochgeladen: erst die Fehler beheben.');
  const buf = writeZip(path.resolve(dir));
  if (buf.length > 50 * 1024 * 1024) throw new Error('Paket ist größer als 50 MB (Grenze des Store-Speichers).');
  return { manifest: r.manifest, buf };
}

/** Veröffentlicht ein geprüftes Spiel im Store (nur Admins). */
async function publishToStore(dir, buf, manifest, token) {
  const id = manifest.id, v = manifest.version, base = 'games/' + id + '/' + v + '/';
  const pkg = base + id + '-' + v + '.fsgame';
  await sb.upload(pkg, buf, 'application/zip', token);
  const imgs = {};
  for (const k of ['icon', 'banner', 'logo']) {
    if (!manifest[k]) continue;
    const f = path.join(dir, manifest[k]);
    imgs[k + '_path'] = await sb.upload(base + k + path.extname(f).toLowerCase(), fs.readFileSync(f), sb.MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', token);
  }
  const row = Object.assign({
    id, title: manifest.title, description: typeof manifest.description === 'string' ? { en: manifest.description } : manifest.description,
    author: manifest.author, version: v, license: manifest.license, age_rating: manifest.ageRating, graphics: manifest.graphics || null,
    tags: manifest.tags || [], languages: manifest.languages || [], achievements: (manifest.achievements || []).length,
    package_path: pkg, package_sha256: sha(buf), package_size: buf.length, status: 'approved', updated_at: new Date().toISOString(),
  }, imgs);
  await sb.rest('POST', 'fs_games?on_conflict=id', row, token, 'resolution=merge-duplicates,return=minimal');
  return row;
}

async function store(cmd, args) {
  if (cmd === 'signup') {
    if (!args[0] || !args[1]) throw new Error('Benutzung: signup <email> <passwort>');
    await sb.signup(args[0], args[1]); console.log('Konto angelegt. Bestätige die E-Mail, dann FS_EMAIL und FS_PASSWORD setzen.'); return 0;
  }
  const me = await sb.login();
  if (cmd === 'upload') {
    const dir = args[0]; if (!dir) throw new Error('Benutzung: upload <spiele-ordner>');
    const { manifest, buf } = packChecked(dir);
    const objPath = 'submissions/' + me.userId + '/' + manifest.id + '-' + manifest.version + '-' + Date.now() + '.fsgame';
    await sb.upload(objPath, buf, 'application/zip', me.token);
    const [row] = await sb.rest('POST', 'fs_submissions', { game_id: manifest.id, version: manifest.version, manifest, package_path: objPath, package_sha256: sha(buf), package_size: buf.length }, me.token, 'return=representation');
    console.log('\nEingereicht: ' + manifest.title + ' ' + manifest.version + '  (Einreichung ' + row.id + ')\nSobald es geprüft ist, erscheint es im FreeStation-Store.');
    return 0;
  }
  if (cmd === 'submissions') {
    const rows = await sb.rest('GET', 'fs_submissions?select=id,game_id,version,status,review_note,created_at&order=created_at.desc&limit=50', null, me.token);
    if (!rows.length) console.log('Keine Einreichungen.');
    rows.forEach((r) => console.log(r.id + '  ' + r.status.padEnd(9) + r.game_id + ' ' + r.version + (r.review_note ? '  (' + r.review_note + ')' : '')));
    return 0;
  }
  if (cmd === 'approve' || cmd === 'reject') {
    const id = args[0]; if (!id) throw new Error('Benutzung: ' + cmd + ' <einreichungs-id>');
    const [sub] = await sb.rest('GET', 'fs_submissions?select=*&id=eq.' + encodeURIComponent(id), null, me.token);
    if (!sub) throw new Error('Einreichung nicht gefunden (oder du bist kein Admin).');
    if (cmd === 'reject') { await sb.rest('PATCH', 'fs_submissions?id=eq.' + id, { status: 'rejected', review_note: args[1] || 'abgelehnt' }, me.token); console.log('Abgelehnt.'); return 0; }
    const buf = await sb.downloadPrivate(sub.package_path, me.token);
    if (sha(buf) !== sub.package_sha256) throw new Error('Prüfsumme der Einreichung stimmt nicht.');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-review-'));
    try {
      zipLib.readZip(buf, tmp);
      const r = validateGame(tmp); report(tmp, r);
      if (!r.ok) { await sb.rest('PATCH', 'fs_submissions?id=eq.' + id, { status: 'rejected', review_note: r.errors.join('; ').slice(0, 500) }, me.token); console.log('Abgelehnt: Prüfung nicht bestanden.'); return 1; }
      await publishToStore(tmp, buf, r.manifest, me.token);
      await sb.rest('PATCH', 'fs_submissions?id=eq.' + id, { status: 'approved' }, me.token);
      console.log('Freigegeben: ' + r.manifest.title + ' ' + r.manifest.version + ' ist jetzt im Store.');
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    return 0;
  }
  if (cmd === 'publish') {
    const dir = args[0]; if (!dir) throw new Error('Benutzung: publish <spiele-ordner>');
    const { manifest, buf } = packChecked(dir);
    await publishToStore(dir, buf, manifest, me.token);
    console.log('Veröffentlicht: ' + manifest.title + ' ' + manifest.version);
    return 0;
  }
  throw new Error('Unbekannter Befehl.');
}

function main(argv) {
  const [cmd, ...args] = argv; const rest = args;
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
  if (['signup', 'upload', 'submissions', 'approve', 'reject', 'publish'].includes(cmd)) {
    return store(cmd, rest).catch((e) => { console.error('Fehler: ' + e.message); return 1; });
  }
  console.error('Unbekannter Befehl. Benutze: validate | pack | signup | upload | submissions | approve | reject | publish');
  return 2;
}

if (require.main === module) Promise.resolve(main(process.argv.slice(2))).then((c) => process.exit(c));
module.exports = { writeZip, main, publishToStore, packChecked };
