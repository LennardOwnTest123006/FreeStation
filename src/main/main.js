'use strict';
const { app, BrowserWindow, ipcMain, protocol, dialog, Menu, session } = require('electron');
const fs = require('fs');
const path = require('path');
const { validateGame } = require('../shared/validate-game');
const { locales, resolveLang } = require('../shared/locales');

// Spiele-Dateien werden über fsgame://<id>/<datei> geladen: in einer Sandbox, ohne Internet.
protocol.registerSchemesAsPrivileged([
  { scheme: 'fsgame', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const BUNDLED_DIR = path.join(__dirname, '..', '..', 'games');
const userGamesDir = () => path.join(app.getPath('userData'), 'games');
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};
// Spiele dürfen nur auf sich selbst zugreifen. Kein Internet = keine Werbung, kein Tracking.
const GAME_CSP = "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; " +
  "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; " +
  "font-src 'self' data:; connect-src 'self' data: blob:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";

let win = null;
let gameOpen = false;
let escTimer = null;
let games = new Map(); // id -> { dir, manifest, source }

/* ---------- Einstellungen ---------- */
function readSettings() {
  const defaults = { lang: resolveLang(app.getLocale()), sound: true, fullscreen: true, saves: {} };
  try { return Object.assign(defaults, JSON.parse(fs.readFileSync(settingsFile(), 'utf8'))); }
  catch (e) { return defaults; }
}
function writeSettings(s) {
  try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(s)); }
  catch (e) { console.error('Einstellungen nicht gespeichert:', e.message); }
}

/* ---------- Spiele finden und prüfen ---------- */
function scanGames() {
  const found = new Map();
  const roots = [[BUNDLED_DIR, 'bundled'], [userGamesDir(), 'user']];
  for (const [root, source] of roots) {
    if (!fs.existsSync(root)) continue;
    for (const e of fs.readdirSync(root, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const dir = path.join(root, e.name);
      const r = validateGame(dir);
      if (!r.ok) { console.warn('Spiel übersprungen (' + e.name + '):', r.errors.join('; ')); continue; }
      if (found.has(r.manifest.id)) continue; // mitgeliefertes Spiel hat Vorrang
      found.set(r.manifest.id, { dir, manifest: r.manifest, source });
    }
  }
  games = found;
}
function publicGame(id, g) {
  const m = g.manifest;
  const hasIcon = ['icon.svg', 'icon.png', 'icon.jpg', 'icon.webp', 'thumbnail.png', 'thumbnail.jpg']
    .find((f) => fs.existsSync(path.join(g.dir, f)));
  return {
    id, title: m.title, description: m.description, author: m.author, version: m.version, license: m.license,
    ageRating: m.ageRating, tags: m.tags || [], entry: m.entry, source: g.source,
    icon: hasIcon ? `fsgame://${id}/${hasIcon}` : null,
  };
}

/* ---------- Fenster ---------- */
function createWindow() {
  const settings = readSettings();
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 800, minHeight: 500,
    fullscreen: settings.fullscreen !== false,
    backgroundColor: '#0f0a1a',
    title: 'FreeStation',
    icon: path.join(__dirname, '..', '..', 'build', 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true,
    },
  });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  // Neue Fenster und fremde Seiten sind verboten.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });

  // Tasten, die auch aus dem Spiel heraus funktionieren sollen.
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); event.preventDefault(); return; }
    if (input.type === 'keyDown' && input.control && input.key.toLowerCase() === 'q') { app.quit(); return; }
    if (input.key === 'Escape' && gameOpen) {
      if (input.type === 'keyDown' && !input.isAutoRepeat && !escTimer) {
        escTimer = setTimeout(() => { escTimer = null; if (win && !win.isDestroyed()) win.webContents.send('fs:exit-game'); }, 700);
      } else if (input.type === 'keyUp' && escTimer) { clearTimeout(escTimer); escTimer = null; }
    }
  });
  win.on('enter-full-screen', () => win.webContents.send('fs:fullscreen', true));
  win.on('leave-full-screen', () => win.webContents.send('fs:fullscreen', false));
  win.on('closed', () => { win = null; });
}

/* ---------- Kommunikation mit der Oberfläche ---------- */
function setupIpc() {
  ipcMain.handle('fs:boot', () => ({
    settings: readSettings(),
    locales,
    games: [...games].map(([id, g]) => publicGame(id, g)),
    fullscreen: win ? win.isFullScreen() : false,
    version: app.getVersion(),
  }));
  ipcMain.handle('fs:set-settings', (_e, patch) => {
    const s = readSettings();
    if (patch && typeof patch === 'object') {
      if (typeof patch.lang === 'string' && locales[patch.lang]) s.lang = patch.lang;
      if (typeof patch.sound === 'boolean') s.sound = patch.sound;
      if (typeof patch.fullscreen === 'boolean') s.fullscreen = patch.fullscreen;
    }
    writeSettings(s); return s;
  });
  ipcMain.handle('fs:set-fullscreen', (_e, on) => { if (win) win.setFullScreen(!!on); return win ? win.isFullScreen() : false; });
  ipcMain.handle('fs:game-open', (_e, open) => { gameOpen = !!open; if (!gameOpen && escTimer) { clearTimeout(escTimer); escTimer = null; } });
  ipcMain.handle('fs:save-game', (_e, id, data) => {
    if (!games.has(id) || !data || typeof data !== 'object') return false;
    const s = readSettings();
    const merged = Object.assign({}, s.saves[id] || {}, data);
    if (JSON.stringify(merged).length > 20000) return false; // Spielstände bleiben klein
    s.saves[id] = merged; writeSettings(s); return true;
  });
  ipcMain.handle('fs:quit', () => app.quit());

  // Spiel hinzufügen = lokal veröffentlichen. Nur Gratis-Spiele kommen durch die Prüfung.
  ipcMain.handle('fs:add-game', async () => {
    const pick = await dialog.showOpenDialog(win, { properties: ['openDirectory'], title: 'FreeStation' });
    if (pick.canceled || !pick.filePaths[0]) return { canceled: true };
    const src = pick.filePaths[0];
    const r = validateGame(src);
    if (!r.ok) return { ok: false, errors: r.errors, warnings: r.warnings };
    if (games.has(r.manifest.id)) return { ok: false, errors: ['Ein Spiel mit der id "' + r.manifest.id + '" gibt es schon.'], warnings: [] };
    const target = path.join(userGamesDir(), r.manifest.id);
    fs.mkdirSync(userGamesDir(), { recursive: true });
    fs.cpSync(src, target, { recursive: true, dereference: false });
    scanGames();
    return { ok: true, warnings: r.warnings, game: publicGame(r.manifest.id, games.get(r.manifest.id)),
      games: [...games].map(([id, g]) => publicGame(id, g)) };
  });
}

/* ---------- Start ---------- */
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();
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

    // Gamepad und Ton erlauben, alles andere (Kamera, Mikro, Standort ...) verbieten.
    session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(permission === 'fullscreen'));
    session.defaultSession.setPermissionCheckHandler(() => false);

    setupIpc();
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => app.quit());
}
