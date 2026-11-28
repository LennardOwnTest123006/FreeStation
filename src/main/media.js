'use strict';
/**
 * Medien-Apps: eingebauter Browser für YouTube (TV-Oberfläche, mit Controller bedienbar), Twitch und freies Surfen.
 * Läuft in einer eigenen, abgeschotteten Sitzung (persist:fs-media): kein Zugriff auf FreeStation, keine Node-Funktionen.
 * Dienste mit Kopierschutz (Netflix, Disney+, Prime Video, Spotify) brauchen Widevine-DRM, das Electron nicht hat.
 * Sie öffnen deshalb im normalen Browser des Systems, wo sie wirklich laufen.
 */
const { WebContentsView, session, shell } = require('electron');

const BAR = 64;
const TV_UA = 'Mozilla/5.0 (Linux; Tizen 6.5) AppleWebKit/537.36 (KHTML, like Gecko) 94.0.4606.31/6.5 TV Safari/537.36';
const APPS = {
  browser: { url: 'https://duckduckgo.com/', inside: true },
  youtube: { url: 'https://www.youtube.com/tv', inside: true, tv: true },
  twitch: { url: 'https://www.twitch.tv/', inside: true },
  netflix: { url: 'https://www.netflix.com/', inside: false },
  disney: { url: 'https://www.disneyplus.com/', inside: false },
  prime: { url: 'https://www.primevideo.com/', inside: false },
  spotify: { url: 'https://open.spotify.com/', inside: false },
};

let view = null, current = null, win = null, onState = () => {}, onHome = () => {};

function setup(mainWin, stateCb, homeCb) {
  win = mainWin; onState = stateCb; onHome = homeCb;
  const ses = session.fromPartition('persist:fs-media');
  ses.setPermissionRequestHandler((_wc, perm, cb) => cb(perm === 'fullscreen'));
  ses.setPermissionCheckHandler((_wc, perm) => perm === 'fullscreen');
  win.on('resize', layout);
}
function layout() { if (view && win) { const [w, h] = win.getContentSize(); view.setBounds({ x: 0, y: BAR, width: w, height: Math.max(0, h - BAR) }); } }
function state() {
  if (!view) return { open: false };
  const wc = view.webContents;
  return { open: true, app: current, url: wc.getURL(), title: wc.getTitle(), loading: wc.isLoading(), canBack: wc.navigationHistory.canGoBack(), canForward: wc.navigationHistory.canGoForward() };
}
function safeUrl(u) { try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:' ? x.toString() : null; } catch (e) { return null; } }

function open(appId, url) {
  const app = APPS[appId]; if (!app) return { ok: false };
  if (!app.inside) { shell.openExternal(app.url); return { ok: true, external: true }; }
  close();
  view = new WebContentsView({ webPreferences: { partition: 'persist:fs-media', sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  current = appId;
  view.setBackgroundColor('#000000');
  const wc = view.webContents;
  wc.setUserAgent(app.tv ? TV_UA : wc.getUserAgent().replace(/\s*Electron\/\S+/, '').replace(/\s*freestation\/\S+/i, ''));
  wc.setWindowOpenHandler(({ url: u }) => { const s = safeUrl(u); if (s) wc.loadURL(s); return { action: 'deny' }; });
  wc.on('will-navigate', (e, u) => { if (!safeUrl(u)) e.preventDefault(); });
  for (const ev of ['did-navigate', 'did-navigate-in-page', 'page-title-updated', 'did-start-loading', 'did-stop-loading']) wc.on(ev, () => onState(state()));
  wc.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && (input.key === 'F1' || input.key === 'Home') && !input.isAutoRepeat) { event.preventDefault(); onHome(); }
  });
  win.contentView.addChildView(view); layout();
  wc.loadURL(safeUrl(url) || app.url);
  wc.focus();
  return { ok: true };
}
function close() { if (view) { try { win.contentView.removeChildView(view); view.webContents.close(); } catch (e) { /* schon zu */ } view = null; current = null; onState(state()); } }
function nav(cmd, arg) {
  if (!view) return state();
  const wc = view.webContents, h = wc.navigationHistory;
  if (cmd === 'back' && h.canGoBack()) h.goBack();
  else if (cmd === 'forward' && h.canGoForward()) h.goForward();
  else if (cmd === 'reload') wc.reload();
  else if (cmd === 'home') wc.loadURL(APPS[current].url);
  else if (cmd === 'go') { const s = safeUrl(/^[a-z]+:\/\//i.test(arg) ? arg : (/\s/.test(arg) || !/\./.test(arg) ? 'https://duckduckgo.com/?q=' + encodeURIComponent(arg) : 'https://' + arg)); if (s) wc.loadURL(s); }
  else if (cmd === 'focus') wc.focus();
  return state();
}
function setVisible(v) { if (view) { view.setVisible(!!v); if (v) view.webContents.focus(); } }
// Controller-Tasten an die Seite schicken (YouTube TV wird mit Pfeilen, Enter und Escape bedient).
function key(code) { if (view) { const wc = view.webContents; wc.sendInputEvent({ type: 'keyDown', keyCode: code }); if (code.length === 1) wc.sendInputEvent({ type: 'char', keyCode: code }); wc.sendInputEvent({ type: 'keyUp', keyCode: code }); } }
module.exports = { setup, open, close, nav, setVisible, key, state, APPS, BAR };
