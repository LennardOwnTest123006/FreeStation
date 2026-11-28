'use strict';
const { app, BrowserWindow, ipcMain, protocol, dialog, Menu, session, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { validateGame } = require('../shared/validate-game');
const { locales, resolveLang, GAME_KEYS } = require('../shared/locales');
const semver = require('../shared/semver');
const store = require('./store');
const updater = require('./updater');
const account = require('./account');
const media = require('./media');
// Version dieses App-Pakets (nach einem Update die neue Version, nicht die installierte).
const VERSION = require('../../package.json').version;

// Eigener Datenordner für Tests (FS_USER_DATA), sonst der normale Windows-Ordner (%APPDATA%\FreeStation).
if (process.env.FS_USER_DATA) app.setPath('userData', process.env.FS_USER_DATA);

const BUNDLED_DIR = path.join(__dirname, '..', '..', 'games');
const userGamesDir = () => path.join(app.getPath('userData'), 'games');
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
const CHIAKI_URL = 'https://github.com/chiaki-ng/chiaki-ng';

/* ---------- Einstellungen ---------- */
const DEFAULTS = { lang: 'system', sound: true, fullscreen: true, renderer: 'auto', highPerf: true, tutorialDone: false, chiakiPath: '',
  vibration: true, vibStrength: 'medium', uiHaptics: true, clock: 'system', autoUpdate: true, saves: {}, achievements: {}, stats: {},
  account: null, cloud: true, online: true, gameOpts: {}, saveTimes: {}, lastSync: null };
function readSettings() {
  try { return Object.assign({}, DEFAULTS, JSON.parse(fs.readFileSync(settingsFile(), 'utf8'))); }
  catch (e) { return Object.assign({}, DEFAULTS); }
}
function writeSettings(s) {
  try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(s, null, 1)); }
  catch (e) { console.error('Einstellungen nicht gespeichert:', e.message); }
}
// System-Sprache: die bevorzugten Windows-Sprachen der Reihe nach, die erste, die FreeStation kann.
function systemLang() {
  let list = [];
  try { list = app.getPreferredSystemLanguages() || []; } catch (e) {}
  for (const l of list) { const r = resolveLang(l); if (r !== 'en' || /^en/i.test(l)) return r; }
  return resolveLang(app.getLocale());
}
// Regionales Format (Uhrzeit, Datum) aus den Windows-Einstellungen, z. B. de-DE = 24 Stunden.
function systemLocale() {
  let l = '';
  try { l = app.getSystemLocale(); } catch (e) { /* ältere Electron-Version */ }
  try { if (l && Intl.DateTimeFormat.supportedLocalesOf([l]).length) return l; } catch (e) { /* ungültiger Code wie "C" */ }
  return app.getLocale();
}
const updatesDir = () => path.join(app.getPath('userData'), 'updates');
let updateReady = null;
let currentGame = null, syncTimer = null, syncError = null, lastPresence = null;
// Einstellungen für die Oberfläche: ohne Sitzungs-Token.
function forRenderer(s) { const c = Object.assign({}, s); c.account = s.account ? { username: s.account.username, displayName: s.account.displayName, isAdmin: !!s.account.isAdmin } : null; return c; }
const gameOpt = (s, id, k) => ((s.gameOpts || {})[id] || {})[k];
function touch(s, id) { s.saveTimes = s.saveTimes || {}; s.saveTimes[id] = new Date().toISOString(); }
function scheduleSync(ms) { clearTimeout(syncTimer); syncTimer = setTimeout(() => sync(false), ms || 4000); }
/** Cloud-Speicher: erst laden und zusammenführen (beim Anmelden/Start), dann alles hochladen. */
async function sync(pull) {
  const s = readSettings();
  if (!s.account || s.cloud === false) return;
  try {
    if (pull) { const r = await account.api('saves_get', { token: s.account.token }); account.mergeIntoLocal(s, r.saves); }
    await account.api('saves_put', { token: s.account.token, saves: account.collectLocal(s) });
    s.lastSync = new Date().toISOString(); syncError = null; writeSettings(s);
    if (pull && win && !win.isDestroyed()) win.webContents.send('fs:synced', { settings: forRenderer(s) });
  } catch (e) {
    syncError = e.code || e.message;
    if (e.code === 'not_logged_in') { s.account = null; writeSettings(s); }
  }
}
function submitScore(id, score) {
  const s = readSettings();
  if (!s.account || s.online === false || gameOpt(s, id, 'online') === false) return;
  account.api('score_submit', { token: s.account.token, game_id: id, score }).catch(() => {});
}
/** Online-Status: alle 60 Sekunden "ich bin da" (und welches Spiel), nur wenn Online an ist. */
let hbTimer = null;
async function heartbeat() {
  clearTimeout(hbTimer); hbTimer = setTimeout(heartbeat, 60000);
  const s = readSettings();
  if (!s.account || s.online === false) { lastPresence = null; return; }
  const game = currentGame && gameOpt(s, currentGame, 'online') !== false ? currentGame : null;
  try { lastPresence = await account.api('presence', { token: s.account.token, game_id: game }); if (win && !win.isDestroyed()) win.webContents.send('fs:presence', lastPresence); } catch (e) { /* offline */ }
}
async function downloadUpdate() {
  try {
    const r = await updater.download(VERSION, updatesDir(), (p) => { if (win && !win.isDestroyed()) win.webContents.send('fs:update-progress', p); });
    if (r.ok) { updateReady = r.version; if (win && !win.isDestroyed()) win.webContents.send('fs:update-ready', r.version); }
    return r;
  } catch (e) { return { ok: false, error: e.message }; }
}
/** Beim Start: gibt es eine neuere Version, wird sie während der Start-Animation installiert und FreeStation startet neu. */
async function startupUpdate() {
  if (!readSettings().autoUpdate || process.env.FS_NO_STARTUP_UPDATE) return;
  try {
    const c = await Promise.race([updater.check(VERSION), new Promise((r) => setTimeout(() => r(null), 4000))]);
    if (!c || !c.available) return;
    if (win && !win.isDestroyed()) win.webContents.send('fs:update-installing', c.version);
    const r = await downloadUpdate();
    if (r && r.ok) { app.relaunch(); app.exit(0); }
    else if (win && !win.isDestroyed()) win.webContents.send('fs:update-installing', null);
  } catch (e) { if (win && !win.isDestroyed()) win.webContents.send('fs:update-installing', null); }
}
async function autoUpdate() {
  if (!readSettings().autoUpdate || updateReady) return;
  try { const c = await updater.check(VERSION); if (c.available) await downloadUpdate(); } catch (e) { /* offline: später erneut */ }
  setTimeout(autoUpdate, 6 * 3600 * 1000);
}
function effectiveLang(s) { return s.lang === 'system' || !locales[s.lang] ? systemLang() : s.lang; }

