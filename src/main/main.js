'use strict';
const { app, nativeTheme, BrowserWindow, ipcMain, protocol, dialog, Menu, session, shell, clipboard, safeStorage } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn, execFile } = require('child_process');
const backup = require('./backup');
const cloudsync = require('./cloudsync');
const ac = require('../shared/anticheat');
const { validateGame } = require('../shared/validate-game');
const { locales, resolveLang, GAME_KEYS } = require('../shared/locales');
const guides = require('../shared/guides');
const semver = require('../shared/semver');
const store = require('./store');
const updater = require('./updater');
const account = require('./account');
const media = require('./media');
const system = require('./system');
const pcscan = require('./pcscan');
const requests = require('./requests');
const modsLib = require('./mods');
const streamLib = require('./stream');
const remote = require('./remote');
// Version dieses App-Pakets (nach einem Update die neue Version, nicht die installierte).
const VERSION = require('../../package.json').version;

// Schutz: In der installierten App gibt es keine Entwicklerwerkzeuge und keine Debug-Schnittstelle (damit niemand Spielwerte von außen setzt).
// Entwickler starten aus dem Quellcode (npm start) oder mit FS_DEV=1.
if (app.isPackaged && !process.env.FS_DEV && process.argv.some((a) => /^--(remote-debugging|inspect|js-flags)/i.test(a))) app.exit(0);
// Eigener Datenordner für Tests (FS_USER_DATA), sonst der normale Windows-Ordner (%APPDATA%\FreeStation).
if (process.env.FS_USER_DATA) app.setPath('userData', process.env.FS_USER_DATA);

const BUNDLED_DIR = path.join(__dirname, '..', '..', 'games');
const userGamesDir = () => path.join(app.getPath('userData'), 'games');
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
const CHIAKI_URL = 'https://github.com/chiaki-ng/chiaki-ng';

/* ---------- Einstellungen ---------- */
const DEFAULTS = { lang: 'system', sound: true, fullscreen: true, renderer: 'auto', highPerf: true, tutorialDone: false, chiakiPath: '',
  vibration: true, vibStrength: 'medium', uiHaptics: true, clock: 'system', autoUpdate: true, saves: {}, achievements: {}, stats: {},
  account: null, profile: { name: '' }, localScores: {}, deviceId: null, ban: null, appeal: null, lbShare: true, lbSent: {}, lbCache: {}, lbLastUpload: 0, cloud: false, online: true, gameOpts: {}, saveTimes: {}, lastSync: null,
  volume: 0.8, audioOut: 'auto', tvMode: false, overscan: 0, inputMode: 'auto', oskLayout: 'auto', autostart: false, defenderScan: true, pcGames: [], remoteOn: false, webDark: 'dark' };
/* ---------- Schutz vor Schummeln: signierte lokale Daten ----------
 * Spielstände, Erfolge, Statistik und Punkte sind mit einem geheimen Schlüssel signiert (Windows: durch die Anmeldung des Benutzers geschützt, DPAPI).
 * Wird die Einstellungsdatei von außen verändert, erkennt FreeStation das: die Punkte zählen dann nicht mehr für die Weltrangliste (siehe anticheat.js). */
const SIGNED = ['saves', 'achievements', 'stats', 'saveTimes', 'localScores', 'lbSent', 'deviceId', 'ban'];
const keyFile = () => path.join(app.getPath('userData'), 'fs.key');
let sigKey = null, sigFresh = false, sigStat = null;
function integrityKey() {
  if (sigKey) return sigKey;
  try {
    const t = fs.readFileSync(keyFile(), 'utf8');
    if (t.startsWith('e:') && safeStorage.isEncryptionAvailable()) sigKey = safeStorage.decryptString(Buffer.from(t.slice(2), 'base64'));
    else if (t.startsWith('p:')) sigKey = t.slice(2);
  } catch (e) { /* noch kein Schlüssel */ }
  if (!sigKey) {
    sigKey = crypto.randomBytes(32).toString('hex'); sigFresh = true;
    try { fs.mkdirSync(path.dirname(keyFile()), { recursive: true }); fs.writeFileSync(keyFile(), safeStorage.isEncryptionAvailable() ? 'e:' + safeStorage.encryptString(sigKey).toString('base64') : 'p:' + sigKey, { mode: 0o600 }); } catch (e) { /* ohne Schlüsseldatei: nur diese Sitzung */ }
  }
  return sigKey;
}
const settingsStat = () => { try { const st = fs.statSync(settingsFile()); return st.mtimeMs + ':' + st.size; } catch (e) { return null; } };
const sigOf = (s) => ac.hmac(integrityKey(), ac.canon(ac.pick(s, SIGNED)));
function markTampered(s) {
  s.integrity = 'modified';
  for (const id of Object.keys(s.localScores || {})) if (Array.isArray(s.localScores[id])) s.localScores[id] = s.localScores[id].map((x) => Object.assign({}, x, { v: false }));
  writeSettings(s); return s;
}
function readSettings() {
  let obj;
  try { obj = Object.assign({}, DEFAULTS, JSON.parse(fs.readFileSync(settingsFile(), 'utf8'))); }
  catch (e) { return Object.assign({}, DEFAULTS); }
  const st = settingsStat();
  if (st !== sigStat) { // die Datei stammt nicht von uns (oder erster Start): Signatur prüfen
    integrityKey();
    if (sigFresh) { sigFresh = false; writeSettings(obj); } // neuer Schlüssel (erster Start nach dem Update): bestehende Daten werden als echt übernommen und signiert
    else if (!obj._sig || !ac.safeEqual(obj._sig, sigOf(obj))) obj = markTampered(obj);
    else sigStat = st;
  }
  return obj;
}
function writeSettings(s) {
  try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); s._sig = sigOf(s); fs.writeFileSync(settingsFile(), JSON.stringify(s, null, 1)); sigStat = settingsStat(); }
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
let tvZoom = false;
function applyZoom() { if (!win || win.isDestroyed()) return; const h = win.getContentSize()[1]; win.webContents.setZoomFactor(tvZoom ? Math.max(1, Math.min(1.25, h / 900)) : 1); }
let currentGame = null, syncTimer = null, syncError = null, lastPresence = null;
// Einstellungen für die Oberfläche: ohne Sitzungs-Token.
function forRenderer(s) { const c = Object.assign({}, s); c.account = s.account ? { username: s.account.username, displayName: s.account.displayName, isAdmin: !!s.account.isAdmin } : null; return c; }
const gameOpt = (s, id, k) => ((s.gameOpts || {})[id] || {})[k];
function touch(s, id) { s.saveTimes = s.saveTimes || {}; s.saveTimes[id] = new Date().toISOString(); }
function scheduleSync(ms) { clearTimeout(syncTimer); syncTimer = setTimeout(() => sync(false), ms || 4000); csSchedule(); }
/** Cloud-Speicher: erst laden und zusammenführen (beim Anmelden/Start), dann alles hochladen. */
let bootLibrary = null; // Liste der Store-Spiele im Konto, vom Start-Aufruf mitgebracht (spart einen zweiten Aufruf)
async function sync(pull) {
  const s = readSettings();
  if (!s.account || s.cloud === false) return;
  try {
    if (pull) {
      // Beim Start/Anmelden ein einziger Aufruf: Spielstände (nur Neues), Bibliothek, Online-Meldung, ungelesene Benachrichtigungen
      const r = await account.api('boot', { token: s.account.token, since: s.srvSyncAt || null, game: null });
      account.mergeIntoLocal(s, r.saves || []); if (r.now) s.srvSyncAt = new Date(new Date(r.now).getTime() - 5000).toISOString();
      bootLibrary = Array.isArray(r.games) ? r.games : null;
      if (s.online !== false) { lastPresence = { ok: true, online: r.online, next: r.next, unread: r.unread }; if (r.next) hbNext = Math.max(900, Math.min(86400, r.next)); }
      if (typeof r.unread === 'number' && r.unread !== srvUnreadSeen) inboxSyncServer();
    }
    // Nur Geändertes hochladen (spart Datenverkehr); beim ersten Mal auf diesem PC alles.
    const all = account.collectLocal(s), since = s.lastSync && s.srvSyncAt ? new Date(s.lastSync).getTime() - 60000 : 0;
    const list = !since ? all : all.filter((x) => new Date(x.updated_at).getTime() >= since);
    if (list.length) await account.api('saves_put', { token: s.account.token, saves: list });
    s.lastSync = new Date().toISOString(); syncError = null; writeSettings(s);
    if (pull && win && !win.isDestroyed()) win.webContents.send('fs:synced', { settings: forRenderer(s) });
  } catch (e) {
    syncError = e.code || e.message;
    if (e.code === 'not_logged_in') { s.account = null; writeSettings(s); }
  }
}


/* ---------- Cloud-Sync (freiwillig): Sync-Code statt Konto, Daten verschlüsselt, Server sieht nichts ----------
 * Ein Aufruf beim Start (fast immer nur "unverändert", ca. 100 Byte), Hochladen höchstens alle 5 Minuten und nur bei Änderungen.
 * Nur unveränderte Daten (integrity ok) werden hochgeladen. Beim Laden zählen Bestzeiten/Punkte der Weltrangliste nie mit (nur Spielstände, Erfolge, Statistik).
 * Sperren (Auto-Ban) gelten über das Cloud-Konto für alle verbundenen Geräte. */
