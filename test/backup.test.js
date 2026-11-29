'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const backup = require('../src/main/backup');

const base = () => ({
  saves: { 'pair-pop': { best: 12 }, 'tile-2048': { best: 4096 } }, achievements: { 'pair-pop': ['first-pair'] }, stats: { 'pair-pop': { plays: 3 } },
  saveTimes: { 'pair-pop': '2026-05-02T10:00:00Z', 'tile-2048': '2026-05-03T10:00:00Z' }, gameOpts: { 'pair-pop': { vibration: false } },
});

test('Sicherung: packen und wieder auspacken ergibt dasselbe, Datei ist klein', () => {
  const buf = backup.pack(base(), '1.1.4'); const b = backup.unpack(buf);
  assert.deepEqual(b.saves, base().saves); assert.deepEqual(b.achievements, base().achievements); assert.equal(b.v, 1);
  assert.ok(buf.length < 600, String(buf.length));
});
test('Wiederherstellen auf leerem PC bringt alles zurück', () => {
  const s = {}; const r = backup.merge(s, backup.unpack(backup.pack(base(), 'x')));
  assert.equal(r.ok, true); assert.equal(r.games, 2); assert.deepEqual(s.saves, base().saves); assert.deepEqual(s.gameOpts, base().gameOpts);
});
test('Der neuere Spielstand gewinnt, Erfolge werden vereinigt', () => {
  const s = { saves: { 'pair-pop': { best: 5 } }, saveTimes: { 'pair-pop': '2026-06-01T00:00:00Z' }, achievements: { 'pair-pop': ['win'] } };
  backup.merge(s, backup.unpack(backup.pack(base(), 'x')));
  assert.deepEqual(s.saves['pair-pop'], { best: 5 });                       // lokal neuer: bleibt
  assert.deepEqual([...s.achievements['pair-pop']].sort(), ['first-pair', 'win']);
  const s2 = { saves: { 'pair-pop': { best: 1 } }, saveTimes: { 'pair-pop': '2026-01-01T00:00:00Z' } };
  backup.merge(s2, backup.unpack(backup.pack(base(), 'x')));
  assert.deepEqual(s2.saves['pair-pop'], { best: 12 });                     // Sicherung neuer: gewinnt
});
test('Ungültige oder gefährliche Dateien werden abgelehnt', () => {
  assert.equal(backup.merge({}, { v: 2 }).ok, false);
  assert.equal(backup.merge({}, null).ok, false);
  const s = {}; backup.merge(s, { v: 1, saves: { '../evil': { a: 1 }, 'ok-game': { a: 1 } }, saveTimes: {} });
  assert.ok(!('../evil' in s.saves)); assert.ok('ok-game' in s.saves);
  assert.throws(() => backup.unpack(Buffer.from('kein gzip')));
});
