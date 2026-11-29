'use strict';
/**
 * Windows-Funktionen für den Konsolen-Betrieb:
 *  - WLAN suchen und verbinden (netsh), Bluetooth / Controller koppeln (Windows-Einstellungen)
 *  - Fernseher: HDMI-Modus (DisplaySwitch), drahtlos (Miracast, wie Windows + K), FreeStation auf einen Bildschirm schieben
 *  - Virenscan mit Microsoft Defender (MpCmdRun), mit Hinweis, dass Scanner sich irren können
 *  - PC-Spiele: Steam, Epic, Minecraft Launcher erkennen und starten, eigene .exe-Spiele hinzufügen
 * Alles ohne Shell (execFile mit festen Argumenten), damit keine Eingabe als Befehl ausgeführt werden kann.
 */
const { execFile, spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { shell, screen, app, nativeImage } = require('electron');
const pcs = require('./pcscan');

const WIN = process.platform === 'win32';
const SYS32 = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32');

function run(cmd, args, opts) {
  return new Promise((resolve) => {
    execFile(cmd, args, Object.assign({ windowsHide: true, timeout: 30000, maxBuffer: 4 * 1024 * 1024, encoding: 'utf8' }, opts || {}), (err, stdout, stderr) => {
      resolve({ code: err ? (typeof err.code === 'number' ? err.code : -1) : 0, out: String(stdout || ''), err: String(stderr || ''), timedOut: !!(err && err.killed) });
    });
  });
}

/* ---------- WLAN ---------- */
// netsh gibt je nach Windows-Sprache andere Wörter aus. Wir lesen deshalb nach Position: "SSID n : Name", dann die Werte darunter.
function parseNetworks(out) {
  const nets = []; let cur = null;
  for (const raw of out.split(/\r?\n/)) {
    const line = raw.trim();
    const m = /^SSID\s+\d+\s*:\s*(.*)$/i.exec(line);
    if (m) { cur = { ssid: m[1].trim(), signal: 0, secure: true, auth: '' }; if (cur.ssid) nets.push(cur); continue; }
    if (!cur) continue;
    const kv = /^([^:]+?)\s*:\s*(.*)$/.exec(line); if (!kv) continue;
    const v = kv[2].trim();
    if (/^\d{1,3}%$/.test(v)) cur.signal = Math.max(cur.signal, parseInt(v, 10));
    else if (/^(Open|Offen|Ouvert|Abierta|Aperta|Aberta|Open System)$/i.test(v)) { cur.secure = false; cur.auth = 'open'; }
    else if (/WPA3/i.test(v)) cur.auth = cur.auth || 'WPA3';
    else if (/WPA2|WPA/i.test(v) && !cur.auth) cur.auth = 'WPA2';
  }
  const best = new Map();
  for (const n of nets) { const o = best.get(n.ssid); if (!o || n.signal > o.signal) best.set(n.ssid, n); }
  return [...best.values()].sort((a, b) => b.signal - a.signal).slice(0, 30);
}
async function wifiList() {
  if (!WIN) return { ok: false, error: 'windows_only', networks: [] };
  const r = await run(path.join(SYS32, 'netsh.exe'), ['wlan', 'show', 'networks', 'mode=bssid']);
  if (r.code !== 0) return { ok: false, error: 'no_wifi', networks: [] };
  return { ok: true, networks: parseNetworks(r.out) };
}
async function wifiStatus() {
  if (!WIN) return { ok: false };
  const r = await run(path.join(SYS32, 'netsh.exe'), ['wlan', 'show', 'interfaces']);
  const m = /^\s*SSID\s*:\s*(.+)$/im.exec(r.out);
  return { ok: r.code === 0, ssid: m ? m[1].trim() : null };
}
const xmlEsc = (s) => String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
async function wifiConnect(ssid, password) {
  if (!WIN) return { ok: false, error: 'windows_only' };
  if (typeof ssid !== 'string' || !ssid || ssid.length > 32 || /[\r\n\0]/.test(ssid)) return { ok: false, error: 'bad_ssid' };
  const netsh = path.join(SYS32, 'netsh.exe');
  if (password != null && password !== '') {
    if (typeof password !== 'string' || password.length < 8 || password.length > 63 || /[\r\n\0]/.test(password)) return { ok: false, error: 'bad_password' };
    // Profil als XML anlegen (WPA2-Personal). Die Datei liegt nur Sekundenbruchteile im Temp-Ordner und wird sofort gelöscht.
    const hexName = Buffer.from(ssid, 'utf8').toString('hex').toUpperCase();
    const xml = `<?xml version="1.0"?><WLANProfile xmlns="http://www.microsoft.com/networking/WLAN/profile/v1"><name>${xmlEsc(ssid)}</name><SSIDConfig><SSID><hex>${hexName}</hex><name>${xmlEsc(ssid)}</name></SSID></SSIDConfig><connectionType>ESS</connectionType><connectionMode>auto</connectionMode><MSM><security><authEncryption><authentication>WPA2PSK</authentication><encryption>AES</encryption><useOneX>false</useOneX></authEncryption><sharedKey><keyType>passPhrase</keyType><protected>false</protected><keyMaterial>${xmlEsc(password)}</keyMaterial></sharedKey></security></MSM></WLANProfile>`;
    const file = path.join(os.tmpdir(), 'fs-wlan-' + crypto.randomBytes(8).toString('hex') + '.xml');
    try { fs.writeFileSync(file, xml, { mode: 0o600 }); const r = await run(netsh, ['wlan', 'add', 'profile', 'filename=' + file, 'user=current']); if (r.code !== 0) return { ok: false, error: 'profile' }; }
    finally { try { fs.unlinkSync(file); } catch (e) { /* schon weg */ } }
  }
  const r = await run(netsh, ['wlan', 'connect', 'name=' + ssid, 'ssid=' + ssid]);
  if (r.code !== 0) return { ok: false, error: 'connect' };
  for (let i = 0; i < 10; i++) { await new Promise((ok) => setTimeout(ok, 1000)); const st = await wifiStatus(); if (st.ssid === ssid) return { ok: true }; }
  return { ok: false, error: 'timeout' };
}

/* ---------- Windows-Einstellungen öffnen (nur feste Seiten) ---------- */
const SETTINGS_PAGES = {
  bluetooth: 'ms-settings:bluetooth', wifi: 'ms-settings:network-wifi', display: 'ms-settings:display',
  cast: 'ms-settings-connectabledevices:devicediscovery', sound: 'ms-settings:sound', gamepad: 'ms-settings:devices',
  defender: 'windowsdefender://threat/', startup: 'ms-settings:startupapps',
};
function openSettings(page) { const u = SETTINGS_PAGES[page]; if (!u || !WIN) return { ok: false }; shell.openExternal(u); return { ok: true }; }

/* ---------- Fernseher ---------- */
// HDMI: Bild nur auf dem Fernseher, doppelt oder erweitert (wie Windows + P).
async function projectMode(mode) {
  if (!WIN || !['internal', 'clone', 'extend', 'external'].includes(mode)) return { ok: false };
  const r = await run(path.join(SYS32, 'DisplaySwitch.exe'), ['/' + mode], { timeout: 10000 });
  return { ok: r.code === 0 };
}
function displays(win) {
  const cur = win ? screen.getDisplayMatching(win.getBounds()).id : null;
  return screen.getAllDisplays().map((d, i) => ({ id: d.id, index: i + 1, label: d.label || '', width: d.size.width, height: d.size.height, scale: d.scaleFactor, internal: !!d.internal, primary: d.id === screen.getPrimaryDisplay().id, current: d.id === cur }));
}
function moveToDisplay(win, id) {
  const d = screen.getAllDisplays().find((x) => x.id === id); if (!d || !win) return { ok: false };
  const wasFull = win.isFullScreen();
  if (wasFull) win.setFullScreen(false);
  win.setBounds({ x: d.bounds.x + 40, y: d.bounds.y + 40, width: Math.min(1280, d.workArea.width - 80), height: Math.min(720, d.workArea.height - 80) });
  setTimeout(() => { if (!win.isDestroyed()) win.setFullScreen(true); }, 250);
  return { ok: true };
}

/* ---------- Virenscan ---------- */
function defenderPath() {
  if (!WIN) return null;
  const cands = [path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Windows Defender', 'MpCmdRun.exe')];
  const plat = path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft', 'Windows Defender', 'Platform');
  try { for (const v of fs.readdirSync(plat).sort().reverse()) cands.unshift(path.join(plat, v, 'MpCmdRun.exe')); } catch (e) { /* kein Ordner */ }
  return cands.find((p) => fs.existsSync(p)) || null;
}
/**
 * Datei oder Ordner mit Microsoft Defender prüfen. Ergebnis: clean (nichts gefunden), threat (etwas gefunden),
 * unavailable (kein Defender, z. B. anderer Virenscanner aktiv) oder error. Nichts wird gelöscht (-DisableRemediation):
 * der Nutzer entscheidet selbst, denn Scanner können sich irren (Fehlalarm).
 */
async function scan(target) {
  const exe = defenderPath();
  if (!exe) return { result: 'unavailable' };
  if (!target || !fs.existsSync(target)) return { result: 'error' };
  const r = await run(exe, ['-Scan', '-ScanType', '3', '-File', target, '-DisableRemediation'], { timeout: 10 * 60000 });
  if (r.timedOut) return { result: 'error', detail: 'timeout' };
  if (r.code === 0) return { result: 'clean' };
  if (r.code === 2) {
    const names = [...r.out.matchAll(/Threat\s*:\s*(.+)/gi)].map((m) => m[1].trim()).slice(0, 5);
    return { result: 'threat', threats: names };
  }
  return { result: 'error', detail: 'code ' + r.code };
}

/* ---------- PC-Spiele: Steam, Epic, Minecraft, eigene ---------- */
async function regValue(key, name) {
  if (!WIN) return null;
  const r = await run(path.join(SYS32, 'reg.exe'), ['query', key, '/v', name]);
  const m = new RegExp(name + '\\s+REG_\\w+\\s+(.+)', 'i').exec(r.out);
  return m ? m[1].trim() : null;
}
// Sehr kleiner Leser für Valves VDF/ACF-Format: nur "Schlüssel" "Wert"-Paare, Verschachtelung über { }.
function parseVdf(text) {
  const root = {}; const stack = [root]; let key = null;
  const re = /"((?:[^"\\]|\\.)*)"|([{}])/g; let m;
  while ((m = re.exec(text))) {
    const top = stack[stack.length - 1];
    if (m[2] === '{') { const o = {}; if (key != null) top[key.toLowerCase()] = o; stack.push(o); key = null; }
    else if (m[2] === '}') { stack.pop(); if (!stack.length) break; key = null; }
    else if (key == null) key = m[1].replace(/\\\\/g, '\\');
    else { top[key.toLowerCase()] = m[1].replace(/\\\\/g, '\\'); key = null; }
  }
  return root;
}
const NOT_GAMES = /redistributable|steamworks|proton|steam linux runtime|soundtrack|dedicated server|sdk$|benchmark/i;
async function steamGames() {
  if (!WIN) return [];
  let base = await regValue('HKCU\\Software\\Valve\\Steam', 'SteamPath');
  if (!base) base = path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Steam');
  base = base.replace(/\//g, '\\');
  if (!fs.existsSync(base)) return [];
  const libs = new Set([path.join(base, 'steamapps')]);
  try {
    const v = parseVdf(fs.readFileSync(path.join(base, 'steamapps', 'libraryfolders.vdf'), 'utf8'));
    for (const e of Object.values(v.libraryfolders || {})) if (e && typeof e === 'object' && e.path) libs.add(path.join(e.path, 'steamapps'));
  } catch (e) { /* nur Standard-Bibliothek */ }
  const out = [];
  for (const lib of libs) {
    let files = []; try { files = fs.readdirSync(lib).filter((f) => /^appmanifest_\d+\.acf$/.test(f)); } catch (e) { continue; }
    for (const f of files) {
      try {
        const a = parseVdf(fs.readFileSync(path.join(lib, f), 'utf8')).appstate || {};
        if (!a.appid || !a.name || NOT_GAMES.test(a.name)) continue;
        const cache = path.join(base, 'appcache', 'librarycache');
        const img = [path.join(cache, a.appid, 'library_600x900.jpg'), path.join(cache, a.appid + '_library_600x900.jpg'), path.join(cache, a.appid, 'header.jpg'), path.join(cache, a.appid + '_header.jpg')].find((p) => fs.existsSync(p));
        const hero = [path.join(cache, a.appid, 'library_hero.jpg'), path.join(cache, a.appid + '_library_hero.jpg')].find((p) => fs.existsSync(p));
        out.push({ id: 'steam-' + a.appid, kind: 'steam', appid: a.appid, name: a.name, image: img || null, hero: hero || null, installed: (parseInt(a.stateflags, 10) & 4) === 4 });
      } catch (e) { /* kaputte Datei überspringen */ }
    }
  }
  return out.sort((x, y) => x.name.localeCompare(y.name));
}
function epicGames() {
  if (!WIN) return [];
  const dir = path.join(process.env.ProgramData || 'C:\\ProgramData', 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests');
  const out = [];
  try {
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.item'))) {
      try {
        const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
        if (!j.AppName || !j.DisplayName || (j.AppCategories || []).indexOf('games') < 0) continue;
        const exe = j.InstallLocation && j.LaunchExecutable ? path.join(j.InstallLocation, j.LaunchExecutable) : null;
        out.push({ id: 'epic-' + j.AppName.replace(/[^A-Za-z0-9]/g, '').toLowerCase(), kind: 'epic', appName: j.AppName, name: j.DisplayName, image: null, iconSource: exe, installed: true });
      } catch (e) { /* überspringen */ }
    }
  } catch (e) { /* kein Epic */ }
  return out;
}
function launcherApps() {
  if (!WIN) return [];
  const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', pf = process.env.ProgramFiles || 'C:\\Program Files', local = process.env.LOCALAPPDATA || '';
  const out = [];
  const mc = [path.join(pf86, 'Minecraft Launcher', 'MinecraftLauncher.exe'), path.join(pf, 'Minecraft Launcher', 'MinecraftLauncher.exe')].find((p) => fs.existsSync(p));
  const pkgs = path.join(local, 'Packages');
  if (mc) out.push({ id: 'minecraft', kind: 'exe', name: 'Minecraft Launcher', path: mc, iconSource: mc, image: null, installed: true });
  // Minecraft aus dem Microsoft Store / Xbox-App (neuer Launcher) und die Bedrock Edition
  else if (fs.existsSync(path.join(pkgs, 'Microsoft.4297127D64EC6_8wekyb3d8bbwe'))) out.push({ id: 'minecraft', kind: 'uwp', name: 'Minecraft Launcher', aumid: 'Microsoft.4297127D64EC6_8wekyb3d8bbwe!Minecraft', image: null, installed: true });
  if (fs.existsSync(path.join(pkgs, 'Microsoft.MinecraftUWP_8wekyb3d8bbwe'))) out.push({ id: 'minecraft-bedrock', kind: 'uwp', name: 'Minecraft Bedrock', aumid: 'Microsoft.MinecraftUWP_8wekyb3d8bbwe!App', image: null, installed: true });
  // Roblox: Starter/Player liegen je Version in einem eigenen Ordner (Roblox\Versions\version-xxxx); außerdem gibt es die Microsoft-Store-Version
  let robloxDone = false;
  for (const base of [path.join(local, 'Roblox', 'Versions'), path.join(pf86, 'Roblox', 'Versions'), path.join(pf, 'Roblox', 'Versions')]) {
    if (robloxDone) break;
    try {
      for (const v of fs.readdirSync(base)) {
        const exe = ['RobloxPlayerLauncher.exe', 'RobloxPlayerBeta.exe'].map((n) => path.join(base, v, n)).find((f) => fs.existsSync(f));
        if (exe) { out.push({ id: 'roblox', kind: 'exe', name: 'Roblox', path: exe, iconSource: exe, image: null, installed: true }); robloxDone = true; break; }
      }
    } catch (e) { /* kein Roblox hier */ }
  }
  if (!robloxDone && fs.existsSync(path.join(pkgs, 'ROBLOXCORPORATION.ROBLOX_55nm5eh3cm0pr'))) out.push({ id: 'roblox', kind: 'uwp', name: 'Roblox', aumid: 'ROBLOXCORPORATION.ROBLOX_55nm5eh3cm0pr!App', pkg: 'ROBLOXCORPORATION.ROBLOX', image: null, installed: true });
  return out;
}

/* ---------- Startmenü: Spiele und Launcher finden (Roblox, Battle.net, GOG, EA, Riot …) ---------- */
function startMenuDirs() {
  return [path.join(process.env.ProgramData || 'C:\\ProgramData', 'Microsoft', 'Windows', 'Start Menu', 'Programs'), path.join(process.env.APPDATA || '', 'Microsoft', 'Windows', 'Start Menu', 'Programs')];
}
function walkLinks(dir, depth, out) {
  let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  for (const e of ents) { const f = path.join(dir, e.name); if (e.isDirectory()) { if (depth > 0) walkLinks(f, depth - 1, out); } else if (/\.lnk$/i.test(e.name)) out.push(f); }
}
/** Alle Programme aus dem Startmenü mit Einstufung (game = Spiel/Launcher, app = sonstiges Programm). Verknüpfungen werden nur gelesen, nie verändert. */
function startMenuApps() {
  if (!WIN) return [];
  const files = []; for (const d of startMenuDirs()) walkLinks(d, 3, files);
  const out = [];
  for (const lnk of files) {
    let sc; try { sc = shell.readShortcutLink(lnk); } catch (e) { continue; }
    const target = sc && sc.target; if (!target || !/\.exe$/i.test(target) || !fs.existsSync(target)) continue;
    const name = pcs.cleanName(path.basename(lnk)); let cls = pcs.classifyLink(name, target); if (cls === 'skip') continue;
    // Kein Spiel am Namen erkannt: an den Dateien im Programmordner prüfen (Unity, Unreal, Steam-DLLs, Anti-Cheat …)
    if (cls === 'app' && pcs.looksLikeGame(dirNames(path.dirname(target)), target)) cls = 'game';
    out.push({ id: 'lnk-' + crypto.createHash('sha1').update(lnk.toLowerCase()).digest('hex').slice(0, 10), kind: 'lnk', name, lnk, path: target, iconSource: target, image: null, installed: true, game: cls === 'game' });
  }
  return out;
}

const dirNames = (dir) => { try { return new Set(fs.readdirSync(dir).map((n) => n.toLowerCase())); } catch (e) { return new Set(); } };
const SKIP_DIRS = /^(common files|windows.*|microsoft.*|internet explorer|reference assemblies|dotnet|windowsapps|modifiablewindowsapps|steam|steamlibrary|epic games launcher|launcher|epic online services|nvidia.*|amd|intel.*|realtek|java|git|nodejs|python.*|7-zip|vlc|obs.*|discord|google|mozilla.*|adobe.*|office.*|visual studio.*|msbuild|windows nt|uninstall information|packages|temp|\$recycle\.bin|system volume information|users|programdata)$/i;
let folderCache = { at: 0, list: [] };
/** Spiele in typischen Installationsordnern aller Laufwerke finden (Games, Program Files, XboxGames, Epic/GOG/EA/Riot/Ubisoft/Rockstar). Nur Ordner lesen, nichts ändern. */
function scanGameFolders() {
  if (!WIN) return [];
  if (Date.now() - folderCache.at < 600000) return folderCache.list;
  const roots = [];
  for (const L of 'CDEFGHIJKLMNOPQRSTUVWXYZ') {
    const d = L + ':\\'; if (!fs.existsSync(d)) continue;
    for (const n of ['Games', 'Spiele', 'Juegos', 'Jeux', 'Program Files', 'Program Files (x86)', 'XboxGames', 'Epic Games', 'GOG Games', 'Riot Games', 'EA Games', 'Origin Games', 'Rockstar Games', 'Ubisoft', path.join('Ubisoft', 'Ubisoft Game Launcher', 'games'), 'Battle.net', 'Blizzard']) { const r = path.join(d, n); if (fs.existsSync(r)) roots.push(r); }
  }
  const out = [], seen = new Set();
  for (const root of roots) {
    let subs; try { subs = fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory()).slice(0, 500); } catch (e) { continue; }
    for (const sub of subs) {
      if (SKIP_DIRS.test(sub.name)) continue;
      const base = path.join(root, sub.name); if (/steamapps/i.test(base)) continue;
      for (const dir of [base, path.join(base, 'Content')]) {
        let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { continue; }
        const names = new Set(ents.map((e) => e.name.toLowerCase()));
        const files = ents.filter((e) => e.isFile() && /\.exe$/i.test(e.name)).slice(0, 40).map((e) => { let size = 0; try { size = fs.statSync(path.join(dir, e.name)).size; } catch (x) { /* egal */ } return { name: e.name, size }; });
        const exe = pcs.pickMainExe(files, sub.name); if (!exe) continue;
        const full = path.join(dir, exe); if (seen.has(full.toLowerCase()) || !pcs.looksLikeGame(names, full)) continue;
        seen.add(full.toLowerCase());
        out.push({ id: 'dir-' + crypto.createHash('sha1').update(full.toLowerCase()).digest('hex').slice(0, 10), kind: 'exe', name: pcs.cleanName(sub.name), path: full, iconSource: full, image: null, installed: true, auto: true });
        break;
      }
    }
  }
  folderCache = { at: Date.now(), list: out }; return out;
}