const sealKey = (txt) => (safeStorage.isEncryptionAvailable() ? 'e:' + safeStorage.encryptString(txt).toString('base64') : 'p:' + txt);
const unsealKey = (t) => (String(t).startsWith('e:') ? safeStorage.decryptString(Buffer.from(String(t).slice(2), 'base64')) : String(t).slice(2));
let csTimer = null, csBusy = false, csDirty = false;
function csCreds(s) { try { return s.csync && s.csync.code ? cloudsync.derive(unsealKey(s.csync.code)) : null; } catch (e) { return null; } }
function csSchedule(ms) { const s = readSettings(); if (!s.csync) return; csDirty = true; clearTimeout(csTimer); csTimer = setTimeout(() => cloudPush(), ms || 5 * 60000); }
function csBan(r) {
  if (!r || !r.ban) return;
  const s = readSettings(); const until = r.ban.until || null;
  s.ban = { on: true, until, permanent: !until, reason: 'sync' }; writeSettings(s); lbStatusCheck();
}
async function cloudPull() {
  const s = readSettings(), c = csCreds(s); if (!c) return { ok: false, error: 'not_linked' };
  try {
    const r = await account.api('sync_get', { id: c.id, ver: s.csync.ver || null, device: lbEnsureDevice(s) });
    csBan(r);
    if (r.same) return { ok: true, same: true };
    const b = cloudsync.open(r.blob, c.key), s2 = readSettings(), res = backupMerge(s2, b);
    if (!res.ok) return res;
    if (b.profile && b.profile.name && !(s2.profile && s2.profile.name)) s2.profile = { name: String(b.profile.name).slice(0, 24) };
    s2.csync.ver = r.ver; s2.csync.at = new Date().toISOString(); writeSettings(s2);
    if (win && !win.isDestroyed()) win.webContents.send('fs:synced', { settings: forRenderer(s2) });
    return { ok: true, games: res.games, changed: true };
  } catch (e) { return { ok: false, error: e.code || e.message }; }
}
async function cloudPush() {
  if (csBusy) return { ok: false, error: 'busy' };
  const s = readSettings(), c = csCreds(s); if (!c) return { ok: false, error: 'not_linked' };
  if (s.integrity === 'modified') return { ok: false, error: 'tampered' };
  csBusy = true;
  try {
    const r = await account.api('sync_put', { id: c.id, wtok: c.wtok, blob: cloudsync.seal(backup.data(s, VERSION), c.key), device: lbEnsureDevice(s) });
    const s2 = readSettings(); csDirty = false; if (s2.csync) { s2.csync.ver = r.ver; s2.csync.at = new Date().toISOString(); writeSettings(s2); }
    return { ok: true };
  } catch (e) {
    if (e.code === 'banned') { /* Sperre auf diesem Gerät übernehmen */ lbStatusCheck(); }
    if (e.code === 'slow') csSchedule(60000); else if (e.code !== 'denied' && e.code !== 'banned') csSchedule(30 * 60000);
    return { ok: false, error: e.code || e.message };
  } finally { csBusy = false; }
}
const csStatus = () => { const s = readSettings(); return { linked: !!s.csync, at: s.csync && s.csync.at || null, tampered: s.integrity === 'modified' }; };

/* ---------- Lokale Sicherung (Backup): Spielstände, Erfolge, Statistik in EINER kleinen Datei ----------
 * Alles bleibt auf dem PC. Täglich automatisch (die letzten 7 bleiben), von Hand exportieren/importieren (z. B. in einen Cloud-Ordner oder auf einen USB-Stick).
 * Damit braucht niemand Cloud-Speicher auf dem Server; das hält den Server leer und die Nutzerzahl hoch. */
const backupDir = () => path.join(app.getPath('userData'), 'backups');
const backupPack = (s) => backup.pack(s, VERSION);
const backupMerge = (s, b) => backup.merge(s, b);
function autoBackup() {
  try {
    const s = readSettings(); if (!Object.keys(s.saves || {}).length && !Object.keys(s.achievements || {}).length) return;
    fs.mkdirSync(backupDir(), { recursive: true });
    const files = fs.readdirSync(backupDir()).filter((f) => /\.fsbackup$/.test(f)).sort();
    const newest = files.length ? fs.statSync(path.join(backupDir(), files[files.length - 1])).mtimeMs : 0;
    if (Date.now() - newest < 20 * 3600000) return;
    fs.writeFileSync(path.join(backupDir(), 'auto-' + new Date().toISOString().slice(0, 10) + '.fsbackup'), backupPack(s));
    for (const f of fs.readdirSync(backupDir()).filter((x) => /\.fsbackup$/.test(x)).sort().slice(0, -7)) fs.rmSync(path.join(backupDir(), f), { force: true });
  } catch (e) { /* Sicherung ist nur ein Zusatz */ }
}


/* ---------- Weltrangliste ohne Konto: selten und gesammelt ----------
 * Nur die besten Punkte je Spiel, höchstens alle 12 Stunden und nur, wenn sie in die Top 100 kommen könnten (die Grenze merkt sich die App).
 * Gesendet werden eine zufällige Geräte-Kennung, der Name aus dem lokalen Profil und die Punkte. Kein Konto, kein Passwort, kein Standort.
 * Der Server speichert nur die besten 100 je Spiel: der Speicher wächst nicht mit der Zahl der Spieler. Abschaltbar in der Konto-Seite. */
let lbTimer = null;
/* ---------- Geräteschlüssel (Ed25519): Kennung für Rangliste, Bann und Online-Spiele ----------
 * Die Kennung ist ein Teil der Prüfsumme des öffentlichen Schlüssels. Der geheime Schlüssel bleibt auf dem PC (Windows: durch die Anmeldung geschützt) und signiert die Züge in Online-Spielen. */
const netKeyFile = () => path.join(app.getPath('userData'), 'net.key');
let netKey = null;
const netFromPriv = (priv) => { const pub = crypto.createPublicKey(priv).export({ type: 'spki', format: 'der' }).slice(-32); return { priv, pub: pub.toString('hex'), id: crypto.createHash('sha256').update(pub).digest('hex').slice(0, 32) }; };
function netIdentity() {
  if (netKey) return netKey;
  try {
    const t = fs.readFileSync(netKeyFile(), 'utf8');
    const hex = t.startsWith('e:') && safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(Buffer.from(t.slice(2), 'base64')) : t.startsWith('p:') ? t.slice(2) : null;
    if (hex) netKey = netFromPriv(crypto.createPrivateKey({ key: Buffer.from(hex, 'hex'), format: 'der', type: 'pkcs8' }));
  } catch (e) { /* noch kein Schlüssel */ }
  if (!netKey) {
    const { privateKey } = crypto.generateKeyPairSync('ed25519'); const hex = privateKey.export({ format: 'der', type: 'pkcs8' }).toString('hex');
    try { fs.mkdirSync(path.dirname(netKeyFile()), { recursive: true }); fs.writeFileSync(netKeyFile(), safeStorage.isEncryptionAvailable() ? 'e:' + safeStorage.encryptString(hex).toString('base64') : 'p:' + hex, { mode: 0o600 }); } catch (e) { /* nur diese Sitzung */ }
    netKey = netFromPriv(privateKey);
  }
  return netKey;
}
function lbEnsureDevice(s) { const id = netIdentity().id; if (s.deviceId !== id) { s.deviceId = id; s.lbSent = {}; writeSettings(s); } return s.deviceId; }
function scheduleLb(ms) {
  clearTimeout(lbTimer); const s = readSettings(); if (s.lbShare === false) return;
  const due = Math.max(10 * 60000, (s.lbLastUpload || 0) + 12 * 3600000 - Date.now());
  lbTimer = setTimeout(lbUpload, jitter(ms || due, 0.1));
}
async function lbUpload() {
  let s = readSettings(); if (s.lbShare === false || s.integrity === 'modified') return;
  if (banActive(s)) return; // gebannt: gar keine Aufrufe (spart dem Server die Arbeit)
  if (Date.now() - (s.lbLastUpload || 0) < 12 * 3600000) return scheduleLb();
  const entries = [];
  for (const [id, list] of Object.entries(s.localScores || {})) {
    if (!Array.isArray(list) || !list.length) continue;
    const top = list.find((x) => x.v); if (!top) continue; // nur echte Ergebnisse
    const best = top.score; if ((s.lbSent || {})[id] === best) continue;
    const g = games.get(id), asc = !!(g && g.manifest && g.manifest.leaderboard && g.manifest.leaderboard.order === 'asc');
    const cut = s.lbCache && s.lbCache[id] && s.lbCache[id].r ? s.lbCache[id].r.cut : null;
    if (cut != null && (asc ? best > cut : best < cut)) { s.lbSent = s.lbSent || {}; s.lbSent[id] = best; continue; } // schlechter als Platz 100: nicht senden
    entries.push({ g: id, s: best, p: top.p || 0 });
  }
  if (!entries.length) { writeSettings(s); return; }
  const device = lbEnsureDevice(s);
  try {
    const r = await account.api('lb_submit', { device, name: (s.profile && s.profile.name) || 'Player', entries: entries.slice(0, 12) });
    if (r.ok) { s = readSettings(); s.lbSent = s.lbSent || {}; for (const e of entries) { s.lbSent[e.g] = e.s; if (s.lbCache) delete s.lbCache[e.g]; } s.lbLastUpload = Date.now(); writeSettings(s); if (r.strike) lbStatusCheck(); }
  } catch (e) { if (e.code === 'banned') lbStatusCheck(); else scheduleLb(2 * 3600000); }
}


/* ---------- Gerechtigkeits-Bot (Server, feste Regeln, keine KI): Verwarnung → Tage-Bann → dauerhaft; Einspruch beim Admin ----------
 * Die App fragt den Status nur, wenn es nötig ist (nach einer Verwarnung, einem Bann oder offenem Einspruch): normale Spieler verursachen keine Aufrufe. */
const banActive = (s) => !!(s.ban && s.ban.on && (s.ban.permanent || (s.ban.until && new Date(s.ban.until) > new Date())));
async function lbStatusCheck() {
  const s0 = readSettings(); if (!/^[0-9a-f]{32}$/.test(s0.deviceId || '')) return null;
  try {
    const r = await account.api('lb_status', { device: s0.deviceId }); if (!r.ok) return null;
    const s = readSettings(); const items = [];
    s.ban = r.banned ? { on: true, until: r.until || null, permanent: !!r.permanent, reason: r.reason || '' } : null; s.appeal = r.appeal || null;
    for (const n of r.notes || []) {
      items.push({ id: 'dev-' + n.at + '-' + n.code, kind: 'dev_' + n.code, title: n.code, body: n.arg || '', at: n.at });
      // Einspruch angenommen: die unechten Punkte sind auch lokal weg ("rückgängig"), danach beginnt die Rangliste sauber
      if (n.code === 'appeal_approved') { s.localScores = {}; s.lbSent = {}; s.lbCache = {}; s.ban = null; s.lbLastUpload = 0; }
    }
    writeSettings(s); const fresh = inboxAdd(items); inboxEmit(fresh);
    return { ban: s.ban, appeal: s.appeal };
  } catch (e) { return null; }
}

