'use strict';
/**
 * FreeStation Spiele-Prüfung.
 * Ein Spiel darf nur veröffentlicht werden, wenn es wirklich gratis ist:
 *  - price === 0 und free === true
 *  - freie Lizenz aus der Liste (oder Freeware-Erklärung)
 *  - nur Web-Dateien (HTML/JS/Bilder/Audio), keine .exe, keine Skripte
 *  - keine Werbe-, Tracking- oder Bezahl-Bausteine
 */
const fs = require('fs');
const path = require('path');

const LICENSES = [
  'MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', 'Unlicense', 'CC0-1.0',
  'CC-BY-4.0', 'CC-BY-SA-4.0', 'CC-BY-NC-4.0', 'GPL-3.0', 'LGPL-3.0', 'MPL-2.0', 'Zlib', 'Freeware-FreeStation',
];
const AGE_RATINGS = [0, 6, 12, 16, 18];
const ALLOWED_EXT = new Set([
  '.html', '.htm', '.css', '.js', '.mjs', '.json', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg',
  '.mp3', '.ogg', '.wav', '.woff', '.woff2', '.ttf', '.otf', '.txt', '.md', '.wasm', '.ico', '.wgsl', '.eot',
]);
const FORBIDDEN_EXT = new Set([
  '.exe', '.dll', '.bat', '.cmd', '.msi', '.ps1', '.sh', '.scr', '.com', '.jar', '.vbs', '.lnk', '.apk',
]);
// Hinweise auf Werbung, Tracking und Bezahlung im Code
const FORBIDDEN_CODE = [
  { re: /adsbygoogle|googletag|doubleclick|googlesyndication|admob|applovin|unityads/i, why: 'Werbung' },
  { re: /google-analytics|googletagmanager|gtag\(|mixpanel|segment\.com|hotjar|sentry\.io/i, why: 'Tracking' },
  { re: /stripe\.com|paypal\.com|js\.stripe|paddle\.com|in[-_ ]?app[-_ ]?purchase|\bmicrotransaction/i, why: 'Bezahlung / Käufe im Spiel' },
];
const MAX_BYTES = 100 * 1024 * 1024; // 100 MB pro Spiel
const GRAPHICS_API = ['webgpu', 'canvas2d', 'dom'];
const DIMENSIONS = ['2d', '2.5d', '3d'];
const ID_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

function walk(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isSymbolicLink()) { out.push({ rel: path.relative(base, p), symlink: true, size: 0 }); continue; }
    if (e.isDirectory()) walk(p, base, out);
    else out.push({ rel: path.relative(base, p), abs: p, size: fs.statSync(p).size });
  }
  return out;
}

function localized(v) {
  if (typeof v === 'string') return v.trim().length > 0;
  return !!v && typeof v === 'object' && typeof v.en === 'string' && v.en.trim().length > 0;
}

/**
 * @param {string} dir Ordner des Spiels (mit manifest.json)
 * @returns {{ok:boolean, errors:string[], warnings:string[], manifest:object|null}}
 */
