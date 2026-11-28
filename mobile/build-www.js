#!/usr/bin/env node
'use strict';
/**
 * Baut mobile/www für die Android-App (Capacitor) aus der Windows-Oberfläche:
 *   src/renderer (unverändert) + fsapi-mobile.js (Brücke) + data.js (Texte, Anleitungen, Impressum, mitgeliefertes Spiel).
 *   node mobile/build-www.js
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'www');
const { locales, GAME_KEYS } = require('../src/shared/locales');
const guides = require('../src/shared/guides');
const cfg = require('../src/shared/store-config');
const { validateGame } = require('../src/shared/validate-game');
const version = require('../package.json').version;

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(ROOT, 'src', 'renderer'), OUT, { recursive: true });

// Spiele dürfen auch am Handy nicht ins Internet: eigene CSP in jede HTML-Datei der Spiele.
const GAME_META = '<meta http-equiv="Content-Security-Policy" content="default-src \'self\' data: blob:; script-src \'self\' \'unsafe-inline\' \'wasm-unsafe-eval\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob:; media-src \'self\' data: blob:; font-src \'self\' data:; connect-src \'self\' data: blob:; frame-src \'none\'; form-action \'none\'">';
function injectCsp(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) injectCsp(p);
    else if (/\.html?$/i.test(e.name)) { const s = fs.readFileSync(p, 'utf8'); if (!s.includes('Content-Security-Policy')) fs.writeFileSync(p, s.replace(/<head([^>]*)>/i, (m) => m + GAME_META)); }
  }
}
const bundled = [];
for (const id of fs.readdirSync(path.join(ROOT, 'games'))) {
  const dir = path.join(ROOT, 'games', id), r = validateGame(dir);
  if (!r.ok) { console.warn('übersprungen:', id, r.errors); continue; }
  fs.cpSync(dir, path.join(OUT, 'games', id), { recursive: true });
  injectCsp(path.join(OUT, 'games', id));
  const ld = path.join(dir, 'locales');
  bundled.push({ manifest: r.manifest, locales: fs.existsSync(ld) ? fs.readdirSync(ld).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [] });
}
const data = { version, locales, gameKeys: GAME_KEYS, guides, legal: fs.readFileSync(path.join(ROOT, 'LEGAL.md'), 'utf8'), bundled, store: { url: cfg.url, anonKey: cfg.anonKey, bucket: cfg.bucket } };
fs.writeFileSync(path.join(OUT, 'data.js'), 'window.FS_DATA = ' + JSON.stringify(data) + ';\n');
fs.copyFileSync(path.join(__dirname, 'fsapi-mobile.js'), path.join(OUT, 'fsapi-mobile.js'));
fs.copyFileSync(path.join(__dirname, 'game-csp.js'), path.join(OUT, 'game-csp.js'));

let html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob: ' + cfg.url + '; frame-src \'self\'; connect-src \'self\' ' + cfg.url + '; media-src \'self\'">');
html = html.replace('<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">');
html = html.replace('<script src="app.js"></script>', '<script src="data.js"></script>\n  <script src="game-csp.js"></script>\n  <script src="fsapi-mobile.js"></script>\n  <script src="app.js"></script>');
html = html.replace('<html lang="en">', '<html lang="en" class="mobile">');
fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log('mobile/www fertig: ' + bundled.length + ' mitgeliefertes Spiel, ' + Object.keys(locales).length + ' Sprachen, Version ' + version);
