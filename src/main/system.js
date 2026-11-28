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
const { shell, screen } = require('electron');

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
        out.push({ id: 'epic-' + j.AppName.replace(/[^A-Za-z0-9]/g, '').toLowerCase(), kind: 'epic', appName: j.AppName, name: j.DisplayName, image: null, installed: true });
      } catch (e) { /* überspringen */ }
    }
  } catch (e) { /* kein Epic */ }
  return out;
}
function launcherApps() {
  if (!WIN) return [];
  const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', pf = process.env.ProgramFiles || 'C:\\Program Files';
  const out = [];
  const mc = [path.join(pf86, 'Minecraft Launcher', 'MinecraftLauncher.exe'), path.join(pf, 'Minecraft Launcher', 'MinecraftLauncher.exe')].find((p) => fs.existsSync(p));
  if (mc) out.push({ id: 'minecraft', kind: 'exe', name: 'Minecraft Launcher', path: mc, image: null, installed: true });
  // Minecraft aus dem Microsoft Store / Xbox-App
  const pkgs = path.join(process.env.LOCALAPPDATA || '', 'Packages');
  if (!mc && fs.existsSync(path.join(pkgs, 'Microsoft.4297127D64EC6_8wekyb3d8bbwe'))) out.push({ id: 'minecraft', kind: 'uwp', name: 'Minecraft Launcher', aumid: 'Microsoft.4297127D64EC6_8wekyb3d8bbwe!Minecraft', image: null, installed: true });
  return out;
}
async function pcGames(custom) {
  const list = [...(await steamGames()), ...epicGames(), ...launcherApps()];
  for (const c of custom || []) if (c && c.path) list.push({ id: c.id, kind: 'exe', name: c.name, path: c.path, image: c.image || null, installed: fs.existsSync(c.path), custom: true, scan: c.scan || null });
  return list;
}
/** PC-Spiel starten. onExit wird gerufen, wenn das Spiel (bei .exe) wieder beendet ist. */
function launchPc(g, onStart, onExit) {
  if (!g) return { ok: false };
  if (g.kind === 'steam') { if (!/^\d+$/.test(g.appid)) return { ok: false }; shell.openExternal('steam://rungameid/' + g.appid); onStart(); return { ok: true, external: true }; }
  if (g.kind === 'epic') { shell.openExternal('com.epicgames.launcher://apps/' + encodeURIComponent(g.appName) + '?action=launch&silent=true'); onStart(); return { ok: true, external: true }; }
  if (g.kind === 'uwp') { if (!/^[A-Za-z0-9._!-]+$/.test(g.aumid)) return { ok: false }; spawn(path.join(process.env.SystemRoot || 'C:\\Windows', 'explorer.exe'), ['shell:AppsFolder\\' + g.aumid], { detached: true, stdio: 'ignore' }).unref(); onStart(); return { ok: true, external: true }; }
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
module.exports = { wifiList, wifiStatus, wifiConnect, openSettings, projectMode, displays, moveToDisplay, scan, defenderPath, pcGames, launchPc, parseNetworks, parseVdf };
