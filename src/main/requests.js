'use strict';
/**
 * Anfragen zur Veröffentlichung (Spiele und Medien) im Store.
 *  - Jeder angemeldete Spieler kann ein Spiel oder Medium einreichen. Es geht an die Admins (Lenny) und wird dort geprüft.
 *  - Admins sehen die offenen Anfragen in den Einstellungen unter "Anfragen", prüfen sie automatisch (gleiche Regeln wie beim Einreichen:
 *    gratis, ohne Werbung, sicher entpackbar) und geben sie frei oder lehnen sie mit Grund ab.
 * Alles Große (Pakete) geht direkt in den Speicher, nie durch die Server-Funktion.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { net } = require('electron');
const account = require('./account');
const { validateGame } = require('../shared/validate-game');
const zipLib = require('../shared/zip');

const MAX_SUBMIT = 25 * 1024 * 1024; // klein halten: der Store-Speicher soll nie volllaufen
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const MIME = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

async function put(signedUrl, buf, type) {
  const r = await net.fetch(signedUrl, { method: 'PUT', headers: { 'Content-Type': type, 'x-upsert': 'true' }, body: buf });
  if (!r.ok) throw new Error('upload_failed');
}

/** Eigene Anfragen (Spieler) oder offene Anfragen (Admin). */
async function list(token) {
  const r = await account.api('submissions_list', { token, all: false });
  return (r.submissions || []).map((x) => ({ id: x.id, game_id: x.game_id, version: x.version, status: x.status, note: x.review_note || '', at: x.created_at, size: Number(x.package_size) || 0,
    title: (x.manifest && x.manifest.title) || x.game_id, author: (x.manifest && x.manifest.author) || '', category: (x.manifest && x.manifest.category) || 'game', sha: x.package_sha256 }));
}

/** Spiel/Medium aus einem Ordner prüfen, packen, hochladen und als Anfrage senden. */
async function submit(token, dir) {
  const r = validateGame(dir);
  if (!r.ok) return { ok: false, errors: r.errors };
  const buf = zipLib.writeZip(path.resolve(dir));
  if (buf.length > MAX_SUBMIT) return { ok: false, errors: ['tooBig'] };
  const m = r.manifest;
  const up = await account.api('dev_sign_upload', { token, game_id: m.id, version: m.version });
  await put(up.signedUrl, buf, 'application/zip');
  const res = await account.api('submit', { token, game_id: m.id, version: m.version, manifest: m, package_path: up.path, package_sha256: sha(buf), package_size: buf.length });
  return { ok: true, id: res.id, title: m.title, version: m.version, size: buf.length };
}

async function adminUpload(token, objPath, buf, type) {
  const s = await account.api('admin_sign_upload', { token, path: objPath });
  await put(s.signedUrl, buf, type); return objPath;
}

/** Admin: Anfrage freigeben (prüfen, im Store veröffentlichen) oder ablehnen. */
async function decide(token, id, decision, note) {
  if (decision === 'reject') { await account.api('admin_set_submission', { token, id, status: 'rejected', note: String(note || '').slice(0, 300) || 'rejected' }); return { ok: true }; }
  const all = await account.api('submissions_list', { token, all: true });
  const sub = (all.submissions || []).find((x) => x.id === id);
  if (!sub) return { ok: false, error: 'notFound' };
  const dl = await account.api('admin_download_url', { token, path: sub.package_path });
  const resp = await net.fetch(dl.signedUrl); if (!resp.ok) return { ok: false, error: 'download' };
  const buf = Buffer.from(await resp.arrayBuffer());
  if (sha(buf) !== sub.package_sha256) return { ok: false, error: 'checksum' };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-review-'));
  try {
    zipLib.readZip(buf, tmp);
    const v = validateGame(tmp);
    if (!v.ok) { await account.api('admin_set_submission', { token, id, status: 'rejected', note: v.errors.join('; ').slice(0, 300) }); return { ok: false, error: 'invalid', errors: v.errors }; }
    const man = v.manifest, base = 'games/' + man.id + '/' + man.version + '/';
    const pkg = await adminUpload(token, base + man.id + '-' + man.version + '.fsgame', buf, 'application/zip');
    const imgs = {};
    for (const k of ['icon', 'banner', 'logo']) {
      if (!man[k]) continue;
      const f = path.join(tmp, man[k]), ext = path.extname(f).toLowerCase();
      imgs[k + '_path'] = await adminUpload(token, base + k + ext, fs.readFileSync(f), MIME[ext] || 'application/octet-stream');
    }
    const game = Object.assign({
      id: man.id, title: man.title, description: typeof man.description === 'string' ? { en: man.description } : man.description,
      author: man.author, version: man.version, license: man.license, age_rating: man.ageRating, graphics: man.graphics || null,
      tags: man.tags || [], languages: man.languages || [], achievements: (man.achievements || []).length,
      package_path: pkg, package_sha256: sha(buf), package_size: buf.length, status: 'approved',
      leaderboard_order: man.leaderboard && man.leaderboard.order === 'asc' ? 'asc' : 'desc',
      platforms: man.platforms || ['desktop'], category: man.category === 'media' ? 'media' : 'game', controls: man.controls || [], source_url: man.source || null,
    }, imgs);
    await account.api('admin_upsert_game', { token, game });
    await account.api('admin_set_submission', { token, id, status: 'approved' });
    return { ok: true, title: man.title, version: man.version };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

/** Admin: eingereichtes Paket zum Ausprobieren holen (noch nichts veröffentlicht): Prüfsumme, entpacken, prüfen. Gibt { dir, manifest } zurück. */
async function fetchForReview(token, id, outDir) {
  const all = await account.api('submissions_list', { token, all: true });
  const sub = (all.submissions || []).find((x) => x.id === id);
  if (!sub) return { ok: false, error: 'notFound' };
  const dl = await account.api('admin_download_url', { token, path: sub.package_path });
  const resp = await net.fetch(dl.signedUrl); if (!resp.ok) return { ok: false, error: 'download' };
  const buf = Buffer.from(await resp.arrayBuffer());
  if (sha(buf) !== sub.package_sha256) return { ok: false, error: 'checksum' };
  fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
  try { zipLib.readZip(buf, outDir); } catch (e) { fs.rmSync(outDir, { recursive: true, force: true }); return { ok: false, error: 'zip' }; }
  const v = validateGame(outDir);
  if (!v.ok) { fs.rmSync(outDir, { recursive: true, force: true }); return { ok: false, error: 'invalid', errors: v.errors }; }
  return { ok: true, dir: outDir, manifest: v.manifest };
}
module.exports = { list, submit, decide, fetchForReview, MAX_SUBMIT };
