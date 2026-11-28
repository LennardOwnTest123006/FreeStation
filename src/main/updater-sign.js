'use strict';
// Signatur von App-Updates (Ed25519). Ohne Electron-Abhängigkeit, damit auch tools/release.js es nutzen kann.
const crypto = require('crypto');
const cfg = require('../shared/store-config');
function signedMessage(version, sha256) { return Buffer.from('freestation-release:' + version + ':' + sha256, 'utf8'); }
function verifySignature(version, sha256, signatureB64) {
  try { return crypto.verify(null, signedMessage(version, sha256), cfg.releasePublicKey, Buffer.from(String(signatureB64), 'base64')); } catch (e) { return false; }
}
module.exports = { signedMessage, verifySignature };
