'use strict';
/** Kleine Supabase-Hilfe für die Werkzeuge (REST, Speicher, Login). Nur Node-Bordmittel. */
const cfg = require('../src/shared/store-config');

function headers(token, extra) {
  return Object.assign({ apikey: cfg.anonKey, Authorization: 'Bearer ' + (token || cfg.anonKey) }, extra || {});
}
async function check(r, what) {
  if (r.ok) return r;
  let body = ''; try { body = await r.text(); } catch (e) {}
  throw new Error(what + ' fehlgeschlagen (HTTP ' + r.status + '): ' + body.slice(0, 300));
}
/** Login mit E-Mail und Passwort (aus FS_EMAIL / FS_PASSWORD). Gibt { token, userId } zurück. */
async function login(email, password) {
  email = email || process.env.FS_EMAIL; password = password || process.env.FS_PASSWORD;
  if (!email || !password) throw new Error('Bitte FS_EMAIL und FS_PASSWORD setzen (dein FreeStation-Entwicklerkonto).');
  const r = await check(await fetch(cfg.url + '/auth/v1/token?grant_type=password', { method: 'POST', headers: headers(null, { 'Content-Type': 'application/json' }), body: JSON.stringify({ email, password }) }), 'Login');
  const j = await r.json(); return { token: j.access_token, userId: j.user.id, email: j.user.email };
}
async function signup(email, password) {
  const r = await check(await fetch(cfg.url + '/auth/v1/signup', { method: 'POST', headers: headers(null, { 'Content-Type': 'application/json' }), body: JSON.stringify({ email, password }) }), 'Registrierung');
  return r.json();
}
async function rest(method, query, body, token, prefer) {
  const r = await check(await fetch(cfg.url + '/rest/v1/' + query, { method, headers: headers(token, Object.assign({ 'Content-Type': 'application/json' }, prefer ? { Prefer: prefer } : {})), body: body ? JSON.stringify(body) : undefined }), 'Datenbank ' + method);
  const txt = await r.text(); return txt ? JSON.parse(txt) : null;
}
const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
async function upload(objPath, buf, contentType, token) {
  await check(await fetch(cfg.url + '/storage/v1/object/' + cfg.bucket + '/' + enc(objPath), { method: 'POST', headers: headers(token, { 'Content-Type': contentType, 'x-upsert': 'true', 'cache-control': 'max-age=300' }), body: buf }), 'Upload ' + objPath);
  return objPath;
}
async function downloadPrivate(objPath, token) {
  const r = await check(await fetch(cfg.url + '/storage/v1/object/authenticated/' + cfg.bucket + '/' + enc(objPath), { headers: headers(token) }), 'Download ' + objPath);
  return Buffer.from(await r.arrayBuffer());
}
const MIME = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
module.exports = { cfg, login, signup, rest, upload, downloadPrivate, MIME };
