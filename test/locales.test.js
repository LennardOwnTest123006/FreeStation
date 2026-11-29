'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { locales, resolveLang, t, isRtl } = require('../src/shared/locales');

test('mindestens 40 Sprachen sind vorhanden', () => { assert.ok(Object.keys(locales).length >= 40, String(Object.keys(locales).length)); });

test('jede Sprache hat alle Schlüssel und keine leeren Texte', () => {
  const keys = Object.keys(locales.en);
  // Neuere Texte (part8) gibt es zunächst nur auf Englisch und Deutsch; andere Sprachen nutzen automatisch Englisch (siehe t()).
  const newer = new Set(Object.keys(require('../src/shared/locales/part8').en));
  for (const [code, l] of Object.entries(locales)) {
    for (const k of keys) if (!newer.has(k) || code === 'en' || code === 'de') assert.ok(typeof l[k] === 'string' && l[k].trim(), `${code}: "${k}" fehlt oder ist leer`);
    for (const k of Object.keys(l)) assert.ok(keys.includes(k), `${code}: unbekannter Schlüssel "${k}"`);
  }
});

test('übersetzte Sprachen sind wirklich übersetzt (nicht nur Englisch kopiert)', () => {
  for (const [code, l] of Object.entries(locales)) {
    if (code === 'en') continue;
    assert.notEqual(l.tagline, locales.en.tagline, code + ' tagline ist Englisch');
    assert.notEqual(l.library, locales.en.library, code + ' library ist Englisch');
  }
});

test('Sprachcodes werden passend aufgelöst', () => {
  assert.equal(resolveLang('de-AT'), 'de');
  assert.equal(resolveLang('zh-Hant-TW'), 'zh-TW');
  assert.equal(resolveLang('zh'), 'zh-CN');
  assert.equal(resolveLang('no'), 'nb');
  assert.equal(resolveLang('tl'), 'fil');
  assert.equal(resolveLang('xx'), 'en');
  assert.equal(resolveLang(''), 'en');
});

test('fehlende Schlüssel fallen auf Englisch zurück', () => {
  assert.equal(t('de', 'library'), 'Bibliothek');
  assert.equal(t('xx', 'library'), 'Library');
  assert.equal(t('de', 'gibtEsNicht'), 'gibtEsNicht');
});

test('Rechts-nach-links-Sprachen sind markiert', () => {
  for (const c of ['ar', 'he', 'fa', 'ur']) assert.equal(isRtl(c), true, c);
  assert.equal(isRtl('de'), false);
});

test('SDK und GPU-Bibliothek in jedem Spiel sind identisch mit sdk/', () => {
  const root = path.join(__dirname, '..', 'games');
  for (const f of ['fs-sdk.js', 'fs-gpu.js']) {
    const master = fs.readFileSync(path.join(__dirname, '..', 'sdk', f), 'utf8');
    for (const g of fs.readdirSync(root)) assert.equal(fs.readFileSync(path.join(root, g, f), 'utf8'), master, g + '/' + f);
  }
});

test('Spieltitel sind Namen und werden nie übersetzt', () => {
  const root = path.join(__dirname, '..', 'games');
  for (const g of fs.readdirSync(root)) assert.equal(typeof JSON.parse(fs.readFileSync(path.join(root, g, 'manifest.json'), 'utf8')).title, 'string', g);
});

test('jedes Spiel nutzt WebGPU und hat Cover, Banner und Logo', () => {
  const root = path.join(__dirname, '..', 'games');
  for (const g of fs.readdirSync(root)) {
    const m = JSON.parse(fs.readFileSync(path.join(root, g, 'manifest.json'), 'utf8'));
    assert.equal(m.graphics.api, 'webgpu', g);
    for (const k of ['icon', 'banner', 'logo']) assert.ok(fs.existsSync(path.join(root, g, m[k])), g + ' ' + k);
    assert.ok(!/getContext\(['"]webgl/.test(fs.readFileSync(path.join(root, g, 'game.js'), 'utf8')), g + ' nutzt WebGL');
  }
});

test('alle Sprachen haben die Spiel-Standardtexte', () => {
  const { GAME_KEYS } = require('../src/shared/locales');
  for (const [code, l] of Object.entries(locales)) for (const k of GAME_KEYS) assert.ok(l[k], code + ' ' + k);
});

test('jedes Spiel nutzt Vibration und hat Erfolge, die es auch freischalten kann', () => {
  const root = path.join(__dirname, '..', 'games');
  for (const g of fs.readdirSync(root)) {
    const m = JSON.parse(fs.readFileSync(path.join(root, g, 'manifest.json'), 'utf8'));
    const code = fs.readFileSync(path.join(root, g, 'game.js'), 'utf8');
    assert.ok(/FS\.rumble\(/.test(code), g + ' ohne Vibration');
    assert.ok(m.achievements.length >= 3, g + ' Erfolge');
    for (const a of m.achievements) assert.ok(code.includes("FS.award('" + a.id + "')"), g + ': ' + a.id + ' wird nie freigeschaltet');
  }
});

test('das Logo in der App ist identisch mit logo.svg', () => {
  const a = fs.readFileSync(path.join(__dirname, '..', 'logo.svg'), 'utf8');
  const b = fs.readFileSync(path.join(__dirname, '..', 'src', 'renderer', 'assets', 'logo.svg'), 'utf8');
  assert.equal(a, b);
});
