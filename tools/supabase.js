'use strict';
/**
 * Hilfe für die Werkzeuge: spricht mit der FreeStation-Server-Funktion (fs-api) im Supabase-Projekt "playloop".
 * Login mit FreeStation-Konto (Benutzername + Passwort, ohne E-Mail), Uploads über signierte Links.
 * Umgebungsvariablen: FS_USER, FS_PASSWORD.
 */
const cfg = require('../src/shared/store-config');
const FN = cfg.url + '/functions/v1/fs-api';
const H = { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey, 'Content-Type': 'application/json' };

async function api(action, payload) {
  const r = await fetch(FN, { method: 'POST', headers: H, body: JSON.stringify(Object.assign({ action }, payload || {})) });
  let j = {}; try { j = await r.json(); } catch (e) { /* leer */ }
  if (!j.ok) throw new Error(action + ': ' + (j.error || 'HTTP ' + r.status));
  return j;
}
async function login(username, password) {
  username = username || process.env.FS_USER; password = password || process.env.FS_PASSWORD;
  if (!username || !password) throw new Error('Bitte FS_USER und FS_PASSWORD setzen (dein FreeStation-Konto).');
  const r = await api('login', { username, password });
  return { token: r.token, account: r.account };
}
async function putSigned(signedUrl, buf, contentType) {
  const r = await fetch(signedUrl, { method: 'PUT', headers: { 'Content-Type': contentType, 'x-upsert': 'true' }, body: buf });
  if (!r.ok) throw new Error('Upload fehlgeschlagen (HTTP ' + r.status + '): ' + (await r.text()).slice(0, 200));
}
/** Admin: Datei nach games/… oder releases/… hochladen. */
async function adminUpload(token, objPath, buf, contentType) {
  const s = await api('admin_sign_upload', { token, path: objPath });
  await putSigned(s.signedUrl, buf, contentType); return objPath;
}
const MIME = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
module.exports = { cfg, api, login, putSigned, adminUpload, MIME };