/* ---------- PC-Spiele automatisch finden (nur lokal): beim Start und alle 12 Stunden ----------
 * Neue Funde werden gemeldet. Es wird nichts hochgeladen, die Liste bleibt auf diesem PC. */
async function pcAutoScan() {
  try {
    const s = readSettings(), list = await system.pcGames(s.pcGames), seen = new Set(s.pcSeen || []);
    const fresh = list.filter((g) => !g.custom && !seen.has(g.id));
    if (fresh.length) { s.pcSeen = [...new Set([...seen, ...list.map((g) => g.id)])]; writeSettings(s); }
    if (fresh.length && win && !win.isDestroyed()) win.webContents.send('fs:pc-new', { names: fresh.map((g) => g.name).slice(0, 8), count: fresh.length, first: !(seen.size) });
  } catch (e) { /* kein Windows oder nichts gefunden */ }
}

/* ---------- Benachrichtigungen (Posteingang) ----------
 * Quellen: Neuigkeiten (Datei news.json vom CDN, kostet den Server nichts), App-Updates (lokal), Anfragen und Ergebnisse (aus dem Konto).
 * Gespeichert wird lokal in den Einstellungen; Gelesen-Zustand von Konto-Meldungen wird zusätzlich im Konto gemerkt. */
const INBOX_MAX = 100;
const inboxList = () => readSettings().inbox || [];
const inboxUnread = () => inboxList().filter((x) => !x.read).length;
function inboxAdd(items) {
  const s = readSettings(); s.inbox = s.inbox || []; const have = new Set(s.inbox.map((x) => x.id)); const fresh = [];
  for (const it of items) if (!have.has(it.id)) { s.inbox.unshift(Object.assign({ read: false }, it)); if (!it.read) fresh.push(it); }
  s.inbox.sort((a, b) => String(b.at || '').localeCompare(String(a.at || ''))); s.inbox = s.inbox.slice(0, INBOX_MAX);
  if (items.length) writeSettings(s);
  return fresh;
}
function inboxEmit(fresh) { if (win && !win.isDestroyed()) win.webContents.send('fs:inbox', { unread: inboxUnread(), fresh: (fresh || []).slice(0, 3) }); }
async function inboxSyncNews() {
  try {
    const news = await store.cdnJson('news.json'); if (!news) return;
    const s = readSettings(), first = !s.inboxInit;
    const fresh = inboxAdd(news.slice(0, 20).map((n) => ({ id: 'news-' + n.id, kind: 'news', title: n.title, body: n.text, url: n.url || null, at: n.date || new Date().toISOString(), read: first })));
    if (first) { const s2 = readSettings(); s2.inboxInit = true; writeSettings(s2); }
    if (fresh.length) inboxEmit(fresh);
  } catch (e) { /* offline */ }
}
let srvUnreadSeen = -1;
async function inboxSyncServer() {
  const s = readSettings(); if (!s.account) return;
  try {
    const r = await account.api('notifs', { token: s.account.token });
    const fresh = inboxAdd((r.items || []).map((x) => ({ id: 'srv-' + x.id, srv: x.id, kind: x.kind, title: x.title, body: x.body, ref: x.ref, at: x.at, read: !!x.read })));
    srvUnreadSeen = r.unread || 0; if (fresh.length) inboxEmit(fresh); else inboxEmit();
  } catch (e) { /* offline oder pausiert: später */ }
}
function inboxRefresh() { return Promise.all([inboxSyncNews(), inboxSyncServer()]).then(() => inboxEmit()); }

/* ---------- Spiele aktuell halten und im Konto merken ----------
 * Beim Start (und alle 6 Stunden): installierte Store-Spiele auf die neueste Version bringen. Mit Konto zusätzlich alle Spiele laden,
 * die dort gemerkt sind (z. B. auf einem neuen PC). Die Liste der installierten Store-Spiele liegt im Konto (fs_accounts.installed_games). */