/* ---------- Symbole der Programme: echtes Programm-Symbol statt Anfangsbuchstabe ---------- */
const iconDir = () => path.join(app.getPath('userData'), 'pc-icons');
const iconMemo = new Map();
/** Mittlere Farbe des Symbols, abgedunkelt: Hintergrund der Kachel passt dann zum Spiel. */
function tintOf(img) {
  const b = img.toBitmap(); let r = 0, g = 0, bl = 0, n = 0;
  for (let i = 0; i + 3 < b.length; i += 16) { if (b[i + 3] > 128) { bl += b[i]; g += b[i + 1]; r += b[i + 2]; n++; } }
  if (!n) return '#2a2a3a';
  const mix = (c, k) => Math.round((c / n) * 0.5 + k * 0.5);
  return '#' + [mix(r, 16), mix(g, 16), mix(bl, 24)].map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('');
}
async function iconFor(src) {
  if (!WIN || !src || !fs.existsSync(src)) return null;
  const key = crypto.createHash('sha1').update(src.toLowerCase()).digest('hex').slice(0, 12), file = path.join(iconDir(), key + '.png'), meta = file + '.json';
  if (iconMemo.has(key)) return iconMemo.get(key);
  let res = null;
  try {
    if (fs.existsSync(file) && fs.existsSync(meta)) res = { file, tint: JSON.parse(fs.readFileSync(meta, 'utf8')).tint };
    else {
      let img = null;
      try { img = await nativeImage.createThumbnailFromPath(src, { width: 256, height: 256 }); } catch (e) { /* ältere Windows-Version */ }
      if (!img || img.isEmpty()) img = await app.getFileIcon(src, { size: 'large' });
      if (img && !img.isEmpty()) { fs.mkdirSync(iconDir(), { recursive: true }); const tint = tintOf(img); fs.writeFileSync(file, img.toPNG()); fs.writeFileSync(meta, JSON.stringify({ tint })); res = { file, tint }; }
    }
  } catch (e) { res = null; }
  iconMemo.set(key, res); return res;
}
/** Produktname und Beschreibung aus den Dateieigenschaften einer .exe (Windows). Damit heißt "game.exe" später richtig. */
async function exeInfo(file) {
  if (!WIN) return { product: '', description: '' };
  const r = await run(path.join(SYS32, 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', '$v=(Get-Item -LiteralPath $env:FS_EXE).VersionInfo; "$($v.ProductName)|$($v.FileDescription)"'], { env: Object.assign({}, process.env, { FS_EXE: file }), timeout: 8000 });
  const [product, description] = r.out.trim().split('|'); return { product: product || '', description: description || '' };
}

/** Logo einer Microsoft-Store-App (Minecraft, Roblox): aus dem Manifest des Pakets, größte Version. */
async function uwpLogo(pkg) {
  if (!WIN || !/^[A-Za-z0-9._-]+$/.test(pkg || '')) return null;
  const r = await run(path.join(SYS32, 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command',
    "$p=Get-AppxPackage -Name $env:FS_PKG | Select-Object -First 1; if(-not $p){exit}; $m=[xml](Get-Content -LiteralPath (Join-Path $p.InstallLocation 'AppxManifest.xml')); $a=@($m.Package.Applications.Application)[0]; $l=$a.VisualElements.Square150x150Logo; if(-not $l){$l=$a.VisualElements.Square44x44Logo}; if(-not $l){exit}; $f=Join-Path $p.InstallLocation $l; $d=Split-Path $f; $b=[IO.Path]::GetFileNameWithoutExtension($f); Get-ChildItem -LiteralPath $d -Filter ($b+'*.png') | Sort-Object Length -Descending | Select-Object -First 1 -ExpandProperty FullName"], { env: Object.assign({}, process.env, { FS_PKG: pkg }) });
  const f = r.out.trim().split(/\r?\n/)[0]; return f && fs.existsSync(f) ? f : null;
}
async function pcGames(custom) {
  const mine = [];
  for (const c of custom || []) if (c && (c.path || c.lnk)) mine.push({ id: c.id, kind: c.lnk ? 'lnk' : 'exe', name: pcs.cleanName(c.name), path: c.path, lnk: c.lnk || null, iconSource: c.path, image: c.image || null, installed: fs.existsSync(c.lnk || c.path), custom: true, scan: c.scan || null });
  const steam = (await steamGames()).map((g) => Object.assign(g, { art: 'cover' }));
  const menu = startMenuApps().filter((a) => a.game);
  // Reihenfolge entscheidet bei Doppelten: eigene Einträge, dann Steam, Epic, bekannte Launcher, Startmenü, Installationsordner
  const list = pcs.dedupe([...mine, ...steam, ...epicGames(), ...launcherApps(), ...menu, ...scanGameFolders()]).filter((g) => !pcs.isSelf(g.name, g.path, process.execPath));
  for (const g of list) if (g.kind === 'uwp' && !g.image && !g.iconSource) { const pkg = g.pkg || (g.aumid || '').split('_')[0]; const f = await uwpLogo(pkg).catch(() => null); if (f) g.iconSource = f; }
  const todo = list.filter((g) => !g.image && g.iconSource);
  for (let i = 0; i < todo.length; i += 4) await Promise.all(todo.slice(i, i + 4).map(async (g) => { const m = await iconFor(g.iconSource); if (m) { g.image = m.file; g.tint = m.tint; g.art = 'icon'; } }));
  for (const g of list) if (g.kind !== 'steam' && g.kind !== 'epic') g.name = pcs.cleanName(g.name);
  return list.sort((x, y) => x.name.localeCompare(y.name, undefined, { sensitivity: 'base' }));
}
/** Sonstige Programme aus dem Startmenü zum Hinzufügen (ohne die schon gefundenen). */
function pcApps(known) {
  const have = new Set((known || []).map((g) => g.id));
  return startMenuApps().filter((a) => !a.game && !have.has(a.id)).map((a) => ({ id: a.id, name: a.name, lnk: a.lnk, path: a.path })).sort((x, y) => x.name.localeCompare(y.name));
}
/** PC-Spiel starten. onExit wird gerufen, wenn das Spiel (bei .exe) wieder beendet ist. */
function launchPc(g, onStart, onExit) {
  if (!g) return { ok: false };
  if (g.kind === 'steam') { if (!/^\d+$/.test(g.appid)) return { ok: false }; shell.openExternal('steam://rungameid/' + g.appid); onStart(); return { ok: true, external: true }; }
  if (g.kind === 'epic') { shell.openExternal('com.epicgames.launcher://apps/' + encodeURIComponent(g.appName) + '?action=launch&silent=true'); onStart(); return { ok: true, external: true }; }
  if (g.kind === 'uwp') { if (!/^[A-Za-z0-9._!-]+$/.test(g.aumid)) return { ok: false }; spawn(path.join(process.env.SystemRoot || 'C:\\Windows', 'explorer.exe'), ['shell:AppsFolder\\' + g.aumid], { detached: true, stdio: 'ignore' }).unref(); onStart(); return { ok: true, external: true }; }
  if (g.kind === 'lnk') {
    if (!g.lnk || !/\.lnk$/i.test(g.lnk) || !fs.existsSync(g.lnk)) return { ok: false, error: 'notFound' };
    shell.openPath(g.lnk); onStart(); return { ok: true, external: true };
  }
  if (g.kind === 'exe') {
    if (!fs.existsSync(g.path) || !/\.exe$/i.test(g.path)) return { ok: false, error: 'notFound' };
    return new Promise((resolve) => {
      let child;
      try { child = spawn(g.path, [], { cwd: path.dirname(g.path), detached: true, stdio: 'ignore' }); } catch (e) { resolve({ ok: false, error: e.message }); return; }
      child.once('error', (e) => resolve({ ok: false, error: e.message }));
      child.once('spawn', () => { onStart(); resolve({ ok: true }); });
      child.once('exit', () => onExit());
    });
  }
  return { ok: false };
}
module.exports = { wifiList, wifiStatus, wifiConnect, openSettings, projectMode, displays, moveToDisplay, scan, defenderPath, pcGames, pcApps, exeInfo, iconFor, launchPc, parseNetworks, parseVdf };
