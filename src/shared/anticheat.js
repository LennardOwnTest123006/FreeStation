'use strict';
/**
 * Schutz vor Schummeln (reine Funktionen, ohne Electron, damit testbar).
 *
 * Ehrlich vorweg: FreeStation läuft auf dem PC des Spielers. Wer den Rechner und den Quellcode kontrolliert, kann nie zu 100 % ausgesperrt werden
 * (das gilt für jedes Programm ohne eigenen Server, der das Spiel mitrechnet). Die Schichten hier machen Schummeln deutlich schwerer und
 * halten unechte Werte aus der Weltrangliste fern:
 *   1. Nur Spiele aus dem Store (oder mitgeliefert) und unverändert (Prüfsumme der Dateien) zählen für die Weltrangliste.
 *   2. Punkte müssen zum Spiel passen (Grenzen, Punkte pro Sekunde, Mindest-Spielzeit); Punkte zählen nur, solange das Spiel wirklich läuft.
 *   3. Lokale Spielstände, Erfolge und Punkte sind mit einem geheimen Schlüssel signiert: Änderungen von außen (z. B. in der Datei) werden erkannt.
 *   4. Der Server prüft dieselben Grenzen noch einmal, begrenzt Sendungen und kann Geräte sperren.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Grenzen je Spiel: order (desc = mehr ist besser), min/max (mögliche Werte), perSecond (höchste Punkte pro Spielsekunde), minSeconds (so lange muss das Spiel laufen).
 * Gleiche Werte stehen auf dem Server (fs_games.lb_min/lb_max/lb_rate/lb_minsec).
 */
const LIMITS = {
  'tile-2048': { order: 'desc', min: 4, max: 3932156, perSecond: 2000, minSeconds: 15 },
  'hextris': { order: 'desc', min: 0, max: 1000000, perSecond: 800, minSeconds: 10 },
  'neon-snake': { order: 'desc', min: 1, max: 5000, perSecond: 3, minSeconds: 5 },
  'orbit-breaker': { order: 'desc', min: 10, max: 2000000, perSecond: 600, minSeconds: 10 },
  'pair-pop': { order: 'asc', min: 8, max: 400, perSecond: null, minSeconds: 8 },
  'prism-stack': { order: 'desc', min: 1, max: 5000, perSecond: 4, minSeconds: 5 },
  'vektor-run': { order: 'desc', min: 1, max: 1000000, perSecond: 500, minSeconds: 10 },
  'hop-isle': { order: 'desc', min: 100, max: 1000000, perSecond: 400, minSeconds: 10 },
};
const DEFAULT_LIMIT = { order: 'desc', min: 0, max: 1e9, perSecond: null, minSeconds: 5 };

/** Passt der Wert zum Spiel? seconds = so lange lief das Spiel in dieser Sitzung. */
function plausible(id, score, seconds) {
  const L = LIMITS[id] || DEFAULT_LIMIT;
  if (!Number.isFinite(score) || score < 0 || !Number.isInteger(Math.round(score))) return { ok: false, reason: 'range' };
  if (score < L.min || score > L.max) return { ok: false, reason: 'range' };
  if (!(seconds >= L.minSeconds)) return { ok: false, reason: 'too_fast' };
  if (L.perSecond && score / Math.max(1, seconds) > L.perSecond * 1.5) return { ok: false, reason: 'rate' };
  if (L.order === 'asc' && score * 0.2 > seconds) return { ok: false, reason: 'too_fast' }; // z. B. Züge: jeder Zug braucht Zeit
  return { ok: true };
}

/** Stabile JSON-Darstellung (Schlüssel sortiert), damit dieselben Daten immer dieselbe Signatur ergeben. */
function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
const hmac = (key, text) => crypto.createHmac('sha256', key).update(text).digest('hex');
const pick = (o, keys) => { const r = {}; for (const k of keys) r[k] = o[k] === undefined ? null : o[k]; return r; };
function safeEqual(a, b) { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); }

/** Prüfsumme eines Spiele-Ordners (Dateinamen und Inhalt, sortiert). */
function hashDir(dir) {
  const h = crypto.createHash('sha256'); const files = [];
  const walk = (d, rel) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name), r = rel ? rel + '/' + e.name : e.name; if (e.isDirectory()) walk(p, r); else if (e.isFile()) files.push([r, p]); } };
  walk(dir, '');
  files.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  for (const [r, p] of files) { h.update(r + '\0'); h.update(fs.readFileSync(p)); h.update('\0'); }
  return h.digest('hex');
}

module.exports = { LIMITS, plausible, canon, hmac, pick, safeEqual, hashDir };