let gamesBusy = false;
const storeInstalledIds = () => [...games].filter(([, g]) => g.source === 'user').map(([id]) => id);
async function pushLibrary() {
  const s = readSettings(); if (!s.account || s.cloud === false) return;
  try { await account.api('library_put', { token: s.account.token, games: storeInstalledIds() }); } catch (e) { /* offline: später */ }
}
async function manageGames(pull) {
  if (gamesBusy) return; gamesBusy = true;
  try {
    const s = readSettings();
    const catalog = await store.catalog();
    const byId = new Map(catalog.map((g) => [g.id, g]));
    const wanted = new Set(storeInstalledIds());
    if (pull && s.account && s.cloud !== false) {
      try { const list = bootLibrary || (await account.api('library_get', { token: s.account.token })).games; bootLibrary = null; for (const id of list || []) if (byId.has(id)) wanted.add(id); } catch (e) { /* ohne Konto-Liste weiter */ }
    }
    const done = [];
    for (const id of wanted) {
      const row = byId.get(id), local = games.get(id);
      // Aktuelle Spiele ohne Prüf-Marke (vor diesem Update installiert oder selbst hinzugefügt) werden einmal neu aus dem Store geladen und geprüft
      const marked = fs.existsSync(path.join(app.getPath('userData'), 'verified', id + '.json'));
      if (!row || (local && marked && !semver.gt(row.version, local.manifest.version))) continue;
      try {
        const scan = s.defenderScan !== false ? (dir) => system.scan(dir) : null;
        await store.install(id, userGamesDir(), path.join(app.getPath('userData'), 'tmp'), () => {}, { scan });
        done.push(row.title + ' ' + row.version);
      } catch (e) { /* nächstes Mal wieder */ }
    }
    if (done.length) { scanGames(); if (win && !win.isDestroyed()) win.webContents.send('fs:games', { games: gameList(), done }); }
    await pushLibrary();
  } catch (e) { /* offline */ } finally { gamesBusy = false; }
}
function submitScore(id, score) {
  const s = readSettings();
  // Bestenliste dieses PCs: immer lokal merken (die zehn besten), auch ohne Konto und ohne Internet
  try {
    const g = games.get(id), asc = !!(g && g.manifest && g.manifest.leaderboard && g.manifest.leaderboard.order === 'asc');
    if (Number.isFinite(score) && score >= 0 && /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(id)) {
      s.localScores = s.localScores || {}; const list = s.localScores[id] || [];
      const ctx = gameCtx && gameCtx.id === id ? gameCtx : null, secs = ctx ? (Date.now() - ctx.t0) / 1000 : 0;
      const okv = !!ctx && ctx.verified && s.integrity !== 'modified' && ac.plausible(id, score, secs).ok; // nur echte, unveränderte Spiele mit passenden Werten zählen für die Weltrangliste
      list.push({ score: Math.round(score), at: Date.now(), v: okv, p: Math.round(secs) }); list.sort((a, b) => (asc ? a.score - b.score : b.score - a.score) || a.at - b.at);
      s.localScores[id] = list.slice(0, 10); writeSettings(s);
    }
  } catch (e) { /* lokal ist nur ein Zusatz */ }
  scheduleLb();
  if (!s.account || s.online === false || gameOpt(s, id, 'online') === false) return;
  account.api('score_submit', { token: s.account.token, game_id: id, score }).catch(() => {});
}
/** Online-Status: alle 5 Minuten "ich bin da" (und welches Spiel), nur wenn Online an ist. */
let hbTimer = null, hbNext = 900; // Sekunden bis zur nächsten Online-Meldung im Leerlauf (der Server bestimmt es je nach Andrang, 15 Min. bis 24 Std.)
const jitter = (ms, f) => Math.round(ms * (1 - f + Math.random() * 2 * f));
async function heartbeat() {
  // Nur im Spiel gibt es Online-Meldungen (alle paar Minuten, vom Server je nach Andrang gestreckt). Im Leerlauf macht die App keinen einzigen Aufruf.
  clearTimeout(hbTimer); if (currentGame) hbTimer = setTimeout(heartbeat, jitter(Math.max(300, hbNext / 3) * 1000, 0.1));
  if (!currentGame) return;
  const s = readSettings();
  if (!s.account || s.online === false) { lastPresence = null; return; }
  const game = currentGame && gameOpt(s, currentGame, 'online') !== false ? currentGame : null;
  try { lastPresence = await account.api('presence', { token: s.account.token, game_id: game }); if (lastPresence && typeof lastPresence.unread === 'number' && lastPresence.unread !== srvUnreadSeen) inboxSyncServer(); if (lastPresence && lastPresence.next) hbNext = Math.max(900, Math.min(86400, lastPresence.next)); if (win && !win.isDestroyed()) win.webContents.send('fs:presence', lastPresence); } catch (e) { /* offline */ }
}
async function downloadUpdate() {
  try {
    const r = await updater.download(VERSION, updatesDir(), (p) => { if (win && !win.isDestroyed()) win.webContents.send('fs:update-progress', p); });
    if (r.ok) { updateReady = r.version; if (win && !win.isDestroyed()) win.webContents.send('fs:update-ready', r.version); inboxAdd([{ id: 'upd-' + r.version, kind: 'update', title: 'FreeStation ' + r.version, body: '', at: new Date().toISOString() }]); }
    return r;
  } catch (e) { return { ok: false, error: e.message }; }
}
/** Beim Start: gibt es eine neuere Version, wird sie während der Start-Animation installiert und FreeStation startet neu. */
async function startupUpdate() {
  if (!readSettings().autoUpdate || process.env.FS_NO_STARTUP_UPDATE) return;
  const done = () => { if (win && !win.isDestroyed()) win.webContents.send('fs:update-installing', null); };
  try {
    const c = await Promise.race([updater.check(VERSION), new Promise((r) => setTimeout(() => r(null), 4000))]);
    if (!c || !c.available) return;
    // Schutz vor Endlosschleife: Dieselbe Version wird beim Start höchstens einmal pro Stunde versucht. Klappt die Installation nicht,
    // startet FreeStation danach trotzdem normal (das Update läuft dann im Hintergrund weiter).
    const s = readSettings(), last = s.startupUpd || {};
    if (last.v === c.version && Date.now() - (last.at || 0) < 3600000) return;
    s.startupUpd = { v: c.version, at: Date.now() }; writeSettings(s);
    if (win && !win.isDestroyed()) win.webContents.send('fs:update-installing', c.version);
    const r = await Promise.race([downloadUpdate(), new Promise((res) => setTimeout(() => res({ ok: false, error: 'timeout' }), 120000))]);
    if (r && r.ok) { app.relaunch(); app.exit(0); } else done();
  } catch (e) { done(); }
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
let gameOpen = false, gameCtx = null; // gameCtx: laufendes Spiel { id, t0, verified }
/** Echt und unverändert? Mitgelieferte Spiele ja; Store-Spiele nur, wenn die Dateien noch genau der geprüften Prüfsumme entsprechen. */
function gameVerified(id) {
  const g = games.get(id); if (!g) return false;
  if (g.source === 'bundled') return true;
  try { const m = JSON.parse(fs.readFileSync(path.join(app.getPath('userData'), 'verified', id + '.json'), 'utf8')); return m.version === g.manifest.version && m.hash === ac.hashDir(g.dir); } catch (e) { return false; }
}
let escTimer = null;
let games = new Map(); // id -> { dir, manifest, source }
let reviewGame = null; // Admin prüft gerade eine Anfrage: { id, dir, manifest, source: 'review' }. Keine Spielstände, keine Punkte, nicht in der Bibliothek gespeichert.
const reviewDir = () => path.join(app.getPath('userData'), 'review');
const isReview = (id) => !!(reviewGame && reviewGame.id === id && games.get(id) && games.get(id).source === 'review');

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
  if (reviewGame && fs.existsSync(reviewGame.dir)) found.set(reviewGame.id, reviewGame);
  games = found;
}
function reviewEnd() { if (!reviewGame) return; const d = reviewGame.dir; reviewGame = null; try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) { /* wird beim nächsten Start überschrieben */ } scanGames(); }
function publicGame(id, g) {
  const m = g.manifest;
  const url = (f) => (f && fs.existsSync(path.join(g.dir, f)) ? `fsgame://${id}/${f.split('/').map(encodeURIComponent).join('/')}` : null);
  const icon = m.icon || ['icon.svg', 'icon.png', 'icon.jpg', 'icon.webp', 'thumbnail.png'].find((f) => fs.existsSync(path.join(g.dir, f)));
  const ldir = path.join(g.dir, 'locales');
  const own = fs.existsSync(ldir) ? fs.readdirSync(ldir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [];
  return {
    id, title: m.title, description: m.description, author: m.author, version: m.version, license: m.license,
    ageRating: m.ageRating, tags: m.tags || [], entry: m.entry, source: g.source, controls: m.controls || [], platforms: m.platforms || ['desktop'], category: m.category === 'media' ? 'media' : 'game',
    graphics: m.graphics || null, locales: own,
    achievements: Array.isArray(m.achievements) ? m.achievements.map((a) => ({ id: a.id, name: a.name, description: a.description || '' })) : [],
    online: Array.isArray(m.features) && m.features.includes('online'), icon: url(icon), banner: url(m.banner), logo: url(m.logo),
  };
}
const gameList = () => [...games].map(([id, g]) => publicGame(id, g));

/* ---------- Apps: chiaki-ng (Remote Play) ----------
 * chiaki-ng ist ein eigenes, freies Programm (AGPL-3.0). Der Windows-Installer liefert das unveränderte
 * Original-Programm mit (eigener Ordner resources/chiaki-ng, mit Lizenz und Link zum Quellcode).
 * FreeStation startet es als eigenes Programm; es wird kein chiaki-ng-Code in FreeStation eingebaut. */
function chiakiCandidates() {
  const s = readSettings();
  const list = [];
  if (s.chiakiPath) list.push({ cmd: s.chiakiPath, args: [] });
  // Mit FreeStation mitgeliefert (resources/chiaki-ng), siehe Danksagungen.
  if (process.resourcesPath) list.push({ cmd: path.join(process.resourcesPath, 'chiaki-ng', process.platform === 'win32' ? 'chiaki.exe' : 'chiaki'), args: [], bundled: true });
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

/* ---------- Berechtigungen: immer nachfragen (Dialog in FreeStation, mit Controller bedienbar) ---------- */
let askSeq = 0; const askWaiting = new Map();
function askPermission(req) {
  return new Promise((resolve) => {
    if (!win || win.isDestroyed()) return resolve(false);
    const id = ++askSeq; askWaiting.set(id, resolve);
    win.webContents.send('fs:perm-ask', Object.assign({ id }, req));
    setTimeout(() => { if (askWaiting.has(id)) { askWaiting.delete(id); resolve(false); } }, 60000);
  });
}

/* ---------- Handy-Fernbedienung ---------- */
const MEDIA_KEYS = { up: 'Up', down: 'Down', left: 'Left', right: 'Right', ok: 'Enter', back: 'Escape' };
function onRemote(ev) {
  if (!win || win.isDestroyed()) return;
  const st = media.state();
  if (st.open && !ev.text && MEDIA_KEYS[ev.key]) { media.key(MEDIA_KEYS[ev.key]); return; }
  if (st.open && ev.text) { media.insertText(ev.text); return; }
  if (ev.key === 'home' || ev.key === 'menu') { win.webContents.send('fs:home'); return; }
  win.webContents.send('fs:remote', ev);
}

/* ---------- Fenster ---------- */
// FS-Symbol für Fenster und Taskleiste: unter Windows die .ico (mehrere Größen), sonst das PNG.
function appIcon() {
  const dir = path.join(__dirname, '..', '..', 'build');
  for (const f of process.platform === 'win32' ? ['icon.ico', 'icon.png'] : ['icon.png']) { const p = path.join(dir, f); if (fs.existsSync(p)) return p; }
  return undefined;
}
function createWindow() {
  const settings = readSettings();
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 960, minHeight: 540,
    fullscreen: settings.fullscreen !== false || process.argv.includes('--console'),
    backgroundColor: '#0b0b0f',
    title: 'FreeStation',
    icon: appIcon(),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true, devTools: !app.isPackaged,
      backgroundThrottling: !settings.highPerf,
    },
  });
  Menu.setApplicationMenu(null);
  if (app.isPackaged) win.webContents.on('devtools-opened', () => win.webContents.closeDevTools());
  win.once('ready-to-show', () => { win.show(); updater.confirm(updatesDir(), VERSION); startupUpdate(); setTimeout(autoUpdate, 30000 + Math.random() * 60000); setTimeout(() => { sync(true); }, 2500 + Math.random() * 20000); setTimeout(async () => { if (readSettings().csync) { const r = await cloudPull(); if (r.changed || !readSettings().csync.at) csSchedule(30000); } }, 4000 + Math.random() * 15000); setTimeout(() => manageGames(true), 5000 + Math.random() * 30000); setTimeout(() => scheduleLb(process.env.FS_TEST_LB ? 1000 : undefined), process.env.FS_TEST_LB ? 3000 : 60000 + Math.random() * 240000); setTimeout(() => { const s = readSettings(); if (s.ban || (s.appeal && s.appeal.status === 'pending')) lbStatusCheck(); }, 90000 + Math.random() * 60000); setInterval(() => { const s = readSettings(); if (s.ban || (s.appeal && s.appeal.status === 'pending')) lbStatusCheck(); }, 6 * 3600000); setTimeout(autoBackup, 20000); setInterval(autoBackup, 6 * 3600000); setTimeout(pcAutoScan, 6000); setInterval(pcAutoScan, 12 * 3600000); setTimeout(inboxRefresh, 12000 + Math.random() * 20000); setInterval(inboxRefresh, 6 * 3600000); setInterval(() => manageGames(false), 6 * 3600000); setInterval(() => sync(false), 20 * 60000); });
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) e.preventDefault(); });
  // Spiele dürfen ihren Rahmen nur auf eigene Dateien (fsgame://) lenken, nie ins Internet.
  win.webContents.on('will-frame-navigate', (e) => { if (!e.isMainFrame && !/^(fsgame:|about:blank)/.test(e.url)) e.preventDefault(); });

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
  win.on('resize', applyZoom);
  win.on('enter-full-screen', () => win.webContents.send('fs:fullscreen', true));
  win.on('leave-full-screen', () => win.webContents.send('fs:fullscreen', false));
  win.on('closed', () => { win = null; });
  media.setup(win, (st) => { if (win && !win.isDestroyed()) win.webContents.send('fs:media-state', st); }, () => { if (win && !win.isDestroyed()) win.webContents.send('fs:home'); }, askPermission);
}

