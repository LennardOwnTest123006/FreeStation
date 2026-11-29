'use strict';
/**
 * Start-Lader: nimmt eine heruntergeladene, signaturgeprüfte App-Version aus dem Update-Ordner,
 * wenn sie neuer ist als die installierte. Startet eine neue Version zweimal nicht, wird sie gesperrt
 * und die installierte Version läuft weiter.
 */
const { app } = require('electron');
const path = require('path');
const ofs = require('original-fs');
const crypto = require('crypto');
const semver = require('./shared/semver');
const { verifySignature } = require('./main/updater-sign');

if (process.env.FS_USER_DATA) app.setPath('userData', process.env.FS_USER_DATA);
const builtin = require('../package.json').version;
let entry = path.join(__dirname, 'main', 'main.js');
try {
  const dir = path.join(app.getPath('userData'), 'updates');
  const curFile = path.join(dir, 'current.json');
  const cur = JSON.parse(ofs.readFileSync(curFile, 'utf8'));
  const asar = path.join(dir, path.basename(cur.file));
  if (!cur.bad && semver.gt(cur.version, builtin) && ofs.existsSync(asar)) {
    if (!cur.confirmed && (cur.tries || 0) >= 2) { cur.bad = true; ofs.writeFileSync(curFile, JSON.stringify(cur)); }
    // Bei jedem Start: Prüfsumme UND Signatur des Herausgebers (Ed25519). Eine veränderte Update-Datei oder eine selbst geschriebene current.json wird nicht geladen.
    else if (crypto.createHash('sha256').update(ofs.readFileSync(asar)).digest('hex') === cur.sha256 && verifySignature(cur.version, cur.sha256, cur.signature)) {
      if (!cur.confirmed) { cur.tries = (cur.tries || 0) + 1; ofs.writeFileSync(curFile, JSON.stringify(cur)); }
      process.env.FS_RUNNING_UPDATE = cur.version;
      entry = path.join(asar, 'src', 'main', 'main.js');
    }
  }
} catch (e) { /* kein Update vorhanden */ }
require(entry);
