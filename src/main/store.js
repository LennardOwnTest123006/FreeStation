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
const ac = require('../shared/anticheat');

const HEADERS = { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey };
const publicUrl = (p) => `${cfg.url}/storage/v1/object/public/${cfg.bucket}/${p.split('/').map(encodeURIComponent).join('/')}`;

const CDN = cfg.cdn || [];
let cdnBase = CDN[0]; // das CDN, das zuletzt geantwortet hat (Bilder kommen von demselben)
const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');
/** Alle Adressen für eine Datei im Store: zuerst die kostenlosen CDNs, zuletzt der Store-Server. */
const urlsFor = (p) => CDN.map((b) => b + '/' + encPath(p)).concat(publicUrl(p));
/** Kleine JSON-Datei (Katalog, Updates) von den CDNs holen; null, wenn keins antwortet. */
async function cdnJson(name) {
  for (const b of CDN) {
    try { const r = await net.fetch(b + '/' + name, { signal: AbortSignal.timeout(8000) }); if (r.ok) { const j = await r.json(); if (Array.isArray(j)) { cdnBase = b; return j; } } } catch (e) { /* nächstes CDN */ }
  }
  return null;
}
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

function rowToGame(r, viaCdn) {
  const pu = viaCdn && cdnBase ? (p) => cdnBase + '/' + encPath(p) : publicUrl;
  return {
    id: r.id, title: r.title, description: r.description, author: r.author, version: r.version, license: r.license,
    ageRating: r.age_rating, graphics: r.graphics, tags: r.tags || [], languages: r.languages || [], achievements: r.achievements,
    size: Number(r.package_size), downloads: Number(r.downloads), updatedAt: r.updated_at,
    platforms: r.platforms || ['desktop'], category: r.category === 'media' ? 'media' : 'game', controls: r.controls || [], sourceUrl: r.source_url || null,
    icon: r.icon_path ? pu(r.icon_path) : null, banner: r.banner_path ? pu(r.banner_path) : null, logo: r.logo_path ? pu(r.logo_path) : null,
  };
}

/** Probiert mehrere Adressen nacheinander; die Prüfsumme gilt für jede, ein verändertes Paket wird also nie genommen. */
async function fetchVerifiedAny(urls, size, sha256, onProgress) {
  let last = null;
  for (const u of urls) { try { return await fetchVerified(u, size, sha256, onProgress); } catch (e) { last = e; } }
  throw last || new Error('Download fehlgeschlagen');
}

async function catalog() {
  const cdn = await cdnJson('catalog.json');
  if (cdn && cdn.length) {
    const byId = new Map(cdn.filter((r) => r.status === 'approved' || !r.status).map((r) => [r.id, rowToGame(r, true)]));
    // Ganz Neues (seit dem letzten Spiegeln) kommt direkt vom Server: winzige Abfrage, meist leer. So erscheint ein freigegebenes Spiel sofort.
    try {
      const newest = cdn.reduce((m, r) => (r.updated_at && r.updated_at > m ? r.updated_at : m), '');
      if (newest) for (const r of await getJson('fs_games?select=*&status=eq.approved&updated_at=gt.' + encodeURIComponent(newest))) byId.set(r.id, rowToGame(r, false));
    } catch (e) { /* Server pausiert oder offline: der gespiegelte Katalog reicht */ }
    return [...byId.values()].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  }
  const rows = await getJson('fs_games?select=*&status=eq.approved&order=updated_at.desc');
  return rows.map((r) => rowToGame(r, false));
}

/** Lädt ein Spiel, prüft es und installiert es nach gamesDir/<id>. Ersetzt eine ältere Version. */
async function install(id, gamesDir, tmpRoot, onProgress, opts) {
  opts = opts || {};
  let row = null;
  try { row = (await getJson('fs_games?select=*&status=eq.approved&id=eq.' + encodeURIComponent(id)))[0]; } catch (e) { /* Server nicht erreichbar: Katalog vom CDN */ }
  if (!row) { const cdn = await cdnJson('catalog.json'); row = cdn ? cdn.find((r) => r.id === id && (r.status === 'approved' || !r.status)) : null; }
  if (!row) throw new Error('Spiel ist nicht im Store');
  const buf = await fetchVerifiedAny(urlsFor(row.package_path), Number(row.package_size), row.package_sha256, onProgress);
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
    // Prüfsumme der geprüften Dateien merken: später erkennt FreeStation, ob jemand das Spiel verändert hat (zählt dann nicht für die Weltrangliste)
    try { const vdir = path.join(path.dirname(gamesDir), 'verified'); fs.mkdirSync(vdir, { recursive: true }); fs.writeFileSync(path.join(vdir, id + '.json'), JSON.stringify({ version: row.version, hash: ac.hashDir(target), at: new Date().toISOString() })); } catch (e) { /* dann zählt das Spiel nicht für die Rangliste */ }
  } finally { if (fs.existsSync(tmp)) fs.rmSync(tmp, { recursive: true, force: true }); }
  net.fetch(cfg.url + '/rest/v1/rpc/fs_count_download', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, HEADERS), body: JSON.stringify({ game: id }) }).catch(() => {});
  return row.version;
}

module.exports = { catalog, install, fetchVerified, fetchVerifiedAny, getJson, publicUrl, urlsFor, cdnJson };