/* ---------- Grafik: vor dem Start setzen ---------- */
// WebGPU ist die Grafik der Spiele. Es läuft auf Vulkan, Direct3D 12 oder Metal (je nach System und Treiber).
// "Vulkan" schaltet zusätzlich Chromiums eigene Grafik (ANGLE + Compositor) auf Vulkan.
const boot = readSettings();
const features = [];
app.commandLine.appendSwitch('enable-unsafe-webgpu');
if (process.platform === 'linux') features.push('Vulkan');
if (boot.renderer === 'vulkan') {
  features.push('Vulkan', 'VulkanFromANGLE', 'DefaultANGLEVulkan');
  app.commandLine.appendSwitch('use-angle', 'vulkan');
  app.commandLine.appendSwitch('use-vulkan');
}
if (boot.highPerf) {
  app.commandLine.appendSwitch('force_high_performance_gpu');
  app.commandLine.appendSwitch('disable-renderer-backgrounding');
  app.commandLine.appendSwitch('disable-background-timer-throttling');
}
if (features.length) app.commandLine.appendSwitch('enable-features', [...new Set(features)].join(','));
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// Spiele-Dateien werden über fsgame://<id>/<datei> geladen: in einer Sandbox, ohne Internet.
protocol.registerSchemesAsPrivileged([
  { scheme: 'fsgame', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

const MIME = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.wgsl': 'text/plain; charset=utf-8',
};
// Spiele dürfen nur auf sich selbst zugreifen. Kein Internet = keine Werbung, kein Tracking.
const GAME_CSP = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; " +
  "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; " +
  "font-src 'self' data:; connect-src 'self' data: blob:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";

let win = null;
let gameOpen = false;
let escTimer = null;
let games = new Map(); // id -> { dir, manifest, source }

/* ---------- Spiele finden und prüfen ---------- */
function scanGames() {
  const found = new Map();
  for (const [root, source] of [[BUNDLED_DIR, 'bundled'], [userGamesDir(), 'user']]) {
    if (!fs.existsSync(root)) continue;
    for (const e of fs.readdirSync(root, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const dir = path.join(root, e.name);
      const r = validateGame(dir);
      if (!r.ok) { console.warn('Spiel übersprungen (' + e.name + '):', r.errors.join('; ')); continue; }
      const prev = found.get(r.manifest.id);
      if (prev && !semver.gt(r.manifest.version, prev.manifest.version)) continue; // neuere Version gewinnt (Store-Update vor mitgeliefert)
      found.set(r.manifest.id, { dir, manifest: r.manifest, source });
    }
  }
  games = found;
}
function publicGame(id, g) {
  const m = g.manifest;
  const url = (f) => (f && fs.existsSync(path.join(g.dir, f)) ? `fsgame://${id}/${f.split('/').map(encodeURIComponent).join('/')}` : null);
  const icon = m.icon || ['icon.svg', 'icon.png', 'icon.jpg', 'icon.webp', 'thumbnail.png'].find((f) => fs.existsSync(path.join(g.dir, f)));
  const ldir = path.join(g.dir, 'locales');
  const own = fs.existsSync(ldir) ? fs.readdirSync(ldir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [];
  return {
    id, title: m.title, description: m.description, author: m.author, version: m.version, license: m.license,
    ageRating: m.ageRating, tags: m.tags || [], entry: m.entry, source: g.source, controls: m.controls || [],
    graphics: m.graphics || null, locales: own,
    achievements: Array.isArray(m.achievements) ? m.achievements.map((a) => ({ id: a.id, name: a.name, description: a.description || '' })) : [],
    icon: url(icon), banner: url(m.banner), logo: url(m.logo),
  };
}
const gameList = () => [...games].map(([id, g]) => publicGame(id, g));

/* ---------- Apps: chiaki-ng (Remote Play) ----------
 * chiaki-ng ist ein eigenes, freies Programm (AGPL-3.0). FreeStation enthält keinen Code davon,
 * es startet das installierte Programm nur, so wie ein Startmenü. */
function chiakiCandidates() {
  const s = readSettings();
  const list = [];
  if (s.chiakiPath) list.push({ cmd: s.chiakiPath, args: [] });
  if (process.platform === 'win32') {
    for (const base of [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs')]) {
      if (base) list.push({ cmd: path.join(base, 'chiaki-ng', 'chiaki.exe'), args: [] });
    }
  } else if (process.platform === 'darwin') {
    list.push({ cmd: '/Applications/chiaki-ng.app/Contents/MacOS/chiaki', args: [] });
  } else {
    list.push({ cmd: '/usr/bin/chiaki', args: [] }, { cmd: '/usr/local/bin/chiaki', args: [] });
    const flat = ['/var/lib/flatpak/app/io.github.streetpea.Chiaki4deck', path.join(app.getPath('home'), '.local/share/flatpak/app/io.github.streetpea.Chiaki4deck')];
    if (flat.some((p) => fs.existsSync(p))) list.push({ cmd: '/usr/bin/flatpak', args: ['run', 'io.github.streetpea.Chiaki4deck'], marker: true });
  }
  return list;
}
function findChiaki() { return chiakiCandidates().find((c) => c.marker || fs.existsSync(c.cmd)) || null; }
function appList() {
  const c = findChiaki();
  return [{ id: 'chiaki-ng', name: 'chiaki-ng', installed: !!c, path: c ? c.cmd : '', website: CHIAKI_URL, license: 'AGPL-3.0' }];
}

/* ---------- Fenster ---------- */
function createWindow() {
  const settings = readSettings();
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 960, minHeight: 540,
    fullscreen: settings.fullscreen !== false,
    backgroundColor: '#0b0b0f',
    title: 'FreeStation',
    icon: path.join(__dirname, '..', '..', 'build', 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true,
      backgroundThrottling: !settings.highPerf,
    },
  });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => { win.show(); updater.confirm(updatesDir(), VERSION); startupUpdate(); setTimeout(autoUpdate, 30000); setTimeout(() => { sync(true); heartbeat(); }, 2500); setInterval(() => sync(false), 5 * 60000); });
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });

  // Tasten, die auch aus dem Spiel heraus funktionieren.
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); event.preventDefault(); return; }
    if (input.type === 'keyDown' && input.control && input.key.toLowerCase() === 'q') { app.quit(); return; }
    if (input.type === 'keyDown' && !input.isAutoRepeat && (input.key === 'F1' || input.key === 'Home')) {
      win.webContents.send('fs:home'); event.preventDefault(); return;
    }
    if (input.key === 'Escape' && gameOpen) {
      if (input.type === 'keyDown' && !input.isAutoRepeat && !escTimer) {
        escTimer = setTimeout(() => { escTimer = null; if (win && !win.isDestroyed()) win.webContents.send('fs:exit-game'); }, 700);
      } else if (input.type === 'keyUp' && escTimer) { clearTimeout(escTimer); escTimer = null; }
    }
  });
  win.on('enter-full-screen', () => win.webContents.send('fs:fullscreen', true));
  win.on('leave-full-screen', () => win.webContents.send('fs:fullscreen', false));
  win.on('closed', () => { win = null; });
  media.setup(win, (st) => { if (win && !win.isDestroyed()) win.webContents.send('fs:media-state', st); }, () => { if (win && !win.isDestroyed()) win.webContents.send('fs:home'); });
}

