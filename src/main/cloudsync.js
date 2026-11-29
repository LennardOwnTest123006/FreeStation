'use strict';
/**
 * Cloud-Sync ohne Passwort-Konto: ein zufälliger Sync-Code (100 Bit) ersetzt Benutzername + Passwort.
 * Aus dem Code entstehen (nur auf dem Gerät) drei getrennte Werte: Kennung (id), Schreib-Token (wtok) und Schlüssel (key).
 * Der Server bekommt nur id, wtok und einen verschlüsselten Klumpen (AES-256-GCM, gepackt). Er kann ihn nicht lesen und nicht fälschen:
 * ohne den Code kann niemand lesen (verschlüsselt) oder schreiben (Token). Rein (ohne Electron), damit testbar.
 */
const crypto = require('crypto');
const zlib = require('zlib');
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford Base32: keine verwechselbaren Zeichen
const norm = (c) => String(c || '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');

function newCode() {
  const b = crypto.randomBytes(20); let out = '';
  for (let i = 0; i < 20; i++) out += ALPHA[b[i] & 31];
  return out.match(/.{5}/g).join('-');
}
const valid = (c) => { const n = norm(c); return n.length === 20 && [...n].every((ch) => ALPHA.includes(ch)); };
function derive(code) {
  const n = norm(code); if (!valid(n)) throw new Error('bad_code');
  const k = (info, len) => Buffer.from(crypto.hkdfSync('sha256', Buffer.from(n), Buffer.from('freestation-sync-v1'), Buffer.from(info), len));
  return { id: k('id', 16).toString('hex'), wtok: k('write', 32).toString('hex'), key: k('enc', 32) };
}
/** Gepackt + verschlüsselt → Base64 (iv 12 | tag 16 | Daten). */
function seal(obj, key) {
  const raw = zlib.gzipSync(Buffer.from(JSON.stringify(obj)), { level: 9 });
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv), ct = Buffer.concat([c.update(raw), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64');
}
function open(b64, key) {
  const buf = Buffer.from(String(b64), 'base64'); if (buf.length < 29) throw new Error('bad_blob');
  const d = crypto.createDecipheriv('aes-256-gcm', key, buf.subarray(0, 12)); d.setAuthTag(buf.subarray(12, 28));
  const raw = Buffer.concat([d.update(buf.subarray(28)), d.final()]);
  return JSON.parse(zlib.gunzipSync(raw, { maxOutputLength: 8 * 1024 * 1024 }).toString('utf8'));
}
module.exports = { newCode, valid, norm, derive, seal, open };
