'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { validateGame } = require('../src/shared/validate-game');

const GOOD = {
  id: 'test-game', title: 'Test', description: { en: 'A test game' }, version: '1.0.0', author: 'Me',
  entry: 'index.html', free: true, price: 0, license: 'MIT', assetsLicense: 'MIT', ageRating: 0, languages: ['en'],
};

function makeGame(overrides = {}, files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fsg-'));
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(Object.assign({}, GOOD, overrides)));
  fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><title>x</title>');
  fs.writeFileSync(path.join(dir, 'icon.svg'), '<svg xmlns="x"/>');
  for (const [n, c] of Object.entries(files)) fs.writeFileSync(path.join(dir, n), c);
  return dir;
}
const errs = (dir) => validateGame(dir).errors.join(' | ');

test('ein sauberes Gratis-Spiel wird angenommen', () => {
  const r = validateGame(makeGame());
  assert.equal(r.ok, true, r.errors.join(','));
});
test('alle mitgelieferten Spiele sind gültig', () => {
  const root = path.join(__dirname, '..', 'games');
  for (const e of fs.readdirSync(root)) {
    const r = validateGame(path.join(root, e));
    assert.equal(r.ok, true, e + ': ' + r.errors.join(','));
  }
});
test('Preis über 0 wird abgelehnt', () => { assert.match(errs(makeGame({ price: 1 })), /price/); });
test('free: false wird abgelehnt', () => { assert.match(errs(makeGame({ free: false })), /free/); });
test('Käufe im Spiel werden abgelehnt', () => { assert.match(errs(makeGame({ inAppPurchases: true })), /inAppPurchases/); });
test('Werbe-Flag wird abgelehnt', () => { assert.match(errs(makeGame({ ads: true })), /ads/); });
test('unbekannte Lizenz wird abgelehnt', () => { assert.match(errs(makeGame({ license: 'Proprietary' })), /license/); });
test('ungültige id wird abgelehnt', () => { assert.match(errs(makeGame({ id: '../evil' })), /id/); });
test('fehlende entry-Datei wird abgelehnt', () => { assert.match(errs(makeGame({ entry: 'nope.html' })), /entry/); });
test('.exe wird abgelehnt', () => { assert.match(errs(makeGame({}, { 'setup.exe': 'MZ' })), /setup\.exe/); });
test('unbekannte Dateitypen werden abgelehnt', () => { assert.match(errs(makeGame({}, { 'x.bin': '1' })), /x\.bin/); });
test('Werbe-Code wird erkannt', () => { assert.match(errs(makeGame({}, { 'a.js': 'window.adsbygoogle = []' })), /Werbung/); });
test('Tracking wird erkannt', () => { assert.match(errs(makeGame({}, { 'a.js': "gtag('config','x')" })), /Tracking/); });
test('Bezahl-Bausteine werden erkannt', () => { assert.match(errs(makeGame({}, { 'a.js': "load('https://js.stripe.com/v3')" })), /Bezahlung/); });
test('Internet-Zugriff wird abgelehnt', () => { assert.match(errs(makeGame({}, { 'a.js': "fetch('https://example.org/data')" })), /Internet/); });
test('externe Skripte im HTML werden abgelehnt', () => {
  assert.match(errs(makeGame({}, { 'index.html': '<script src="https://cdn.example/x.js"></script>' })), /Internet/);
});
test('übersetzter Titel wird abgelehnt (Name bleibt Name)', () => { assert.match(errs(makeGame({ title: { en: 'X', de: 'Y' } })), /title/); });
test('ungültige graphics-Angabe wird abgelehnt', () => { assert.match(errs(makeGame({ graphics: { api: 'webgl', dimensions: '3d' } })), /graphics/); });
test('gültige graphics-Angabe wird angenommen', () => { assert.equal(validateGame(makeGame({ graphics: { api: 'webgpu', dimensions: '2.5d' } })).ok, true); });
test('fehlendes Banner-Bild wird abgelehnt', () => { assert.match(errs(makeGame({ banner: 'banner.png' })), /banner/); });
test('Spiel-Übersetzungen werden geprüft', () => {
  const dir = makeGame();
  fs.mkdirSync(path.join(dir, 'locales'));
  fs.writeFileSync(path.join(dir, 'locales', 'de.json'), JSON.stringify({ jump: 'Springen' }));
  assert.equal(validateGame(dir).ok, true);
  fs.writeFileSync(path.join(dir, 'locales', 'fr.json'), JSON.stringify({ jump: 5 }));
  assert.match(errs(dir), /fr\.json/);
  fs.unlinkSync(path.join(dir, 'locales', 'fr.json'));
  fs.writeFileSync(path.join(dir, 'locales', 'deutsch.json'), '{}');
  assert.match(errs(dir), /Sprachcode/);
});
test('Erfolge werden geprüft', () => {
  assert.equal(validateGame(makeGame({ achievements: [{ id: 'first', name: { en: 'First' } }] })).ok, true);
  assert.match(errs(makeGame({ achievements: [{ id: 'Bad Id', name: 'X' }] })), /achievements/);
  assert.match(errs(makeGame({ achievements: [{ id: 'a', name: 'X' }, { id: 'a', name: 'Y' }] })), /doppelt/);
  assert.match(errs(makeGame({ achievements: [{ id: 'a' }] })), /name/);
});
test('fehlendes manifest wird abgelehnt', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fsg-'));
  assert.equal(validateGame(dir).ok, false);
});
