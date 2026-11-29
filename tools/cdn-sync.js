#!/usr/bin/env node
'use strict';
/**
 * Spiegelt den Store in den Ordner cdn/ (Katalog, Spiele-Pakete, Bilder, Update-Dateien).
 * Von dort liefert jsDelivr (kostenlos, ohne Datenverkehr-Grenze) alles an die Spieler aus; der Store-Server (Supabase) bleibt als Ersatz.
 * Nach dem Veröffentlichen eines Spiels oder Updates ausführen und cdn/ committen + pushen:
 *   NODE_USE_ENV_PROXY=1 node tools/cdn-sync.js
 * Ein GitHub-Workflow (cdn-purge.yml) leert danach den Cache von jsDelivr, damit Neues sofort erscheint.
 */
const fs = require('fs');
const path = require('path');
const cfg = require('../src/shared/store-config');
const OUT = path.join(__dirname, '..', 'cdn');
const H = { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.anonKey };
const publicUrl = (p) => `${cfg.url}/storage/v1/object/public/${cfg.bucket}/${p.split('/').map(encodeURIComponent).join('/')}`;
const getJson = async (q) => { const r = await fetch(cfg.url + '/rest/v1/' + q, { headers: H }); if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + q); return r.json(); };
async function fetchFile(p, size) {
  const dest = path.join(OUT, p);
  if (fs.existsSync(dest) && (!size || fs.statSync(dest).size === size)) return false;
  const r = await fetch(publicUrl(p)); if (!r.ok) throw new Error('Datei fehlt im Store: ' + p + ' (HTTP ' + r.status + ')');
  fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer())); return true;
}
function writeIfChanged(file, obj) {
  const txt = JSON.stringify(obj, null, 1) + '\n', f = path.join(OUT, file);
  if (fs.existsSync(f) && fs.readFileSync(f, 'utf8') === txt) return false;
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(f, txt); return true;
}
(async () => {
  const games = await getJson('fs_games?select=*&status=eq.approved&order=updated_at.desc');
  const rels = (await getJson('fs_releases?select=*&published=eq.true&order=created_at.desc&limit=20')).sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true })).slice(0, 2); // nur die zwei neuesten (kleines Repository)
  let n = 0;
  for (const g of games) {
    if (await fetchFile(g.package_path, Number(g.package_size))) n++;
    for (const k of ['icon_path', 'banner_path', 'logo_path']) if (g[k] && await fetchFile(g[k])) n++;
  }
  for (const r of rels) if (await fetchFile(r.asar_path, Number(r.size))) n++;
  // Der Download-Zähler ändert sich ständig und gehört nicht in den Katalog (sonst bei jedem Lauf eine neue Version): Eintrag ohne Zähler speichern.
  const clean = games.map((g) => Object.assign({}, g, { downloads: 0 }));
  const a = writeIfChanged('catalog.json', clean), b = writeIfChanged('releases.json', rels);
  console.log(`cdn/: ${games.length} Spiele, ${rels.length} Updates, ${n} neue Dateien${a || b ? ', Listen aktualisiert' : ', Listen unverändert'}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
