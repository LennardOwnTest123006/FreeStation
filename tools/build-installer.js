#!/usr/bin/env node
'use strict';
/**
 * Baut FreeStation-Setup-<version>.exe aus dist/win-unpacked mit makensis.
 * Läuft unter Windows, Linux und macOS (kein Wine nötig).
 *   npm run dist:win     (= electron-builder --win dir, dann dieses Skript)
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const version = require('../package.json').version;
const src = path.join(ROOT, 'dist', 'win-unpacked');
if (!fs.existsSync(path.join(src, 'FreeStation.exe'))) { console.error('Erst bauen: npx electron-builder --win dir --x64'); process.exit(1); }

function findNsis() {
  const cache = process.env.ELECTRON_BUILDER_CACHE || (process.platform === 'win32' ? path.join(process.env.LOCALAPPDATA || '', 'electron-builder', 'Cache')
    : process.platform === 'darwin' ? path.join(os.homedir(), 'Library', 'Caches', 'electron-builder') : path.join(os.homedir(), '.cache', 'electron-builder'));
  const base = path.join(cache, 'nsis');
  const dir = fs.existsSync(base) && fs.readdirSync(base).filter((d) => /^nsis-\d/.test(d)).sort().pop();
  if (!dir) return null;
  const home = path.join(base, dir);
  const bin = process.platform === 'win32' ? path.join(home, 'makensis.exe') : process.platform === 'darwin' ? path.join(home, 'mac', 'makensis') : path.join(home, 'linux', 'makensis');
  return fs.existsSync(bin) ? { home, bin } : null;
}
const nsis = findNsis();
if (!nsis) { console.error('makensis nicht gefunden. Einmal "npx electron-builder --win nsis" ausführen, dann lädt electron-builder NSIS herunter.'); process.exit(1); }
const out = path.join(ROOT, 'dist', 'FreeStation-Setup.exe');
execFileSync(nsis.bin, ['-V2', `-DVERSION=${version}`, `-DSRC=${src}`, `-DOUT=${out}`, path.join(ROOT, 'build', 'installer.nsi')],
  { stdio: 'inherit', env: Object.assign({}, process.env, { NSISDIR: nsis.home }), cwd: path.join(ROOT, 'build') });
console.log('Installer fertig: ' + out + ' (' + Math.round(fs.statSync(out).size / 1048576) + ' MB)');
// Zusätzlich als ZIP (manche Browser und Mail-Programme blockieren .exe-Downloads).
const { writeZip } = require('../src/shared/zip');
const zdir = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-zip-'));
fs.copyFileSync(out, path.join(zdir, 'FreeStation-Setup.exe'));
const zipOut = path.join(ROOT, 'dist', 'FreeStation-Setup.zip');
writeZip(zdir, zipOut); fs.rmSync(zdir, { recursive: true, force: true });
console.log('ZIP fertig: ' + zipOut + ' (' + Math.round(fs.statSync(zipOut).size / 1048576) + ' MB)');
