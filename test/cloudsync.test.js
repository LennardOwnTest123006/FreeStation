'use strict';
const test = require('node:test'); const assert = require('node:assert');
const cs = require('../src/main/cloudsync');
test('Sync-Code: Format, Normalisierung, Ableitung', () => {
  const c = cs.newCode(); assert.match(c, /^[0-9A-Z]{5}(-[0-9A-Z]{5}){3}$/); assert.ok(cs.valid(c));
  const a = cs.derive(c), b = cs.derive(c.toLowerCase().replace(/-/g, ' ')); assert.deepEqual(a, b);
  assert.notEqual(a.id, a.wtok.slice(0, 32)); assert.equal(a.id.length, 32);
  assert.ok(!cs.valid('abc')); assert.throws(() => cs.derive('xx'));
});
test('Verschlüsselung: Roundtrip, falscher Schlüssel und Manipulation scheitern', () => {
  const k = cs.derive(cs.newCode()).key, k2 = cs.derive(cs.newCode()).key, data = { v: 1, saves: { a: { x: 1 } } };
  const blob = cs.seal(data, k); assert.deepEqual(cs.open(blob, k), data);
  assert.throws(() => cs.open(blob, k2));
  const buf = Buffer.from(blob, 'base64'); buf[buf.length - 1] ^= 1; assert.throws(() => cs.open(buf.toString('base64'), k));
  assert.ok(!blob.includes('saves'));
});
