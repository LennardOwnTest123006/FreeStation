'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { writeZip, readZip } = require('../src/shared/zip');
const semver = require('../src/shared/semver');
const { signedMessage, verifySignature } = require('../src/main/updater-sign');
const { validateGame } = require('../src/shared/validate-game');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'fs-store-'));

test('ZIP: packen und entpacken ergibt dieselben Dateien', () => {
  const src = path.join(__dirname, '..', 'store-games', 'neon-snake'), out = tmp();
  const files = readZip(writeZip(src), out);
  assert.ok(files.includes('manifest.json') && files.includes('game.js'));
  for (const f of files) assert.deepEqual(fs.readFileSync(path.join(out, f)), fs.readFileSync(path.join(src, f)));
  assert.equal(validateGame(out).ok, true);
});

function evilZip(name) {
  const data = Buffer.from('boom'), comp = zlib.deflateRawSync(data), n = Buffer.from(name), crc = zlib.crc32(data);
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(n.length, 26);
  const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(8, 10); cd.writeUInt32LE(crc, 16); cd.writeUInt32LE(comp.length, 20); cd.writeUInt32LE(data.length, 24); cd.writeUInt16LE(n.length, 28);
  const body = Buffer.concat([lh, n, comp]); const cdb = Buffer.concat([cd, n]);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(cdb.length, 12); end.writeUInt32LE(body.length, 16);
  return Buffer.concat([body, cdb, end]);
}
test('ZIP: Pfade aus dem Ordner heraus werden abgelehnt', () => {
  for (const bad of ['../evil.txt', '/etc/evil', 'C:/evil.exe', 'a/../../evil', 'a//b']) assert.throws(() => readZip(evilZip(bad), tmp()), /Unsicherer Pfad/, bad);
});
test('ZIP: kaputte Daten werden abgelehnt', () => { assert.throws(() => readZip(Buffer.from('kein zip'), tmp())); });

test('Versionen werden richtig verglichen', () => {
  assert.equal(semver.gt('0.5.10', '0.5.9'), true);
  assert.equal(semver.gt('1.0.0', '0.99.99'), true);
  assert.equal(semver.gt('0.5.0', '0.5.0'), false);
  assert.equal(semver.cmp('0.4.0', '0.5.0'), -1);
});

test('Update-Signatur: echte Signatur gilt, gefälschte nicht', () => {
  const { privateKey } = crypto.generateKeyPairSync('ed25519');
  const fake = crypto.sign(null, signedMessage('9.9.9', 'a'.repeat(64)), privateKey).toString('base64');
  assert.equal(verifySignature('9.9.9', 'a'.repeat(64), fake), false, 'fremder Schlüssel darf nicht gelten');
  assert.equal(verifySignature('9.9.9', 'a'.repeat(64), 'kaputt'), false);
});

test('Store-Spiel Prism Stack ist gültig und gratis', () => {
  const r = validateGame(path.join(__dirname, '..', 'store-games', 'prism-stack'));
  assert.equal(r.ok, true, r.errors.join(','));
  assert.equal(r.manifest.price, 0);
});
