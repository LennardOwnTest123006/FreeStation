'use strict';
/**
 * FreeStation-Mods: Aussehen anpassen (Hintergrundbild, Akzentfarbe, Name). Ein Mod ist ein Ordner mit mod.json in userData/mods/<id>/.
 * Mods enthalten KEINEN Programmcode, nur Daten: darum sind sie sicher und können nichts auf dem PC ausführen.
 *   mod.json: { "name": "Mein Look", "author": "Ich", "version": "1.0.0", "background": "bg.jpg", "accent": "#ff8a1f", "dim": 0.45 }
 */
const fs = require('fs');
const path = require('path');
const ID_RE = /^[a-z0-9][a-z0-9-]{0,38}$/;
const IMG_RE = /\.(png|jpe?g|webp|gif|svg)$/i;
const MAX_IMG = 8 * 1024 * 1024;

/** mod.json prüfen. Gibt { ok, mod } oder { ok:false, error } zurück. dir = Ordner des Mods. */
function validateMod(dir, id) {
  if (!ID_RE.test(id || '')) return { ok: false, error: 'id' };
  let j; try { j = JSON.parse(fs.readFileSync(path.join(dir, 'mod.json'), 'utf8')); } catch (e) { return { ok: false, error: 'mod.json' }; }
  if (!j || typeof j !== 'object' || typeof j.name !== 'string' || !j.name.trim() || j.name.length > 40) return { ok: false, error: 'name' };
  const mod = { id, name: j.name.trim(), author: typeof j.author === 'string' ? j.author.slice(0, 40) : '', version: typeof j.version === 'string' ? j.version.slice(0, 20) : '1.0.0', background: null, accent: null, dim: 0.45 };
  if (j.background != null) {
    if (typeof j.background !== 'string' || !IMG_RE.test(j.background) || /[\\/]|\.\./.test(j.background)) return { ok: false, error: 'background' };
    const f = path.join(dir, j.background);
    try { const st = fs.statSync(f); if (!st.isFile() || st.size > MAX_IMG) return { ok: false, error: 'background_size' }; } catch (e) { return { ok: false, error: 'background_missing' }; }
    mod.background = j.background;
  }
  if (j.accent != null) { if (typeof j.accent !== 'string' || !/^#[0-9a-f]{6}$/i.test(j.accent)) return { ok: false, error: 'accent' }; mod.accent = j.accent.toLowerCase(); }
  if (typeof j.dim === 'number' && j.dim >= 0 && j.dim <= 0.9) mod.dim = Math.round(j.dim * 100) / 100;
  return { ok: true, mod };
}
/** Alle gültigen Mods im Ordner root. */
function list(root) {
  const out = []; let ents = [];
  try { ents = fs.readdirSync(root, { withFileTypes: true }); } catch (e) { return out; }
  for (const e of ents) { if (!e.isDirectory()) continue; const r = validateMod(path.join(root, e.name), e.name); if (r.ok) out.push(r.mod); }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
/** Neuen Hintergrund-Mod aus einer Bilddatei anlegen. */
function createBackground(root, imgFile, name) {
  const ext = path.extname(imgFile).toLowerCase();
  if (!IMG_RE.test(imgFile)) return { ok: false, error: 'background' };
  const st = fs.statSync(imgFile); if (!st.isFile() || st.size > MAX_IMG) return { ok: false, error: 'background_size' };
  let id = 'bg-' + Date.now().toString(36); const dir = path.join(root, id);
  fs.mkdirSync(dir, { recursive: true }); fs.copyFileSync(imgFile, path.join(dir, 'bg' + ext));
  fs.writeFileSync(path.join(dir, 'mod.json'), JSON.stringify({ name: String(name || path.basename(imgFile, ext)).slice(0, 40), author: '', version: '1.0.0', background: 'bg' + ext, dim: 0.45 }, null, 2));
  const r = validateMod(dir, id); return r.ok ? { ok: true, mod: r.mod } : r;
}
module.exports = { validateMod, list, createBackground, ID_RE };
