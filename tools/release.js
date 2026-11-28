#!/usr/bin/env node
'use strict';
/**
 * Veröffentlicht ein FreeStation-Update im Store-Server. Alle installierten FreeStations laden es automatisch.
 *
 *   FS_USER=… FS_PASSWORD=… node tools/release.js --key pfad/zu/freestation-release-key.pem [--notes "Neu: …"]
 *   node tools/release.js --key … --dry-run      nur bauen und signieren, nichts hochladen
 *
 * Ablauf: app.asar aus src/, games/, package.json bauen → SHA-256 → mit dem privaten Ed25519-Schlüssel signieren
 * → nach releases/<version>/app.asar hochladen → Eintrag in fs_releases. Nur Admins dürfen das.
 * Vorher die Version in package.json erhöhen (z. B. 0.5.0 → 0.5.1).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const asar = require('@electron/asar');
const sb = require('./supabase');
const { signedMessage, verifySignature } = require('../src/main/updater-sign');

const ROOT = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else if (e.isFile()) fs.copyFileSync(s, d);
  }
}

async function main() {
  const keyFile = arg('--key') || process.env.FS_RELEASE_KEY;
  if (!keyFile || !fs.existsSync(keyFile)) throw new Error('Privater Release-Schlüssel fehlt: --key pfad/zu/freestation-release-key.pem');
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const version = pkg.version;
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-release-'));
  try {
    copyDir(path.join(ROOT, 'src'), path.join(stage, 'src'));
    copyDir(path.join(ROOT, 'games'), path.join(stage, 'games'));
    fs.mkdirSync(path.join(stage, 'build'));
    for (const f of ['icon.png', 'icon.ico']) fs.copyFileSync(path.join(ROOT, 'build', f), path.join(stage, 'build', f));
    for (const f of ['LEGAL.md', 'LICENSE']) fs.copyFileSync(path.join(ROOT, f), path.join(stage, f));
    const slim = { name: pkg.name, productName: pkg.productName, version, main: pkg.main, description: pkg.description, author: pkg.author, license: pkg.license };
    fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify(slim, null, 2));
    const out = path.join(ROOT, 'dist', 'app-' + version + '.asar');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await asar.createPackage(stage, out);
    const buf = fs.readFileSync(out);
    if (buf.length > 50 * 1024 * 1024) throw new Error('Update ist größer als 50 MB');
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    const key = crypto.createPrivateKey(fs.readFileSync(keyFile));
    const signature = crypto.sign(null, signedMessage(version, sha256), key).toString('base64');
    if (!verifySignature(version, sha256, signature)) throw new Error('Signatur passt nicht zum öffentlichen Schlüssel in src/shared/store-config.js');
    console.log('Update ' + version + ' gebaut und signiert: ' + out + ' (' + (buf.length / 1048576).toFixed(1) + ' MB, sha256 ' + sha256.slice(0, 16) + '…)');
    if (process.argv.includes('--dry-run')) return 0;
    const me = await sb.login();
    const objPath = 'releases/' + version + '/app.asar';
    await sb.adminUpload(me.token, objPath, buf, 'application/octet-stream');
    const notes = arg('--notes') ? { en: arg('--notes'), de: arg('--notes') } : {};
    await sb.api('admin_add_release', { token: me.token, release: { version, asar_path: objPath, sha256, size: buf.length, signature, notes, published: true } });
    console.log('Veröffentlicht. Alle FreeStations laden ' + version + ' automatisch und fragen nach einem Neustart.');
    return 0;
  } finally { fs.rmSync(stage, { recursive: true, force: true }); }
}
main().then((c) => process.exit(c || 0), (e) => { console.error('Fehler: ' + e.message); process.exit(1); });
