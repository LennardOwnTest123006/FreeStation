'use strict';
const test = require('node:test'); const assert = require('node:assert');
const fs = require('fs'); const os = require('os'); const path = require('path');
const mods = require('../src/main/mods');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'fs-mods-'));
test('Mods: gültig, ungültig, kein Pfad nach außen', () => {
  const root = tmp(); const mk = (id, j, files) => { const d = path.join(root, id); fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'mod.json'), JSON.stringify(j)); for (const [n, c] of Object.entries(files || {})) fs.writeFileSync(path.join(d, n), c); };
  mk('gut', { name: 'Gut', background: 'bg.png', accent: '#FF8A1F', dim: 0.3 }, { 'bg.png': 'x' });
  mk('pfad', { name: 'Pfad', background: '../x.png' }, {});
  mk('farbe', { name: 'Farbe', accent: 'rot' }, {});
  mk('name', { background: 'bg.png' }, { 'bg.png': 'x' });
  mk('exe', { name: 'Exe', background: 'bad.exe' }, { 'bad.exe': 'x' });
  const l = mods.list(root); assert.deepEqual(l.map((m) => m.id), ['gut']); assert.equal(l[0].accent, '#ff8a1f'); assert.equal(l[0].dim, 0.3);
});
test('Mods: Hintergrund aus Bild anlegen, Nicht-Bild abgelehnt', () => {
  const root = tmp(), img = path.join(tmp(), 'foto.jpg'); fs.writeFileSync(img, 'x');
  const r = mods.createBackground(root, img, 'Foto'); assert.ok(r.ok); assert.equal(mods.list(root).length, 1);
  assert.equal(mods.createBackground(root, path.join(root, 'a.exe'), 'x').ok, false);
});
