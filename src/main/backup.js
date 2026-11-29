'use strict';
/**
 * Lokale Sicherung: Spielstände, Erfolge, Statistik und Spieloptionen in EINER kleinen, gepackten Datei (.fsbackup = gzip-JSON).
 * Rein (ohne Electron), damit testbar. Zusammenführen: der neuere Spielstand gewinnt, Erfolge werden vereinigt.
 */
const zlib = require('zlib');
const GAME_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);

function data(s, version) { return { v: 1, at: new Date().toISOString(), app: version, saves: s.saves || {}, achievements: s.achievements || {}, stats: s.stats || {}, saveTimes: s.saveTimes || {}, gameOpts: s.gameOpts || {}, profile: s.profile || null }; }
const pack = (s, version) => zlib.gzipSync(Buffer.from(JSON.stringify(data(s, version))), { level: 9 });
const unpack = (buf) => JSON.parse(zlib.gunzipSync(buf, { maxOutputLength: 32 * 1024 * 1024 }).toString('utf8'));

/** Spielstände aus b in die Einstellungen s übernehmen. Gibt { ok, games } zurück. */
function merge(s, b) {
  if (!b || b.v !== 1 || !isObj(b.saves) || !isObj(b.saveTimes)) return { ok: false, error: 'invalid' };
  s.saves = s.saves || {}; s.achievements = s.achievements || {}; s.stats = s.stats || {}; s.saveTimes = s.saveTimes || {}; s.gameOpts = s.gameOpts || {};
  let games = 0;
  const ids = new Set([...Object.keys(b.saves), ...Object.keys(b.achievements || {}), ...Object.keys(b.stats || {})]);
  for (const id of ids) {
    if (!GAME_RE.test(id)) continue;
    const bt = new Date((b.saveTimes || {})[id] || 0).getTime(), lt = new Date(s.saveTimes[id] || 0).getTime();
    if (!(id in s.saves) || bt > lt) {
      if (isObj(b.saves[id])) s.saves[id] = b.saves[id];
      if (isObj((b.stats || {})[id])) s.stats[id] = b.stats[id];
      if (bt) s.saveTimes[id] = new Date(bt).toISOString();
      games++;
    }
    const ach = Array.isArray((b.achievements || {})[id]) ? b.achievements[id].filter((x) => typeof x === 'string' && x.length <= 32).slice(0, 50) : [];
    if (ach.length) s.achievements[id] = [...new Set([...(s.achievements[id] || []), ...ach])];
  }
  for (const [id, o] of Object.entries(b.gameOpts || {})) if (GAME_RE.test(id) && isObj(o) && !s.gameOpts[id]) s.gameOpts[id] = o;
  return { ok: true, games };
}
module.exports = { data, pack, unpack, merge };
