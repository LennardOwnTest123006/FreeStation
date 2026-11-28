'use strict';
/**
 * FreeStation-Store: Spieleliste, Download, Prüfung und Installation.
 * Jede Datei wird dreifach geprüft: Größe und SHA-256 aus der Datenbank, sicheres Entpacken,
 * dann dieselbe Gratis-Prüfung wie beim Veröffentlichen (validateGame).
 */
const { net } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cfg = require('../shared/store-config');
const { readZip } = require('../shared/zip');
const { validateGame } = require('../shared/validate-game');

const HEADERS = { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey };
const publicUrl = (p) => `${cfg.url}/storage/v1/object/public/${cfg.bucket}/${p.split('/').map(encodeURIComponent).join('/')}`;

async function getJson(query) {
  const r = await net.fetch(cfg.url + '/rest/v1/' + query, { headers: HEADERS });
  if (!r.ok) throw new Error('Store antwortet nicht (HTTP ' + r.status + ')');
  return r.json();
}

/** Lädt eine Datei mit Fortschritt herunter und prüft Größe und SHA-256. */
async function fetchVerified(url, size, sha256, onProgress) {
  const r = await net.fetch(url);
  if (!r.ok) throw new Error('Download fehlgeschlagen (HTTP ' + r.status + ')');
  const reader = r.body.getReader(); const chunks = []; let got = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    got += value.length; if (got > size + 1024) throw new Error('Datei ist größer als angegeben');
    chunks.push(Buffer.from(value)); if (onProgress) onProgress(Math.min(1, got / size));
  }
  const buf = Buffer.concat(chunks);
  if (buf.length !== size) throw new Error('Datei unvollständig');
  const hash = crypto.createHash('sha256').update(buf).digest('hex');
  if (hash !== sha256) throw new Error('Prüfsumme falsch, Datei wurde verändert');
  return buf;
}

function rowToGame(r) {
  return {
    id: r.id, title: r.title, description: r.description, author: r.author, version: r.version, license: r.license,
    ageRating: r.age_rating, graphics: r.graphics, tags: r.tags || [], languages: r.languages || [], achievements: r.achievements,
    size: Number(r.package_size), downloads: Number(r.downloads), updatedAt: r.updated_at,
    platforms: r.platforms || ['desktop'], category: r.category === 'media' ? 'media' : 'game', controls: r.controls || [], sourceUrl: r.source_url || null,
    icon: r.icon_path ? publicUrl(r.icon_path) : null, banner: r.banner_path ? publicUrl(r.banner_path) : null, logo: r.logo_path ? publicUrl(r.logo_path) : null,
  };
}

async function catalog() {
  const rows = await getJson('fs_games?select=*&status=eq.approved&order=updated_at.desc');
  return rows.map(rowToGame);
}

/** Lädt ein Spiel, prüft es und installiert es nach gamesDir/<id>. Ersetzt eine ältere Version. */
async function install(id, gamesDir, tmpRoot, onProgress, opts) {
  opts = opts || {};
  const rows = await getJson('fs_games?select=*&status=eq.approved&id=eq.' + encodeURIComponent(id));
  const row = rows[0];
  if (!row) throw new Error('Spiel ist nicht im Store');
  const buf = await fetchVerified(publicUrl(row.package_path), Number(row.package_size), row.package_sha256, onProgress);
  fs.mkdirSync(tmpRoot, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(tmpRoot, id + '-'));
  try {
    readZip(buf, tmp);
    const v = validateGame(tmp);
    if (!v.ok) throw new Error('Spiel abgelehnt: ' + v.errors.join('; '));
    if (v.manifest.id !== row.id || v.manifest.version !== row.version) throw new Error('Paket passt nicht zum Store-Eintrag');
    // Virenscan vor dem Installieren. Bei einem Fund fragt FreeStation nach (Scanner können sich irren).
    if (opts.scan) {
      if (onProgress) onProgress(1, 'scan');
      const sc = await opts.scan(tmp);
      if (sc.result === 'threat' && !opts.force) { const e = new Error('threat'); e.code = 'threat'; e.threats = sc.threats || []; throw e; }
      opts.scanResult = sc.result;
    }
    fs.mkdirSync(gamesDir, { recursive: true });
    const target = path.join(gamesDir, id), backup = target + '.old-' + Date.now();
    if (fs.existsSync(target)) fs.renameSync(target, backup);
    try { fs.renameSync(tmp, target); } catch (e) { if (fs.existsSync(backup)) fs.renameSync(backup, target); throw e; }
    if (fs.existsSync(backup)) fs.rmSync(backup, { recursive: true, force: true });
  } finally { if (fs.existsSync(tmp)) fs.rmSync(tmp, { recursive: true, force: true }); }
  net.fetch(cfg.url + '/rest/v1/rpc/fs_count_download', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, HEADERS), body: JSON.stringify({ game: id }) }).catch(() => {});
  return row.version;
}

module.exports = { catalog, install, fetchVerified, getJson, publicUrl };