/* ---------- Kommunikation mit der Oberfläche ---------- */
function setupIpc() {
  ipcMain.handle('fs:boot', () => {
    const s = readSettings();
    return { settings: forRenderer(s), lang: effectiveLang(s), systemLang: systemLang(), systemLocale: systemLocale(), locales, gameKeys: GAME_KEYS,
      games: gameList(), apps: appList(), fullscreen: win ? win.isFullScreen() : false, devInput: (!app.isPackaged || !!process.env.FS_DEV) && !process.env.FS_FORCE_LOCK, version: VERSION, platform: process.env.FS_PLATFORM || process.platform, storeUrl: require('../shared/store-config').url, guides };
  });
  ipcMain.handle('fs:set-settings', (_e, patch) => {
    const s = readSettings();
    if (patch && typeof patch === 'object') {
      if (typeof patch.lang === 'string' && (patch.lang === 'system' || locales[patch.lang])) s.lang = patch.lang;
      for (const k of ['sound', 'fullscreen', 'highPerf', 'tutorialDone', 'vibration', 'uiHaptics', 'autoUpdate']) if (typeof patch[k] === 'boolean') s[k] = patch[k];
      if (['low', 'medium', 'high'].includes(patch.vibStrength)) s.vibStrength = patch.vibStrength;
      if (['system', '24', '12'].includes(patch.clock)) s.clock = patch.clock;
      if (patch.renderer === 'auto' || patch.renderer === 'vulkan') s.renderer = patch.renderer;
      if (['dark', 'light', 'system'].includes(patch.webDark)) { s.webDark = patch.webDark; nativeTheme.themeSource = patch.webDark; media.setDark(patch.webDark !== 'light' && (patch.webDark === 'dark' || nativeTheme.shouldUseDarkColors)); }
      for (const k of ['tvMode', 'defenderScan']) if (typeof patch[k] === 'boolean') s[k] = patch[k];
      if (typeof patch.volume === 'number' && patch.volume >= 0 && patch.volume <= 1) s.volume = Math.round(patch.volume * 100) / 100;
      if (typeof patch.overscan === 'number' && patch.overscan >= 0 && patch.overscan <= 10) s.overscan = Math.round(patch.overscan);
      if (typeof patch.audioOut === 'string' && patch.audioOut.length <= 200) s.audioOut = patch.audioOut;
      if (['auto', 'gamepad', 'keyboard', 'touch'].includes(patch.inputMode)) s.inputMode = patch.inputMode;
      if (['auto', 'qwertz', 'qwerty', 'azerty'].includes(patch.oskLayout)) s.oskLayout = patch.oskLayout;
      if (typeof patch.autostart === 'boolean') { s.autostart = patch.autostart; try { app.setLoginItemSettings({ openAtLogin: patch.autostart, args: ['--console'] }); } catch (e) { /* nicht unterstützt */ } }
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
    gameCtx = currentGame && games.has(currentGame) ? { id: currentGame, t0: Date.now(), verified: gameVerified(currentGame) } : null;
    if (!gameOpen && escTimer) { clearTimeout(escTimer); escTimer = null; }
    heartbeat();
    if (!gameOpen) scheduleSync(500);
  });
  ipcMain.handle('fs:save-game', (_e, id, data) => {
    if (isReview(id)) return false;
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
    if (isReview(id)) return { ok: true, isNew: false, achievements: readSettings().achievements };
    if (!gameCtx || gameCtx.id !== id) return { ok: false }; // Erfolge nur, solange das Spiel wirklich läuft
    const g = games.get(id);
    if (!g || !Array.isArray(g.manifest.achievements) || !g.manifest.achievements.some((a) => a.id === ach)) return { ok: false };
    const s = readSettings(); const list = s.achievements[id] || (s.achievements[id] = []);
    if (list.includes(ach)) return { ok: true, isNew: false, achievements: s.achievements };
    list.push(ach); touch(s, id); writeSettings(s); scheduleSync(); return { ok: true, isNew: true, achievements: s.achievements };
  });
  // Spielzeit und "zuletzt gespielt"
  ipcMain.handle('fs:played', (_e, id, ms) => {
    if (isReview(id)) return (readSettings().stats || {});
    if (!games.has(id) || typeof ms !== 'number' || ms < 0) return null;
    const s = readSettings(); const st = s.stats[id] || (s.stats[id] = { plays: 0, ms: 0, last: 0 });
    st.plays += 1; st.ms += Math.min(ms, 24 * 3600 * 1000); st.last = Date.now(); touch(s, id); writeSettings(s); scheduleSync(300); return s.stats;
  });
  /* ---------- Store ---------- */
  ipcMain.handle('fs:store-catalog', async () => {
    try { return { ok: true, games: await store.catalog() }; } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('fs:store-install', async (_e, id, force) => {
    if (typeof id !== 'string' || !/^[a-z0-9-]{3,40}$/.test(id)) return { ok: false, error: 'id' };
    const s = readSettings();
    const opts = { force: force === true, scan: s.defenderScan !== false ? (dir) => system.scan(dir) : null };
    try {
      const version = await store.install(id, userGamesDir(), path.join(app.getPath('userData'), 'tmp'), (p, phase) => { if (win && !win.isDestroyed()) win.webContents.send('fs:store-progress', { id, p, phase }); }, opts);
      scanGames(); pushLibrary();
      return { ok: true, version, scan: opts.scanResult || 'off', game: games.has(id) ? publicGame(id, games.get(id)) : null, games: gameList() };
    } catch (e) { return { ok: false, error: e.code === 'threat' ? 'threat' : e.message, threats: e.threats }; }
  });

  /* ---------- System: WLAN, Bluetooth, Fernseher, Virenscan, PC-Spiele ---------- */
  ipcMain.handle('fs:wifi-list', () => system.wifiList());
  ipcMain.handle('fs:wifi-status', () => system.wifiStatus());
  ipcMain.handle('fs:wifi-connect', (_e, ssid, pw) => system.wifiConnect(ssid, pw));
  ipcMain.handle('fs:open-settings', (_e, page) => system.openSettings(page));
  ipcMain.handle('fs:project', (_e, mode) => system.projectMode(mode));
  ipcMain.handle('fs:displays', () => system.displays(win));
  ipcMain.handle('fs:move-display', (_e, id) => system.moveToDisplay(win, Number(id)));
  ipcMain.handle('fs:defender', () => ({ available: !!system.defenderPath() }));
  ipcMain.handle('fs:pc-games', async () => system.pcGames(readSettings().pcGames));
  ipcMain.handle('fs:pc-launch', async (_e, id) => {
    const list = await system.pcGames(readSettings().pcGames); const g = list.find((x) => x.id === id);
    const back = () => { if (win && !win.isDestroyed()) { win.restore(); win.focus(); if (readSettings().fullscreen) win.setFullScreen(true); } };
    return system.launchPc(g, () => { if (win) { if (win.isFullScreen()) win.setFullScreen(false); win.minimize(); } }, back);
  });
  // Eigenes PC-Spiel: .exe auswählen (z. B. vom Laptop kopiert), vorher Virenscan.
  ipcMain.handle('fs:pc-add', async (_e, force, picked) => {
    let file = picked;
    if (!file) {
      const pick = await dialog.showOpenDialog(win, { title: 'FreeStation', properties: ['openFile'], filters: [{ name: 'Windows', extensions: ['exe'] }] });
      if (pick.canceled || !pick.filePaths[0]) return { ok: false, canceled: true };
      file = pick.filePaths[0];
    }
    if (typeof file !== 'string' || !/\.exe$/i.test(file) || !fs.existsSync(file)) return { ok: false, error: 'notFound' };
    const s = readSettings();
    let sc = { result: 'off' };
    if (s.defenderScan !== false) { sc = await system.scan(path.dirname(file)); if (sc.result === 'threat' && force !== true) return { ok: false, error: 'threat', threats: sc.threats, file }; }
    const info = await system.exeInfo(file).catch(() => ({})), name = pcscan.pickExeName(file, info.product, info.description); // schöner Name ohne .exe
    s.pcGames = (s.pcGames || []).filter((x) => x.path !== file);
    s.pcGames.push({ id: 'pc-' + crypto.createHash('sha1').update(file).digest('hex').slice(0, 10), name: name.slice(0, 40), path: file, scan: sc.result, added: new Date().toISOString() });
    writeSettings(s); return { ok: true, scan: sc.result, games: await system.pcGames(s.pcGames) };
  });
  // Ganzen Spiele-Ordner übernehmen (z. B. vom Laptop über USB-Stick): kopieren, scannen, dann die .exe wählen.
  ipcMain.handle('fs:pc-import', async () => {
    const pick = await dialog.showOpenDialog(win, { title: 'FreeStation', properties: ['openDirectory'] });
    if (pick.canceled || !pick.filePaths[0]) return { ok: false, canceled: true };
    const src = pick.filePaths[0], dest = path.join(app.getPath('userData'), 'pc-games', path.basename(src).replace(/[^\w .-]/g, '_'));
    if (fs.existsSync(dest)) return { ok: false, error: 'exists' };
    await fs.promises.cp(src, dest, { recursive: true, dereference: false });
    const exe = await dialog.showOpenDialog(win, { title: 'FreeStation', defaultPath: dest, properties: ['openFile'], filters: [{ name: 'Windows', extensions: ['exe'] }] });
    if (exe.canceled || !exe.filePaths[0] || !exe.filePaths[0].startsWith(dest)) return { ok: false, canceled: true };
    return { ok: true, file: exe.filePaths[0] };
  });
  // Programme aus dem Startmenü zum Hinzufügen (Launcher, Spiele ohne eigenen Eintrag): Liste und Auswahl
  ipcMain.handle('fs:pc-apps', async () => system.pcApps(await system.pcGames(readSettings().pcGames)));
  ipcMain.handle('fs:pc-add-lnk', async (_e, id) => {
    const s = readSettings(), app0 = system.pcApps(await system.pcGames(s.pcGames)).find((a) => a.id === id);
    if (!app0) return { ok: false, error: 'notFound' };
    s.pcGames = (s.pcGames || []).filter((x) => x.id !== id); s.pcGames.push({ id, name: app0.name, lnk: app0.lnk, path: app0.path, scan: 'off', added: new Date().toISOString() });
    writeSettings(s); return { ok: true, games: await system.pcGames(s.pcGames) };
  });
  // Benachrichtigungen
  ipcMain.handle('fs:inbox', () => ({ items: inboxList(), unread: inboxUnread() }));
  ipcMain.handle('fs:inbox-refresh', async () => { await inboxRefresh(); return { items: inboxList(), unread: inboxUnread() }; });
  ipcMain.handle('fs:inbox-read', (_e, ids) => {
    const s = readSettings(), all = ids === 'all', set = new Set(Array.isArray(ids) ? ids : []);
    const srv = [];
    for (const it of s.inbox || []) if (!it.read && (all || set.has(it.id))) { it.read = true; if (it.srv) srv.push(it.srv); }
    writeSettings(s);
    if (s.account && srv.length) account.api('notifs_read', { token: s.account.token, ids: all ? null : srv }).catch(() => {});
    inboxEmit(); return { unread: inboxUnread() };
  });
  // Anfragen zur Veröffentlichung (Spiele und Medien): Spieler senden, Admins prüfen
  ipcMain.handle('fs:requests', async () => {
    const s = readSettings(); if (!s.account) return { ok: false, error: 'not_logged_in' };
    try { return { ok: true, admin: !!s.account.isAdmin, items: await requests.list(s.account.token) }; } catch (e) { return { ok: false, error: e.code || e.message }; }
  });
  ipcMain.handle('fs:request-submit', async () => {
    const s = readSettings(); if (!s.account) return { ok: false, error: 'not_logged_in' };
    const pick = await dialog.showOpenDialog(win, { title: 'FreeStation', properties: ['openDirectory', 'openFile'], filters: [{ name: 'FreeStation', extensions: ['fsgame', 'zip'] }] });
    if (pick.canceled || !pick.filePaths[0]) return { canceled: true };
    let dir = pick.filePaths[0], tmp = null;
    try {
      if (!fs.statSync(dir).isDirectory()) { tmp = fs.mkdtempSync(path.join(app.getPath('temp'), 'fs-submit-')); try { require('../shared/zip').readZip(fs.readFileSync(dir), tmp); } catch (e) { return { ok: false, errors: ['zip'] }; } dir = tmp; }
      if (readSettings().defenderScan !== false) { const sc = await system.scan(dir); if (sc.result === 'threat') return { ok: false, errors: ['Virenscan: ' + (sc.threats || []).join(', ')] }; }
      return await requests.submit(s.account.token, dir);
    } catch (e) { return { ok: false, errors: [e.code || e.message] }; } finally { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); }
  });
  // Admin: eine Anfrage vor der Entscheidung testen. Ablauf: holen, Prüfsumme, Virenscan (immer, wenn Defender da ist), dann in der Sandbox spielen.
  ipcMain.handle('fs:review-test', async (_e, id) => {
    const s = readSettings(); if (!s.account || !s.account.isAdmin) return { ok: false, error: 'not_admin' };
    try {
      reviewEnd();
      const dir = path.join(reviewDir(), String(id).replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'x');
      const r = await requests.fetchForReview(s.account.token, String(id), dir); if (!r.ok) return r;
      const sc = await system.scan(dir);
      if (sc.result === 'threat') { fs.rmSync(dir, { recursive: true, force: true }); return { ok: false, error: 'threat', threats: sc.threats || [] }; }
      reviewGame = { id: r.manifest.id, dir, manifest: r.manifest, source: 'review' }; scanGames();
      return { ok: true, id: r.manifest.id, title: r.manifest.title, version: r.manifest.version, scan: sc.result, games: gameList() };
    } catch (e) { return { ok: false, error: e.code || e.message }; }
  });
  ipcMain.handle('fs:review-end', () => { reviewEnd(); return { ok: true, games: gameList() }; });
  ipcMain.handle('fs:request-decide', async (_e, id, decision, note) => {
    const s = readSettings(); if (!s.account || !s.account.isAdmin) return { ok: false, error: 'not_admin' };
    try { reviewEnd(); const r = await requests.decide(s.account.token, String(id), decision === 'approve' ? 'approve' : 'reject', note); if (r.ok) setTimeout(() => store.catalog().catch(() => {}), 500); return r; } catch (e) { return { ok: false, error: e.code || e.message }; }
  });
  // Lokale Sicherung und Konto löschen
  ipcMain.handle('fs:backup-export', async () => {
    const r = await dialog.showSaveDialog(win, { title: 'FreeStation', defaultPath: 'FreeStation-' + new Date().toISOString().slice(0, 10) + '.fsbackup', filters: [{ name: 'FreeStation backup', extensions: ['fsbackup'] }] });
    if (r.canceled || !r.filePath) return { canceled: true };
    try { const buf = backupPack(readSettings()); fs.writeFileSync(r.filePath, buf); return { ok: true, size: buf.length }; } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('fs:backup-import', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'FreeStation', properties: ['openFile'], filters: [{ name: 'FreeStation backup', extensions: ['fsbackup'] }] });
    if (r.canceled || !r.filePaths[0]) return { canceled: true };
    try {
      if (fs.statSync(r.filePaths[0]).size > 8 * 1024 * 1024) return { ok: false, error: 'tooBig' };
      const b = backup.unpack(fs.readFileSync(r.filePaths[0]));
      const s = readSettings(), res = backupMerge(s, b); if (!res.ok) return res; writeSettings(s); scheduleSync(2000); return { ok: true, games: res.games, settings: forRenderer(s) };
    } catch (e) { return { ok: false, error: 'invalid' }; }
  });
  ipcMain.handle('fs:backup-folder', () => { fs.mkdirSync(backupDir(), { recursive: true }); shell.openPath(backupDir()); return true; });
  // Konto und alle Daten auf dem Server löschen (braucht das Passwort). Lokal bleibt alles.
  ipcMain.handle('fs:account-delete', async (_e, password) => {
    const s = readSettings(); if (!s.account) return { ok: false, error: 'not_logged_in' };
    try { await account.api('account_delete', { token: s.account.token, password: String(password || '') }); } catch (e) { return { ok: false, error: e.code || e.message }; }
    const s2 = readSettings(); s2.account = null; s2.lastSync = null; s2.srvSyncAt = null; writeSettings(s2); lastPresence = null; return { ok: true };
  });
  // Lokales Profil (nur dieser PC): Name und Bestenliste, ganz ohne Server
  ipcMain.handle('fs:local-scores', (_e, id) => { const l = (readSettings().localScores || {})[String(id)]; return Array.isArray(l) ? l.slice(0, 10) : []; });
  ipcMain.handle('fs:profile-set', (_e, name) => { const s = readSettings(); s.profile = { name: String(name || '').trim().slice(0, 24) }; writeSettings(s); return { ok: true, profile: s.profile }; });
  // Weltrangliste ohne Konto
  ipcMain.handle('fs:lb-top', async (_e, id) => {
    const s = readSettings(); id = String(id || ''); if (s.lbShare === false) return { ok: false, off: true };
    const c = (s.lbCache || {})[id]; if (c && Date.now() - c.at < 6 * 3600000) return c.r;
    try {
      const r = await account.api('lb_top', { game: id }); const s2 = readSettings(); s2.lbCache = s2.lbCache || {};
      s2.lbCache[id] = { at: Date.now(), r: { ok: true, order: r.order, top: (r.top || []).slice(0, 10), cut: r.cut == null ? null : r.cut } }; writeSettings(s2); return s2.lbCache[id].r;
    } catch (e) { return c ? c.r : { ok: false }; }
  });
  ipcMain.handle('fs:lb-share', (_e, on) => { const s = readSettings(); s.lbShare = !!on; writeSettings(s); if (on) scheduleLb(); return { ok: true, lbShare: s.lbShare }; });
  // Spiele oder Medien vorschlagen: ohne Konto über eine GitHub-Anfrage (kostenlos, die Admins bekommen die Meldung dort)
  ipcMain.handle('fs:open-issue', () => { shell.openExternal('https://github.com/LennardOwnTest123006/FreeStation/issues/new?labels=game-request&title=' + encodeURIComponent('Game request: ') + '&body=' + encodeURIComponent('Name:\nType (game or media):\nDownload link (.fsgame or repository):\nLicense (must be free):\n')); return true; });
  // Wurden die lokalen Daten von außen verändert, gibt es nur diesen Weg zurück: Punkte der Weltrangliste neu beginnen
  ipcMain.handle('fs:integrity-reset', () => { const s = readSettings(); s.localScores = {}; s.lbSent = {}; s.lbCache = {}; s.integrity = 'ok'; writeSettings(s); return { ok: true, settings: forRenderer(s) }; });
  // Bann, Einspruch und Entscheidungen
  ipcMain.handle('fs:cs-status', () => csStatus());
  ipcMain.handle('fs:cs-create', async () => {
    const s = readSettings(); if (s.csync) return { ok: false, error: 'already' };
    if (s.integrity === 'modified') return { ok: false, error: 'tampered' };
    const code = cloudsync.newCode(); s.csync = { code: sealKey(code), ver: null, at: null }; writeSettings(s);
    const r = await cloudPush(); if (!r.ok && r.error !== 'busy') { const s2 = readSettings(); s2.csync = null; writeSettings(s2); return r; }
    return { ok: true, code };
  });
  ipcMain.handle('fs:cs-login', async (_e, code) => {
    if (!cloudsync.valid(code)) return { ok: false, error: 'bad_code' };
    const s = readSettings(); if (s.csync) return { ok: false, error: 'already' };
    const code2 = cloudsync.norm(code).match(/.{5}/g).join('-');
    s.csync = { code: sealKey(code2), ver: null, at: null }; writeSettings(s);
    const r = await cloudPull();
    if (!r.ok) { const s2 = readSettings(); s2.csync = null; writeSettings(s2); return { ok: false, error: r.error === 'not_found' ? 'not_found' : r.error }; }
    cloudPush(); return { ok: true, games: r.games || 0, settings: forRenderer(readSettings()) };
  });
  ipcMain.handle('fs:cs-code', () => { const s = readSettings(); try { return s.csync ? { ok: true, code: unsealKey(s.csync.code) } : { ok: false }; } catch (e) { return { ok: false }; } });
  ipcMain.handle('fs:cs-now', async () => { const a = await cloudPull(); const b = await cloudPush(); return { ok: a.ok || b.ok, error: a.ok ? (b.ok || b.error === 'slow' ? null : b.error) : a.error, status: csStatus(), settings: forRenderer(readSettings()) }; });
  ipcMain.handle('fs:cs-logout', () => { const s = readSettings(); s.csync = null; writeSettings(s); clearTimeout(csTimer); return { ok: true }; });
  ipcMain.handle('fs:cs-delete', async () => { const s = readSettings(), c = csCreds(s); if (c) { try { await account.api('sync_del', { id: c.id, wtok: c.wtok }); } catch (e) { return { ok: false, error: e.code || e.message }; } } s.csync = null; writeSettings(s); return { ok: true }; });
  // Mods: Aussehen anpassen (Hintergrundbild, Akzentfarbe). Nur Daten, kein Programmcode.
  const modsDir = () => path.join(app.getPath('userData'), 'mods');
  const modState = () => { const s = readSettings(), list = modsLib.list(modsDir()).map((m) => Object.assign({}, m, { bgUrl: m.background ? require('url').pathToFileURL(path.join(modsDir(), m.id, m.background)).href : null })); const active = list.find((m) => m.id === s.activeMod) || null; return { list, active: active ? active.id : null, activeMod: active }; };
  ipcMain.handle('fs:mods', () => modState());
  ipcMain.handle('fs:mod-set', (_e, id) => { const s = readSettings(); s.activeMod = typeof id === 'string' && modsLib.ID_RE.test(id) ? id : null; writeSettings(s); return modState(); });
  ipcMain.handle('fs:mod-add-bg', async () => {
    const pick = await dialog.showOpenDialog(win, { title: 'FreeStation', properties: ['openFile'], filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'] }] });
    if (pick.canceled || !pick.filePaths[0]) return { canceled: true };
    fs.mkdirSync(modsDir(), { recursive: true });
    const r = modsLib.createBackground(modsDir(), pick.filePaths[0]); if (!r.ok) return r;
    const s = readSettings(); s.activeMod = r.mod.id; writeSettings(s); return Object.assign({ ok: true }, modState());
  });
  ipcMain.handle('fs:mod-remove', (_e, id) => { if (typeof id === 'string' && modsLib.ID_RE.test(id)) { fs.rmSync(path.join(modsDir(), id), { recursive: true, force: true }); const s = readSettings(); if (s.activeMod === id) { s.activeMod = null; writeSettings(s); } } return modState(); });
  ipcMain.handle('fs:mods-folder', () => { fs.mkdirSync(modsDir(), { recursive: true }); shell.openPath(modsDir()); return true; });
  // PC-Streaming (Moonlight): Spiele laufen auf dem Spiele-PC und werden nach FreeStation übertragen
  const findMoonlight = () => {
    const s = readSettings(), pf = process.env.ProgramFiles || 'C:\\Program Files', pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    const c = [s.moonlightPath, process.resourcesPath && path.join(process.resourcesPath, 'moonlight', 'Moonlight.exe'), path.join(pf, 'Moonlight Game Streaming', 'Moonlight.exe'), path.join(pf86, 'Moonlight Game Streaming', 'Moonlight.exe')];
    return c.find((f) => f && fs.existsSync(f)) || null;
  };
  const mlRun = (args, ms) => new Promise((resolve) => { const exe = findMoonlight(); if (!exe) return resolve({ ok: false, error: 'notFound', out: '' }); execFile(exe, args, { windowsHide: true, timeout: ms || 20000, encoding: 'utf8' }, (err, so, se) => resolve({ ok: !err, out: String(so || '') + '\n' + String(se || ''), error: err ? (err.killed ? 'timeout' : 'failed') : null })); });
  ipcMain.handle('fs:ml-status', () => { const s = readSettings(); return { found: !!findMoonlight(), host: s.mlHost || '' }; });
  ipcMain.handle('fs:ml-host', (_e, h) => { const s = readSettings(); const v = String(h || '').trim(); if (v && !streamLib.validHost(v)) return { ok: false, error: 'host' }; s.mlHost = v; writeSettings(s); return { ok: true, host: v }; });
  ipcMain.handle('fs:ml-list', async () => { const s = readSettings(); if (!s.mlHost) return { ok: false, error: 'host' }; const r = await mlRun(['list', s.mlHost], 25000); if (r.error === 'notFound') return r; const list = streamLib.parseList(r.out); return { ok: list.length > 0, apps: list, error: list.length ? null : (r.error || 'empty') }; });
  ipcMain.handle('fs:ml-pair', () => new Promise((resolve) => {
    const s = readSettings(), exe = findMoonlight(); if (!exe) return resolve({ ok: false, error: 'notFound' }); if (!s.mlHost) return resolve({ ok: false, error: 'host' });
    let buf = '', done = false, child;
    try { child = spawn(exe, ['pair', s.mlHost], { windowsHide: true }); } catch (e) { return resolve({ ok: false, error: 'failed' }); }
    const onData = (d) => { buf += String(d); const pin = streamLib.parsePin(buf); if (pin && !done) { done = true; resolve({ ok: true, pin }); } };
    child.stdout.on('data', onData); child.stderr.on('data', onData);
    child.once('exit', (code) => { if (!done) { done = true; resolve({ ok: false, error: 'failed' }); } if (win && !win.isDestroyed()) win.webContents.send('fs:ml-pair-done', { ok: code === 0 }); });
    setTimeout(() => { if (!done) { done = true; resolve({ ok: false, error: 'timeout' }); } try { child.kill(); } catch (e) { /* schon beendet */ } }, 120000);
  }));
  ipcMain.handle('fs:ml-stream', (_e, appName) => new Promise((resolve) => {
    const s = readSettings(), exe = findMoonlight(); if (!exe) return resolve({ ok: false, error: 'notFound' }); if (!s.mlHost || !streamLib.validApp(appName)) return resolve({ ok: false, error: 'bad' });
    let child; try { child = spawn(exe, ['stream', s.mlHost, appName, '--display-mode', 'fullscreen', '--quit-after'], { detached: true, stdio: 'ignore', windowsHide: false }); } catch (e) { return resolve({ ok: false, error: 'failed' }); }
    child.once('error', () => resolve({ ok: false, error: 'failed' }));
    child.once('spawn', () => { if (win) { if (win.isFullScreen()) win.setFullScreen(false); win.minimize(); } resolve({ ok: true }); });
    child.once('exit', () => { if (win && !win.isDestroyed()) { win.restore(); win.focus(); if (readSettings().fullscreen) win.setFullScreen(true); } });
  }));
  ipcMain.handle('fs:ban-status', async () => { const s = readSettings(); if (s.ban || (s.appeal && s.appeal.status === 'pending')) { const r = await lbStatusCheck(); if (r) return r; } return { ban: s.ban, appeal: s.appeal }; });
  ipcMain.handle('fs:appeal-send', async (_e, text) => {
    const s = readSettings(); if (!/^[0-9a-f]{32}$/.test(s.deviceId || '')) return { ok: false, error: 'bad' };
    try { const r = await account.api('appeal_submit', { device: s.deviceId, name: (s.profile && s.profile.name) || '', text: String(text || '').slice(0, 600) }); await lbStatusCheck(); return { ok: true, id: r.id }; } catch (e) { return { ok: false, error: e.code || e.message }; }
  });
  ipcMain.handle('fs:appeals', async () => { const s = readSettings(); if (!s.account || !s.account.isAdmin) return { ok: false, error: 'not_admin' }; try { const r = await account.api('appeals_list', { token: s.account.token }); return { ok: true, items: r.items || [] }; } catch (e) { return { ok: false, error: e.code || e.message }; } });
  ipcMain.handle('fs:appeal-decide', async (_e, id, decision, note) => { const s = readSettings(); if (!s.account || !s.account.isAdmin) return { ok: false, error: 'not_admin' }; try { await account.api('appeal_decide', { token: s.account.token, id: String(id), decision: decision === 'approve' ? 'approve' : 'decline', note: String(note || '').slice(0, 300) }); return { ok: true }; } catch (e) { return { ok: false, error: e.code || e.message }; } });
  // Online-Spiele: Kennung, Züge signieren, Vermittlung (nur Spiele mit "online" im Manifest nutzen das über FreeStation)
  ipcMain.handle('fs:net-identity', () => { const k = netIdentity(); return { id: k.id, pub: k.pub }; });
  ipcMain.handle('fs:net-sign', (_e, msg) => {
    if (typeof msg !== 'string' || !/^fs4\|[0-9a-f-]{36}\|\d{1,2}\|\d$/.test(msg) || !gameCtx) return null; // nur Züge, nur während ein Spiel läuft
    return crypto.sign(null, Buffer.from(msg), netIdentity().priv).toString('hex');
  });
  ipcMain.handle('fs:net-verify', (_e, pub, msg, sig) => {
    if (!/^[0-9a-f]{64}$/.test(pub || '') || !/^[0-9a-f]{128}$/.test(sig || '') || typeof msg !== 'string' || !/^fs4\|[0-9a-f-]{36}\|\d{1,2}\|\d$/.test(msg)) return false;
    try { const key = crypto.createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(pub, 'hex')]), format: 'der', type: 'spki' }); return crypto.verify(null, Buffer.from(msg), key, Buffer.from(sig, 'hex')); } catch (e) { return false; }
  });
  ipcMain.handle('fs:mm', async (_e, op, a) => {
    if (!gameCtx || !['find', 'offer', 'answer', 'poll', 'close', 'report'].includes(op)) return { ok: false, error: 'bad' };
    a = a || {}; const device = netIdentity().id;
    try {
      if (op === 'find') return await account.api('mm_find', { device, game: gameCtx.id, offer: typeof a.offer === 'string' && a.offer.length <= 12000 ? a.offer : null });
      if (op === 'offer') return await account.api('mm_offer', { device, room: String(a.room), offer: String(a.offer || '') });
      if (op === 'answer') return await account.api('mm_answer', { device, room: String(a.room), answer: String(a.answer || '') });
      if (op === 'poll') return await account.api('mm_poll', { device, room: String(a.room) });
      if (op === 'close') return await account.api('mm_close', { device, room: String(a.room) });
      if (op === 'report') { const r = await account.api('report_cheat', { device, room: String(a.room), log: Array.isArray(a.log) ? a.log.slice(0, 42) : [] }); lbStatusCheck(); return r; }
    } catch (e) { return { ok: false, error: e.code || e.message }; }
  });
  ipcMain.handle('fs:pc-remove', (_e, id) => { const s = readSettings(); s.pcGames = (s.pcGames || []).filter((x) => x.id !== id); writeSettings(s); return { ok: true }; });
  ipcMain.handle('fs:pc-rename', (_e, id, name) => { const s = readSettings(); const g = (s.pcGames || []).find((x) => x.id === id); if (g && typeof name === 'string' && name.trim()) g.name = name.trim().slice(0, 40); writeSettings(s); return { ok: true }; });
  // TV-Modus: Oberfläche größer, passend zur Bildschirmhöhe (1080p → 1,2×; 720p bleibt 1×, sonst wird es zu eng).
  ipcMain.handle('fs:zoom', (_e, f) => { tvZoom = typeof f === 'number' && f > 1; applyZoom(); return true; });
  ipcMain.handle('fs:remote-info', () => remote.info());
  ipcMain.handle('fs:remote-toggle', (_e, on) => { const s = readSettings(); s.remoteOn = !!on; writeSettings(s); return on ? remote.start(onRemote) : remote.stop(); });
  ipcMain.handle('fs:legal', () => { try { return fs.readFileSync(path.join(__dirname, '..', '..', 'LEGAL.md'), 'utf8'); } catch (e) { return ''; } });
  ipcMain.handle('fs:uninstall', (_e, id) => {
    const g = games.get(id);
    if (!g || g.source !== 'user') return { ok: false };
    fs.rmSync(g.dir, { recursive: true, force: true }); scanGames(); pushLibrary();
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
  // Wer ist online: nur beim Öffnen des Schnellmenüs holen (1 Minute zwischengespeichert), nicht bei jeder Online-Meldung
  let peopleCache = { at: 0, r: null };
  ipcMain.handle('fs:people', async () => {
    if (peopleCache.r && Date.now() - peopleCache.at < 60000) return peopleCache.r;
    try { peopleCache = { at: Date.now(), r: await account.api('online_people', {}) }; } catch (e) { return peopleCache.r || { ok: false, people: [], online: 0 }; }
    return peopleCache.r;
  });
  ipcMain.handle('fs:account', () => { const s = readSettings(); return { account: pubAccount(s), cloud: s.cloud !== false, online: s.online !== false, lastSync: s.lastSync, syncError, presence: lastPresence }; });
  async function signedIn(r) {
    const s = readSettings(); s.account = { token: r.token, username: r.account.username, displayName: r.account.displayName, isAdmin: r.account.isAdmin }; writeSettings(s);
    await sync(true); manageGames(true);
    const s2 = readSettings(); return { ok: true, account: pubAccount(s2), lastSync: s2.lastSync };
  }
  ipcMain.handle('fs:login', async (_e, username, password) => {
    try { return await signedIn(await account.api('login', { username, password })); } catch (e) { return { ok: false, error: e.code || e.message }; }
  });
  ipcMain.handle('fs:register', async (_e, username, displayName, password) => {
    try { const r = await account.api('register', { username, displayName, password }); const out = await signedIn(r); out.recoveryCode = r.recoveryCode; return out; } catch (e) { return { ok: false, error: e.code || e.message }; }
  });
  /* Wiederherstellungscode: wird nur einmal angezeigt, nie gespeichert (außer der Nutzer speichert ihn selbst als Datei). */
  ipcMain.handle('fs:reset-password', async (_e, username, code, newPassword) => {
    try { const r = await account.api('reset_password', { username, code, newPassword }); const out = await signedIn(r); out.recoveryCode = r.recoveryCode; return out; } catch (e) { return { ok: false, error: e.code || e.message }; }
  });
  ipcMain.handle('fs:recovery-new', async (_e, password) => {
    const s = readSettings(); if (!s.account) return { ok: false, error: 'not_logged_in' };
    try { return await account.api('recovery_new', { token: s.account.token, password }); } catch (e) { return { ok: false, error: e.code || e.message }; }
  });
  ipcMain.handle('fs:recovery-status', async () => {
    const s = readSettings(); if (!s.account) return { ok: false };
    try { return await account.api('recovery_status', { token: s.account.token }); } catch (e) { return { ok: false, error: e.code || e.message }; }
  });
  ipcMain.handle('fs:recovery-save', async (_e, username, code) => {
    if (typeof code !== 'string' || !/^[A-Z0-9-]{12,24}$/.test(code)) return { ok: false };
    const pick = await dialog.showSaveDialog(win, { title: 'FreeStation', defaultPath: path.join(app.getPath('documents'), 'FreeStation-Code-' + String(username).replace(/[^a-z0-9_]/g, '') + '.txt'), filters: [{ name: 'Text', extensions: ['txt'] }] });
    if (pick.canceled || !pick.filePath) return { ok: false, canceled: true };
    const text = 'FreeStation\r\n\r\nUsername: ' + username + '\r\nRecovery code: ' + code + '\r\n\r\nKeep this file safe. The code works once: after you use it, FreeStation shows you a new one.\r\n';
    try { fs.writeFileSync(pick.filePath, text); return { ok: true, file: pick.filePath }; } catch (e) { return { ok: false, error: e.message }; }
  });
  ipcMain.handle('fs:recovery-load', async () => {
    const pick = await dialog.showOpenDialog(win, { title: 'FreeStation', properties: ['openFile'], filters: [{ name: 'Text', extensions: ['txt'] }] });
    if (pick.canceled || !pick.filePaths[0]) return { ok: false, canceled: true };
    try {
      if (fs.statSync(pick.filePaths[0]).size > 65536) return { ok: false };
      const text = fs.readFileSync(pick.filePaths[0], 'utf8');
      const code = (/[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}/.exec(text) || [])[0] || null;
      const user = (/Username:\s*([a-z0-9_]{3,20})/i.exec(text) || [])[1] || null;
      return { ok: !!code, code, username: user };
    } catch (e) { return { ok: false }; }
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
  ipcMain.handle('fs:perm-answer', (_e, id, ok) => { const r = askWaiting.get(id); if (r) { askWaiting.delete(id); r(ok === true); } return true; });
  ipcMain.handle('fs:media-pointer', (_e, dx, dy) => media.pointer(+dx || 0, +dy || 0));
  ipcMain.handle('fs:media-click', (_e, b) => media.click(b));
  ipcMain.handle('fs:media-scroll', (_e, dx, dy) => media.scroll(+dx || 0, +dy || 0));
  ipcMain.handle('fs:media-text', (_e, t) => media.insertText(String(t || '')));
  ipcMain.handle('fs:media-key', (_e, code) => { if (['Up', 'Down', 'Left', 'Right', 'Enter', 'Escape', 'Backspace', 'Space', 'Tab', 'PageUp', 'PageDown', 'Home', 'End'].includes(code)) media.key(code); });

  ipcMain.handle('fs:quit', () => app.quit());
  ipcMain.handle('fs:copy', (_e, text) => { if (typeof text === 'string' && text.length < 200) clipboard.writeText(text); return true; });

  ipcMain.handle('fs:add-game', async (_e, category) => {
    const pick = await dialog.showOpenDialog(win, { properties: ['openDirectory'], title: 'FreeStation' });
    if (pick.canceled || !pick.filePaths[0]) return { canceled: true };
    const r = validateGame(pick.filePaths[0]);
    if (!r.ok) return { ok: false, errors: r.errors, warnings: r.warnings };
    if (readSettings().defenderScan !== false) { const sc = await system.scan(pick.filePaths[0]); if (sc.result === 'threat') return { ok: false, errors: ['Virenscan: ' + (sc.threats || []).join(', ') + ' (Scanner können sich irren / scanners can be wrong)'], warnings: [] }; }
    if (games.has(r.manifest.id)) return { ok: false, errors: ['Ein Spiel mit der id "' + r.manifest.id + '" gibt es schon.'], warnings: [] };
    fs.mkdirSync(userGamesDir(), { recursive: true });
    fs.cpSync(pick.filePaths[0], path.join(userGamesDir(), r.manifest.id), { recursive: true, dereference: false });
    // Gewählte Kategorie (Spiel oder Medien) im installierten Manifest merken.
    if (category === 'game' || category === 'media') {
      const mf = path.join(userGamesDir(), r.manifest.id, 'manifest.json');
      try { const m = JSON.parse(fs.readFileSync(mf, 'utf8')); m.category = category; fs.writeFileSync(mf, JSON.stringify(m, null, 2)); } catch (e) { /* bleibt Spiel */ }
    }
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
// Eigene App-ID: Windows zeigt dann das FS-Symbol in der Taskleiste (statt dem Electron-Symbol) und gruppiert richtig.
if (process.platform === 'win32') app.setAppUserModelId('app.freestation.console');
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
    // Lautsprecher-Auswahl (z. B. Ton über den Kopfhöreranschluss des PlayStation-Controllers) ist erlaubt; Mikrofon/Kamera nicht.
    // Spiele: Mikrofon nur nach Nachfrage beim Spieler (immer fragen). Kamera, Standort usw. bleiben aus.
    session.defaultSession.setPermissionRequestHandler((_wc, permission, cb, details) => {
      if (permission === 'fullscreen' || permission === 'speaker-selection') return cb(true);
      const fromGame = /^fsgame:/.test(String((details && details.requestingUrl) || ''));
      if (permission === 'media' && fromGame && !((details.mediaTypes || []).includes('video'))) {
        const g = currentGame && games.get(currentGame);
        return askPermission({ origin: g ? g.manifest.title : 'Game', perm: 'microphone' }).then((ok) => cb(ok)).catch(() => cb(false));
      }
      cb(false);
    });
    // "media"-Prüfung nur, damit die Namen der Lautsprecher sichtbar sind; Mikrofon-Anfragen lehnt der Handler oben ab.
    session.defaultSession.setPermissionCheckHandler((_wc, permission, origin) => permission === 'speaker-selection' || (permission === 'media' && /^(file:|fsgame:)/.test(String(origin || ''))));
    session.defaultSession.setDevicePermissionHandler(() => false);
    { const wd = readSettings().webDark || 'dark'; nativeTheme.themeSource = wd; media.setDark(wd !== 'light' && (wd === 'dark' || nativeTheme.shouldUseDarkColors)); }
    setupIpc();
    createWindow();
    if (readSettings().remoteOn) remote.start(onRemote);
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => app.quit());
  // Beim Schließen: Spielstände noch in die Cloud sichern (höchstens 3 Sekunden warten).
  let quitting = false;
  app.on('before-quit', (e) => {
    if (quitting) return;
    const s = readSettings(); if (!s.account && !(s.csync && csDirty)) return;
    e.preventDefault(); quitting = true;
    if (!s.account) { Promise.race([cloudPush(), new Promise((r) => setTimeout(r, 3000))]).finally(() => app.quit()); return; }
    Promise.race([Promise.all([sync(false), account.api('offline', { token: s.account.token }).catch(() => {})]), new Promise((r) => setTimeout(r, 3000))]).finally(() => app.quit());
  });
}