function validateGame(dir) {
  const errors = [];
  const warnings = [];
  let manifest = null;

  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    return { ok: false, errors: ['Ordner nicht gefunden: ' + dir], warnings, manifest };
  }
  const mpath = path.join(dir, 'manifest.json');
  if (!fs.existsSync(mpath)) {
    return { ok: false, errors: ['manifest.json fehlt'], warnings, manifest };
  }
  try { manifest = JSON.parse(fs.readFileSync(mpath, 'utf8')); }
  catch (e) { return { ok: false, errors: ['manifest.json ist kein gültiges JSON: ' + e.message], warnings, manifest }; }

  // --- Pflichtfelder ---
  if (typeof manifest.id !== 'string' || !ID_RE.test(manifest.id)) errors.push('id: nur a-z, 0-9 und "-", 3 bis 40 Zeichen');
  if (typeof manifest.title !== 'string' || !manifest.title.trim()) errors.push('title fehlt: der Spielname ist ein fester Text (z. B. "WindIt") und wird nie übersetzt');
  else if (manifest.title.length > 40) errors.push('title ist länger als 40 Zeichen');
  if (!localized(manifest.description)) errors.push('description fehlt (Text oder Objekt mit "en")');
  if (typeof manifest.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(manifest.version)) errors.push('version muss wie 1.0.0 aussehen');
  if (typeof manifest.author !== 'string' || !manifest.author.trim()) errors.push('author fehlt');
  if (typeof manifest.entry !== 'string' || !manifest.entry) errors.push('entry fehlt (z. B. "index.html")');
  else if (!fs.existsSync(path.join(dir, manifest.entry))) errors.push('entry-Datei existiert nicht: ' + manifest.entry);
  else if (manifest.entry.includes('..') || path.isAbsolute(manifest.entry)) errors.push('entry darf nicht aus dem Ordner zeigen');

  // --- Gratis-Pflicht ---
  if (manifest.free !== true) errors.push('free muss true sein: FreeStation zeigt nur Gratis-Spiele');
  if (manifest.price !== 0) errors.push('price muss genau 0 sein');
  if (manifest.inAppPurchases) errors.push('inAppPurchases ist nicht erlaubt');
  if (manifest.ads) errors.push('ads ist nicht erlaubt: keine Werbung');
  if (!LICENSES.includes(manifest.license)) errors.push('license muss eine von diesen sein: ' + LICENSES.join(', '));
  if (!AGE_RATINGS.includes(manifest.ageRating)) errors.push('ageRating muss 0, 6, 12, 16 oder 18 sein');
  if (!Array.isArray(manifest.languages) || manifest.languages.length === 0) warnings.push('languages fehlt: gib an, welche Sprachen das Spiel kann (z. B. ["en","de"])');
  if (manifest.assetsLicense === undefined) warnings.push('assetsLicense fehlt: nenne die Lizenz von Bildern und Tönen');

  // --- Bilder: Cover (quadratisch), Banner (16:9), Logo-Schriftzug ---
  for (const key of ['icon', 'banner', 'logo']) {
    if (manifest[key] === undefined) continue;
    const v = manifest[key];
    if (typeof v !== 'string' || v.includes('..') || path.isAbsolute(v) || !/\.(png|jpe?g|webp|svg)$/i.test(v)) errors.push(key + ' muss ein Bild im Spiele-Ordner sein (png, jpg, webp, svg)');
    else if (!fs.existsSync(path.join(dir, v))) errors.push(key + '-Datei fehlt: ' + v);
  }
  if (!manifest.banner) warnings.push('banner fehlt: ohne Banner zeigt FreeStation einen einfarbigen Hintergrund');

  // --- Erfolge (optional): [{ id, name, description? }] ---
  if (manifest.achievements !== undefined) {
    if (!Array.isArray(manifest.achievements) || manifest.achievements.length > 50) errors.push('achievements muss eine Liste mit höchstens 50 Einträgen sein');
    else {
      const seen = new Set();
      manifest.achievements.forEach((a, i) => {
        if (!a || typeof a.id !== 'string' || !/^[a-z0-9-]{1,32}$/.test(a.id)) errors.push('achievements[' + i + '].id: nur a-z, 0-9 und "-"');
        else if (seen.has(a.id)) errors.push('achievements: id doppelt: ' + a.id); else seen.add(a.id);
        if (!a || !localized(a.name)) errors.push('achievements[' + i + '].name fehlt (Text oder Objekt mit "en")');
      });
    }
  }

  // --- Plattformen und Steuerung (für Filter im Store und in der Bibliothek) ---
  if (manifest.platforms !== undefined && (!Array.isArray(manifest.platforms) || !manifest.platforms.length || manifest.platforms.some((x) => !['desktop', 'mobile'].includes(x)))) errors.push('platforms: nur "desktop" und/oder "mobile"');
  // FreeStation läuft nur mit Controller oder Handy-Fernbedienung/Touch, nicht mit Maus und Tastatur: Pflicht ist gamepad, erlaubt zusätzlich touch
  if (manifest.controls !== undefined && (!Array.isArray(manifest.controls) || manifest.controls.some((x) => !['gamepad', 'touch'].includes(x)) || !manifest.controls.includes('gamepad'))) errors.push('controls: Pflicht gamepad (Controller), erlaubt zusätzlich touch. Maus und Tastatur werden nicht unterstützt');

  if (manifest.category !== undefined && !['game', 'media'].includes(manifest.category)) errors.push('category: "game" oder "media"');

  // --- Grafik ---
  if (manifest.graphics === undefined) warnings.push('graphics fehlt: gib an, z. B. { "api": "webgpu", "dimensions": "3d" }');
  else if (!manifest.graphics || !GRAPHICS_API.includes(manifest.graphics.api) || !DIMENSIONS.includes(manifest.graphics.dimensions)) {
    errors.push('graphics: api muss ' + GRAPHICS_API.join(' / ') + ' sein, dimensions ' + DIMENSIONS.join(' / '));
  }

  // --- Eigene Übersetzungen (optional): locales/<code>.json ---
  const ldir = path.join(dir, 'locales');
  if (fs.existsSync(ldir)) {
    for (const f of fs.readdirSync(ldir)) {
      const m = /^([a-z]{2,3}(?:-[A-Za-z]{2,4})?)\.json$/.exec(f);
      if (!m) { errors.push('locales/' + f + ': Dateiname muss ein Sprachcode sein, z. B. de.json'); continue; }
      try {
        const data = JSON.parse(fs.readFileSync(path.join(ldir, f), 'utf8'));
        if (!data || typeof data !== 'object' || Array.isArray(data) || Object.values(data).some((x) => typeof x !== 'string')) errors.push('locales/' + f + ': nur Texte erlaubt, z. B. { "jump": "Springen" }');
      } catch (e) { errors.push('locales/' + f + ': kein gültiges JSON'); }
    }
  }

  // --- Dateien ---
  let total = 0;
  const files = walk(dir);
  for (const f of files) {
    if (f.symlink) { errors.push('Symlinks sind verboten: ' + f.rel); continue; }
    total += f.size;
    const ext = path.extname(f.rel).toLowerCase();
    if (FORBIDDEN_EXT.has(ext)) errors.push('Verbotener Dateityp: ' + f.rel);
    else if (!ALLOWED_EXT.has(ext)) errors.push('Dateityp nicht erlaubt: ' + f.rel);
    if (['.js', '.mjs', '.html', '.htm', '.css', '.json'].includes(ext) && f.size < 5 * 1024 * 1024) {
      const text = fs.readFileSync(f.abs, 'utf8');
      for (const rule of FORBIDDEN_CODE) {
        if (rule.re.test(text)) errors.push(`${rule.why} gefunden in ${f.rel}`);
      }
      if (/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\b[^;\n]{0,80}https?:\/\//i.test(text) ||
          /<(?:script|iframe|img|link)[^>]+(?:src|href)=["']https?:\/\//i.test(text)) {
        errors.push('Externe Internet-Adressen in ' + f.rel + ': Spiele müssen offline laufen');
      }
    }
  }
  if (total > MAX_BYTES) errors.push('Spiel ist größer als 100 MB');
  if (!manifest.icon && !files.some((f) => /^(icon|thumbnail)\.(png|jpg|jpeg|webp|svg)$/i.test(f.rel))) warnings.push('Kein Cover (icon) gefunden: ohne Bild bekommt das Spiel eine Standard-Kachel');

  return { ok: errors.length === 0, errors, warnings, manifest };
}

function pickText(v, lang) {
  if (typeof v === 'string') return v;
  if (!v) return '';
  const base = (lang || 'en').split('-')[0];
  return v[lang] || v[base] || v.en || Object.values(v)[0] || '';
}

module.exports = { validateGame, pickText, LICENSES, AGE_RATINGS, ALLOWED_EXT, MAX_BYTES, GRAPHICS_API, DIMENSIONS };