/* ---------- Kommunikation mit der Oberfläche ---------- */
function setupIpc() {
  ipcMain.handle('fs:boot', () => {
    const s = readSettings();
    return { settings: forRenderer(s), lang: effectiveLang(s), systemLang: systemLang(), systemLocale: systemLocale(), locales, gameKeys: GAME_KEYS,
      games: gameList(), apps: appList(), fullscreen: win ? win.isFullScreen() : false, version: VERSION, platform: process.platform, storeUrl: require('../shared/store-config').url };
  });
  ipcMain.handle('fs:set-settings', (_e, patch) => {
    const s = readSettings();
    if (patch && typeof patch === 'object') {
      if (typeof patch.lang === 'string' && (patch.lang === 'system' || locales[patch.lang])) s.lang = patch.lang;
      for (const k of ['sound', 'fullscreen', 'highPerf', 'tutorialDone', 'vibration', 'uiHaptics', 'autoUpdate']) if (typeof patch[k] === 'boolean') s[k] = patch[k];
      if (['low', 'medium', 'high'].includes(patch.vibStrength)) s.vibStrength = patch.vibStrength;
      if (['system', '24', '12'].includes(patch.clock)) s.clock = patch.clock;
      if (patch.renderer === 'auto' || patch.renderer === 'vulkan') s.renderer = patch.renderer;
    }
    writeSettings(s);
    return { settings: forRenderer(s), lang: effectiveLang(s) };
  });
  ipcMain.handle('fs:gpu', async () => {
    let info = {};
    try { info = await app.getGPUInfo('basic'); } catch (e) {}
    const dev = (info.gpuDevice || []).find((d) => d.active) || (info.gpuDevice || [])[0] || {};
    return { status: app.getGPUFeatureStatus(), device: dev, renderer: readSettings().renderer, running: boot.renderer, highPerf: boot.highPerf };
  });
  ipcMain.handle('fs:system', () => ({ systemLang: systemLang(), locale: systemLocale(), lang: effectiveLang(readSettings()) }));
  ipcMain.handle('fs:restart', () => { app.relaunch(); app.exit(0); });
  ipcMain.handle('fs:set-fullscreen', (_e, on) => { if (win) win.setFullScreen(!!on); return win ? win.isFullScreen() : false; });
  ipcMain.handle('fs:game-open', (_e, open, id) => {
    gameOpen = !!open; currentGame = open && typeof id === 'string' ? id : null;
    if (!gameOpen && escTimer) { clearTimeout(escTimer); escTimer = null; }
    heartbeat();
    if (!gameOpen) scheduleSync(500);
  });
  ipcMain.handle('fs:save-game', (_e, id, data) => {
    if (!games.has(id) || !data || typeof data !== 'object') return false;
    const s = readSettings();
    if (gameOpt(s, id, 'autosave') === false) return false; // Speichern für dieses Spiel ausgeschaltet
    const prevBest = (s.saves[id] || {}).best;
    const merged = Object.assign({}, s.saves[id] || {}, data);
    if (JSON.stringify(merged).length > 20000) return false;
    s.saves[id] = merged; touch(s, id); writeSettings(s);
    if (typeof data.best === 'number' && data.best !== prevBest) submitScore(id, data.best);
    scheduleSync();
    return true;
  });
  // Erfolge: nur IDs, die das Spiel im Manifest angemeldet hat.
  ipcMain.handle('fs:award', (_e, id, ach) => {
    const g = games.get(id);
    if (!g || !Array.isArray(g.manifest.achievements) || !g.manifest.achievements.some((a) => a.id === ach)) return { ok: false };
    const s = readSettings(); const list = s.achievements[id] || (s.achievements[id] = []);
    if (list.includes(ach)) return { ok: true, isNew: false, achievements: s.achievements };
    list.push(ach); touch(s, id); writeSettings(s); scheduleSync(); return { ok: true, isNew: true, achievements: s.achievements };
  });
  // Spielzeit und "zuletzt gespielt"
  ipcMain.handle('fs:played', (_e, id, ms) => {
    if (!games.has(id) || typeof ms !== 'number' || ms < 0) return null;
    const s = readSettings(); const st = s.stats[id] || (s.stats[id] = { plays: 0, ms: 0, last: 0 });
    st.plays += 1; st.ms += Math.min(ms, 24 * 3600 * 1000); st.last = Date.now(); touch(s, id); writeSettings(s); scheduleSync(300); return s.stats;
  });
  /* ---------- Store ---------- */
  ipcMain.handle('fs:store-catalog', async () => {
    try { return { ok: true, games: await store.catalog() }; } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('fs:store-install', async (_e, id) => {
    if (typeof id !== 'string' || !/^[a-z0-9-]{3,40}$/.test(id)) return { ok: false, error: 'id' };
    try {
      const version = await store.install(id, userGamesDir(), path.join(app.getPath('userData'), 'tmp'), (p) => { if (win && !win.isDestroyed()) win.webContents.send('fs:store-progress', { id, p }); });
      scanGames();
      return { ok: true, version, game: games.has(id) ? publicGame(id, games.get(id)) : null, games: gameList() };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('fs:uninstall', (_e, id) => {
    const g = games.get(id);
    if (!g || g.source !== 'user') return { ok: false };
    fs.rmSync(g.dir, { recursive: true, force: true }); scanGames();
    return { ok: true, games: gameList() };
  });

  /* ---------- Updates für FreeStation ---------- */
  ipcMain.handle('fs:update-check', async () => {
    try { return Object.assign({ ok: true, current: VERSION }, await updater.check(VERSION)); } catch (e) { return { ok: false, current: VERSION, error: e.message }; }
  });
  ipcMain.handle('fs:update-download', () => downloadUpdate());
  ipcMain.handle('fs:update-restart', () => { app.relaunch(); app.exit(0); });

  /* ---------- Konto, Cloud-Speicher, Online ---------- */
  const pubAccount = (s) => (s.account ? { username: s.account.username, displayName: s.account.displayName, isAdmin: !!s.account.isAdmin } : null);
  ipcMain.handle('fs:account', () => { const s = readSettings(); return { account: pubAccount(s), cloud: s.cloud !== false, online: s.online !== false, lastSync: s.lastSync, syncError, presence: lastPresence }; });
  async function signedIn(r) {
    const s = readSettings(); s.account = { token: r.token, username: r.account.username, displayName: r.account.displayName, isAdmin: r.account.isAdmin }; writeSettings(s);
    await sync(true); heartbeat();
    const s2 = readSettings(); return { ok: true, account: pubAccount(s2), lastSync: s2.lastSync };
  }
  ipcMain.handle('fs:login', async (_e, username, password) => {
    try { return await signedIn(await account.api('login', { username, password })); } catch (e) { return { ok: false, error: e.code || e.message }; }
  });
  ipcMain.handle('fs:register', async (_e, username, displayName, password) => {
    try { return await signedIn(await account.api('register', { username, displayName, password })); } catch (e) { return { ok: false, error: e.code || e.message }; }
  });
  ipcMain.handle('fs:logout', async () => {
    const s = readSettings();
    if (s.account) { await sync(false).catch(() => {}); account.api('offline', { token: s.account.token }).catch(() => {}); account.api('logout', { token: s.account.token }).catch(() => {}); }
    s.account = null; s.lastSync = null; writeSettings(s); lastPresence = null; return { ok: true };
  });
  ipcMain.handle('fs:sync', async () => { await sync(false); const s = readSettings(); return { lastSync: s.lastSync, syncError, settings: forRenderer(s) }; });
  ipcMain.handle('fs:scores', async (_e, gameId) => {
    try { const s = readSettings(); return await account.api('scores_top', { game_id: gameId, token: s.account && s.account.token }); } catch (e) { return { ok: false, error: e.code || e.message }; }
  });
  ipcMain.handle('fs:game-opts', (_e, id, patch) => {
    const s = readSettings(); s.gameOpts = s.gameOpts || {}; const o = s.gameOpts[id] || (s.gameOpts[id] = {});
    for (const k of ['vibration', 'online', 'autosave']) if (patch && typeof patch[k] === 'boolean') o[k] = patch[k];
    writeSettings(s); return s.gameOpts;
  });
  ipcMain.handle('fs:set-net', (_e, patch) => {
    const s = readSettings(); for (const k of ['cloud', 'online']) if (patch && typeof patch[k] === 'boolean') s[k] = patch[k]; writeSettings(s);
    heartbeat(); return { cloud: s.cloud, online: s.online };
  });

  /* ---------- Medien-Apps (Browser, YouTube, Twitch …) ---------- */
  ipcMain.handle('fs:media-open', (_e, appId, url) => { const r = media.open(appId, url); gameOpen = !!(r.ok && !r.external); return r; });
  ipcMain.handle('fs:media-close', () => { media.close(); gameOpen = false; return { ok: true }; });
  ipcMain.handle('fs:media-nav', (_e, cmd, arg) => media.nav(cmd, typeof arg === 'string' ? arg.slice(0, 2000) : ''));
  ipcMain.handle('fs:media-visible', (_e, v) => media.setVisible(v));
  ipcMain.handle('fs:media-key', (_e, code) => { if (['Up', 'Down', 'Left', 'Right', 'Enter', 'Escape', 'Backspace', 'Space', 'Tab'].includes(code)) media.key(code); });

  ipcMain.handle('fs:quit', () => app.quit());

  ipcMain.handle('fs:add-game', async () => {
    const pick = await dialog.showOpenDialog(win, { properties: ['openDirectory'], title: 'FreeStation' });
    if (pick.canceled || !pick.filePaths[0]) return { canceled: true };
    const r = validateGame(pick.filePaths[0]);
    if (!r.ok) return { ok: false, errors: r.errors, warnings: r.warnings };
    if (games.has(r.manifest.id)) return { ok: false, errors: ['Ein Spiel mit der id "' + r.manifest.id + '" gibt es schon.'], warnings: [] };
    fs.mkdirSync(userGamesDir(), { recursive: true });
    fs.cpSync(pick.filePaths[0], path.join(userGamesDir(), r.manifest.id), { recursive: true, dereference: false });
    scanGames();
    return { ok: true, warnings: r.warnings, game: publicGame(r.manifest.id, games.get(r.manifest.id)), games: gameList() };
  });

  ipcMain.handle('fs:apps', () => appList());
  ipcMain.handle('fs:locate-app', async () => {
    const filters = process.platform === 'win32' ? [{ name: 'chiaki-ng', extensions: ['exe'] }] : [];
    const pick = await dialog.showOpenDialog(win, { properties: ['openFile'], title: 'chiaki-ng', filters });
    if (pick.canceled || !pick.filePaths[0]) return appList();
    const s = readSettings(); s.chiakiPath = pick.filePaths[0]; writeSettings(s);
    return appList();
  });
  ipcMain.handle('fs:launch-app', (_e, id) => {
    if (id !== 'chiaki-ng') return { ok: false };
    const c = findChiaki();
    if (!c) return { ok: false, error: 'notFound' };
    return new Promise((resolve) => {
      let child;
      try { child = spawn(c.cmd, c.args, { detached: true, stdio: 'ignore', windowsHide: false }); }
      catch (e) { resolve({ ok: false, error: e.message }); return; }
      child.once('error', (e) => resolve({ ok: false, error: e.message }));
      child.once('spawn', () => {
        if (win) { if (win.isFullScreen()) win.setFullScreen(false); win.minimize(); }
        resolve({ ok: true });
      });
      child.once('exit', () => { if (win && !win.isDestroyed()) { win.restore(); win.focus(); if (readSettings().fullscreen) win.setFullScreen(true); } });
    });
  });
  ipcMain.handle('fs:open-website', (_e, id) => { if (id === 'chiaki-ng') shell.openExternal(CHIAKI_URL); });
}

/* ---------- Start ---------- */
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    scanGames();
    protocol.handle('fsgame', async (request) => {
      try {
        const url = new URL(request.url);
        const g = games.get(url.hostname);
        if (!g) return new Response('Not found', { status: 404 });
        const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || g.manifest.entry;
        const file = path.resolve(g.dir, rel);
        if (file !== g.dir && !file.startsWith(g.dir + path.sep)) return new Response('Forbidden', { status: 403 });
        const data = await fs.promises.readFile(file);
        return new Response(data, { headers: {
          'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
          'Content-Security-Policy': GAME_CSP, 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store',
        } });
      } catch (e) { return new Response('Not found', { status: 404 }); }
    });
    // Kamera, Mikrofon, Standort usw. sind verboten. Nur Vollbild ist erlaubt.
    session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(permission === 'fullscreen'));
    session.defaultSession.setPermissionCheckHandler(() => false);
    setupIpc();
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => app.quit());
  // Beim Schließen: Spielstände noch in die Cloud sichern (höchstens 3 Sekunden warten).
  let quitting = false;
  app.on('before-quit', (e) => {
    if (quitting) return;
    const s = readSettings(); if (!s.account) return;
    e.preventDefault(); quitting = true;
    Promise.race([Promise.all([sync(false), account.api('offline', { token: s.account.token }).catch(() => {})]), new Promise((r) => setTimeout(r, 3000))]).finally(() => app.quit());
  });
}
