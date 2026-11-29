'use strict';
/**
 * Selbst-Update für FreeStation über den Store-Server.
 * Geladen wird nur das App-Paket (app.asar, wenige MB), nicht der ganze Installer.
 * Jedes Update muss mit dem FreeStation-Release-Schlüssel (Ed25519) signiert sein, sonst wird es verworfen.
 * src/boot.js startet beim nächsten Programmstart die neue Version; startet sie zweimal nicht, geht es zurück.
 */
const ofs = require('original-fs'); // .asar-Dateien als normale Dateien schreiben
const path = require('path');
const semver = require('../shared/semver');
const store = require('./store');

const { signedMessage, verifySignature } = require('./updater-sign');

async function latest() {
  let rows = await store.cdnJson('releases.json');
  if (!rows || !rows.length) rows = await store.getJson('fs_releases?select=*&published=eq.true&order=created_at.desc&limit=20');
  rows = rows.filter((r) => r.published !== false);
  return rows.sort((a, b) => semver.cmp(b.version, a.version))[0] || null;
}

async function check(current) {
  const rel = await latest();
  if (!rel || !semver.gt(rel.version, current)) return { available: false, latest: rel ? rel.version : current };
  if (!verifySignature(rel.version, rel.sha256, rel.signature)) return { available: false, latest: rel.version, error: 'signature' };
  return { available: true, version: rel.version, notes: rel.notes || {}, size: Number(rel.size) };
}

async function download(current, updatesDir, onProgress) {
  const rel = await latest();
  if (!rel || !semver.gt(rel.version, current)) return { ok: false, error: 'none' };
  if (!verifySignature(rel.version, rel.sha256, rel.signature)) return { ok: false, error: 'signature' };
  const buf = await store.fetchVerifiedAny(store.urlsFor(rel.asar_path), Number(rel.size), rel.sha256, onProgress);
  ofs.mkdirSync(updatesDir, { recursive: true });
  const file = 'app-' + rel.version + '.asar', tmp = path.join(updatesDir, file + '.download');
  ofs.writeFileSync(tmp, buf); ofs.renameSync(tmp, path.join(updatesDir, file));
  ofs.writeFileSync(path.join(updatesDir, 'current.json'), JSON.stringify({ version: rel.version, file, sha256: rel.sha256, signature: rel.signature, tries: 0, confirmed: false }));
  for (const f of ofs.readdirSync(updatesDir)) if (/^app-.*\.asar$/.test(f) && f !== file) try { ofs.unlinkSync(path.join(updatesDir, f)); } catch (e) {}
  return { ok: true, version: rel.version };
}

/** Die neue Version ist gestartet und zeigt ein Fenster: als gut markieren. */
function confirm(updatesDir, running) {
  try {
    const f = path.join(updatesDir, 'current.json'); const cur = JSON.parse(ofs.readFileSync(f, 'utf8'));
    if (cur.version === running && !cur.confirmed) { cur.confirmed = true; ofs.writeFileSync(f, JSON.stringify(cur)); }
  } catch (e) { /* kein Update aktiv */ }
}

module.exports = { check, download, confirm, verifySignature, signedMessage };
