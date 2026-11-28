'use strict';
/**
 * FreeStation-Konto (Benutzername, Name, Passwort, ohne E-Mail) und Cloud-Spielstände.
 * Spricht nur mit der Server-Funktion fs-api. Das Passwort wird nie lokal gespeichert, nur ein Sitzungs-Token.
 */
const { net } = require('electron');
const cfg = require('../shared/store-config');

const FN = cfg.url + '/functions/v1/fs-api';
async function api(action, payload) {
  const r = await net.fetch(FN, { method: 'POST', headers: { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ action }, payload || {})) });
  let j = {}; try { j = await r.json(); } catch (e) { /* keine Antwort */ }
  if (!j.ok) { const err = new Error(j.error || ('HTTP ' + r.status)); err.code = j.error || 'network'; throw err; }
  return j;
}

/**
 * Lokale Daten (settings.saves / achievements / stats / saveTimes) mit der Cloud zusammenführen.
 * Regeln: Erfolge = Vereinigung; Spielstand und Statistik = der neuere gewinnt; Spielzeit nie kleiner.
 */
function mergeIntoLocal(s, cloudRows) {
  s.saves = s.saves || {}; s.achievements = s.achievements || {}; s.stats = s.stats || {}; s.saveTimes = s.saveTimes || {};
  for (const row of cloudRows) {
    const id = row.game_id, cloudAt = new Date(row.updated_at).getTime(), localAt = new Date(s.saveTimes[id] || 0).getTime();
    s.achievements[id] = [...new Set([...(s.achievements[id] || []), ...(row.achievements || [])])];
    if (cloudAt > localAt) {
      s.saves[id] = row.data || {};
      const ls = s.stats[id] || {}, cs = row.stats || {};
      s.stats[id] = { plays: Math.max(ls.plays || 0, cs.plays || 0), ms: Math.max(ls.ms || 0, cs.ms || 0), last: Math.max(ls.last || 0, cs.last || 0) };
      s.saveTimes[id] = new Date(cloudAt).toISOString();
    }
  }
  return s;
}
function collectLocal(s, onlyIds) {
  const ids = new Set([...Object.keys(s.saves || {}), ...Object.keys(s.achievements || {}), ...Object.keys(s.stats || {})]);
  const out = [];
  for (const id of ids) {
    if (onlyIds && !onlyIds.includes(id)) continue;
    if (s.gameOpts && s.gameOpts[id] && s.gameOpts[id].autosave === false) continue;
    out.push({ game_id: id, data: (s.saves || {})[id] || {}, achievements: (s.achievements || {})[id] || [], stats: (s.stats || {})[id] || {}, updated_at: (s.saveTimes || {})[id] || new Date(0).toISOString() });
  }
  return out;
}
module.exports = { api, mergeIntoLocal, collectLocal };
