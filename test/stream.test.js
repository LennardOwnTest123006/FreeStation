'use strict';
const test = require('node:test'); const assert = require('node:assert');
const s = require('../src/main/stream');
test('Streaming: Host und Programmname werden geprüft', () => {
  assert.ok(s.validHost('192.168.1.20')); assert.ok(s.validHost('gaming-pc.local')); assert.ok(s.validHost('fe80::1'));
  assert.equal(s.validHost('a b'), false); assert.equal(s.validHost('x;rm -rf'), false); assert.equal(s.validHost(''), false);
  assert.ok(s.validApp('Steam Big Picture')); assert.equal(s.validApp('a\nb'), false); assert.equal(s.validApp('x'.repeat(81)), false);
});
test('Streaming: Programmliste und PIN lesen', () => {
  const out = 'Searching for host...\nConnecting to 192.168.1.20\nDesktop\nSteam Big Picture\n[info] done\nDesktop\n';
  assert.deepEqual(s.parseList(out), ['Desktop', 'Steam Big Picture']);
  assert.equal(s.parsePin('Please enter the following PIN on the target PC: 4821'), '4821'); assert.equal(s.parsePin('nothing'), null);
});
