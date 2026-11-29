'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'); const os = require('os'); const path = require('path');
const ac = require('../src/shared/anticheat');

test('Punkte: passende Werte gehen durch, unmögliche nicht', () => {
  assert.ok(ac.plausible('tile-2048', 5000, 120).ok);
  assert.equal(ac.plausible('tile-2048', 99999999, 600).reason, 'range');   // über dem Höchstwert
  assert.equal(ac.plausible('tile-2048', 50000, 3).reason, 'too_fast');     // zu kurz gespielt
  assert.equal(ac.plausible('tile-2048', 3000000, 60).reason, 'rate');      // zu viele Punkte pro Sekunde
  assert.equal(ac.plausible('neon-snake', 3000, 40).reason, 'rate');        // 3000 Orbs in 40 s
  assert.ok(ac.plausible('neon-snake', 60, 60).ok);
  assert.equal(ac.plausible('x', -5, 60).reason, 'range'); assert.equal(ac.plausible('x', NaN, 60).reason, 'range');
});
test('Züge (weniger ist besser): Mindestzahl und Mindestzeit', () => {
  assert.ok(ac.plausible('pair-pop', 14, 60).ok);
  assert.equal(ac.plausible('pair-pop', 3, 60).reason, 'range');            // weniger als 8 Züge gibt es nicht
  assert.equal(ac.plausible('pair-pop', 40, 5).reason, 'too_fast');         // 40 Züge in 5 s
});
test('Signatur: gleiche Daten gleiche Signatur, jede Änderung wird erkannt', () => {
  const data = { saves: { a: { best: 5, z: 1 } }, localScores: { a: [{ score: 5, v: true }] } };
  const keys = ['saves', 'localScores', 'achievements'];
  const sig = ac.hmac('geheim', ac.canon(ac.pick(data, keys)));
  const same = { localScores: { a: [{ v: true, score: 5 }] }, saves: { a: { z: 1, best: 5 } } };       // andere Reihenfolge
  assert.ok(ac.safeEqual(sig, ac.hmac('geheim', ac.canon(ac.pick(same, keys)))));
  const cheat = JSON.parse(JSON.stringify(data)); cheat.saves.a.best = 999999;
  assert.ok(!ac.safeEqual(sig, ac.hmac('geheim', ac.canon(ac.pick(cheat, keys)))));
  assert.ok(!ac.safeEqual(sig, ac.hmac('anderer-schluessel', ac.canon(ac.pick(data, keys)))));
});
test('Spiele-Prüfsumme erkennt jede Änderung an den Dateien', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-ac-')); fs.mkdirSync(path.join(dir, 'sub'));
  fs.writeFileSync(path.join(dir, 'game.js'), 'var score = 0;'); fs.writeFileSync(path.join(dir, 'sub', 'a.txt'), 'x');
  const h = ac.hashDir(dir); assert.equal(ac.hashDir(dir), h);
  fs.writeFileSync(path.join(dir, 'game.js'), 'var score = 999999;'); assert.notEqual(ac.hashDir(dir), h);       // Code verändert
  fs.writeFileSync(path.join(dir, 'game.js'), 'var score = 0;'); assert.equal(ac.hashDir(dir), h);              // zurück: wieder gleich
  fs.writeFileSync(path.join(dir, 'extra.js'), 'cheat()'); assert.notEqual(ac.hashDir(dir), h);                  // neue Datei
  fs.rmSync(dir, { recursive: true, force: true });
});
