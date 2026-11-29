'use strict';
/**
 * FreeStation-Konto (Benutzername, Name, Passwort, ohne E-Mail) und Cloud-Spielstände.
 * Spricht nur mit der Server-Funktion fs-api. Das Passwort wird nie lokal gespeichert, nur ein Sitzungs-Token.
 */
const { net } = require('electron');
const cfg = require('../shared/store-config');

const FN = cfg.url + '/functions/v1/fs-api';
const HDR = { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey, 'Content-Type': 'application/json' };
// Häufige Aufrufe laufen als Datenbank-Funktionen (REST/RPC): im kostenlosen Tarif nicht begrenzt, schnell und ohne Server-Funktion.
// Anmelden, Registrieren, Passwort und Upload bleiben in der Server-Funktion (selten, braucht Geheimnisse).
const RPC = {
  presence: ['fs_presence', (p) => ({ p_token: p.token, p_game: p.game_id || null })],
  offline: ['fs_offline', (p) => ({ p_token: p.token })],
  saves_get: ['fs_saves_get', (p) => ({ p_token: p.token, p_since: p.since || null })],
  boot: ['fs_boot', (p) => ({ p_token: p.token, p_since: p.since || null, p_game: p.game || null })],
  lb_submit: ['fs_lb_submit', (p) => ({ p_device: p.device, p_name: p.name, p_entries: p.entries })],
  lb_top: ['fs_lb_top', (p) => ({ p_game: p.game })],
  lb_status: ['fs_lb_status', (p) => ({ p_device: p.device })],
  appeal_submit: ['fs_appeal_submit', (p) => ({ p_device: p.device, p_name: p.name, p_text: p.text })],
  appeals_list: ['fs_appeals_list', (p) => ({ p_token: p.token })],
  appeal_decide: ['fs_appeal_decide', (p) => ({ p_token: p.token, p_id: p.id, p_decision: p.decision, p_note: p.note || null })],
  mm_find: ['fs_mm_find', (p) => ({ p_device: p.device, p_game: p.game, p_offer: p.offer || null })],
  mm_offer: ['fs_mm_offer', (p) => ({ p_device: p.device, p_room: p.room, p_offer: p.offer })],
  mm_answer: ['fs_mm_answer', (p) => ({ p_device: p.device, p_room: p.room, p_answer: p.answer })],
  mm_poll: ['fs_mm_poll', (p) => ({ p_device: p.device, p_room: p.room })],
  mm_close: ['fs_mm_close', (p) => ({ p_device: p.device, p_room: p.room })],
  report_cheat: ['fs_report_cheat', (p) => ({ p_reporter: p.device, p_room: p.room, p_log: p.log })],
  online_people: ['fs_online_people', () => ({})],
  saves_put: ['fs_saves_put', (p) => ({ p_token: p.token, p_saves: p.saves || [] })],
  library_get: ['fs_library_get', (p) => ({ p_token: p.token })],
  library_put: ['fs_library_put', (p) => ({ p_token: p.token, p_games: p.games || [] })],
  score_submit: ['fs_score_submit', (p) => ({ p_token: p.token, p_game: p.game_id, p_score: p.score })],
  scores_top: ['fs_scores_top', (p) => ({ p_game: p.game_id, p_token: p.token || null })],
  sync_put: ['fs_sync_put', (p) => ({ p_id: p.id, p_wtok: p.wtok, p_blob: p.blob, p_device: p.device || null })],
  sync_get: ['fs_sync_get', (p) => ({ p_id: p.id, p_ver: p.ver == null ? null : p.ver, p_device: p.device || null })],
  sync_del: ['fs_sync_del', (p) => ({ p_id: p.id, p_wtok: p.wtok })],
  notifs: ['fs_notifs', (p) => ({ p_token: p.token })],
  notifs_read: ['fs_notifs_read', (p) => ({ p_token: p.token, p_ids: p.ids || null })],
};
/* Schutz für den Server und für den Spieler: Antwortet der Server nicht oder ist er überlastet (Zeitüberschreitung, 429, 5xx),
 * pausiert die App ihre Online-Aufrufe für 2 Minuten, bei weiteren Fehlern bis zu 6 Stunden (mit Zufallsanteil, damit nicht alle gleichzeitig zurückkommen).
 * Spielen, Store-Katalog und Updates (kommen vom CDN) sind davon nicht betroffen; Spielstände bleiben lokal und werden später hochgeladen. */
const HOT = new Set(['presence', 'offline', 'saves_get', 'saves_put', 'library_get', 'library_put', 'score_submit', 'scores_top', 'notifs', 'notifs_read', 'online_people', 'boot', 'lb_submit', 'lb_top', 'lb_status', 'sync_put', 'sync_get']);
const circuit = { until: 0, fails: 0 };
const noteFail = () => { circuit.fails++; const min = Math.min(360, 2 * 2 ** Math.min(circuit.fails - 1, 8)); circuit.until = Date.now() + min * 60000 * (0.8 + Math.random() * 0.4); };
const noteOk = () => { circuit.fails = 0; circuit.until = 0; };
async function call(url, body) {
  const r = await net.fetch(url, { method: 'POST', headers: HDR, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
  let j = {}; try { j = await r.json(); } catch (e) { /* keine Antwort */ }
  return { r, j };
}
async function api(action, payload) {
  payload = payload || {};
  const hot = HOT.has(action);
  if (hot && Date.now() < circuit.until) { const e = new Error('paused'); e.code = 'network'; throw e; }
  let res = null;
  try {
    if (RPC[action]) {
      const [fn, map] = RPC[action];
      res = await call(cfg.url + '/rest/v1/rpc/' + fn, map(payload));
      // Funktion fehlt (alter Stand): Ersatzweg über die Server-Funktion. Bei Überlastung (5xx/429) nicht nachladen.
      if (res.r.status === 404 || (res.j && res.j.code === 'PGRST202')) res = null;
    }
    if (!res) res = await call(FN, Object.assign({ action }, payload));
  } catch (e) { if (hot) noteFail(); const err = new Error(e.message); err.code = 'network'; throw err; }
  const { r, j } = res;
  if (hot) { if (r.status === 429 || r.status >= 500) noteFail(); else noteOk(); }
  if (!j.ok) { const err = new Error(j.error || ('HTTP ' + r.status)); err.code = j.error || 'network'; throw err; }
  if (!hot) noteOk();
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
