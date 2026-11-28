'use strict';
/**
 * Medien-Apps in FreeStation:
 *  - YouTube: startet wie ein Spiel im Vollbild (TV-Oberfläche, Controller), ohne Leiste. Anmeldung bleibt nur in FreeStation gespeichert.
 *  - Browser: jede Website, mit Leiste oben (Zurück, Vor, Neu laden, Start, Adresse/Google-Suche).
 *    Mit Controller: linker Stick bewegt einen Mauszeiger, A klickt, rechter Stick scrollt – so gehen auch Seiten ohne Controller-Unterstützung.
 * Beide laufen in einer eigenen, abgeschotteten Sitzung (persist:fs-media): kein Zugriff auf FreeStation, keine Node-Funktionen.
 * Berechtigungen (Mikrofon, Kamera, Standort, Benachrichtigungen …) werden IMMER nachgefragt.
 */
const { WebContentsView, session } = require('electron');

const BAR = 64;
const TV_UA = 'Mozilla/5.0 (Linux; Tizen 6.5) AppleWebKit/537.36 (KHTML, like Gecko) 94.0.4606.31/6.5 TV Safari/537.36';
const APPS = {
  youtube: { url: 'https://www.youtube.com/tv', tv: true, bar: false, hosts: /(^|\.)(youtube\.com|youtu\.be|google\.com|googlevideo\.com|gstatic\.com|ytimg\.com|accounts\.google\.[a-z.]+|consent\.google\.[a-z.]+)$/ },
  browser: { url: 'https://www.google.com/', tv: false, bar: true, hosts: null },
};
let view = null, current = null, win = null, onState = () => {}, onHome = () => {}, onAsk = null;
let cur = { x: 200, y: 200 }, curTimer = null, dark = true, forceOff = false;

function setup(mainWin, stateCb, homeCb, askCb) {
  win = mainWin; onState = stateCb; onHome = homeCb; onAsk = askCb;
  const ses = session.fromPartition('persist:fs-media');
  // Immer fragen (nichts wird gemerkt). Vollbild ist erlaubt.
  ses.setPermissionRequestHandler((wc, perm, cb, details) => {
    if (perm === 'fullscreen') return cb(true);
    if (!onAsk) return cb(false);
    let origin = ''; try { origin = new URL(details.requestingUrl || wc.getURL()).hostname; } catch (e) { /* leer */ }
    const kind = perm === 'media' ? ((details.mediaTypes || []).includes('video') ? 'camera' : 'microphone') : perm;
    setVisible(false);
    onAsk({ origin, perm: kind }).then((ok) => { setVisible(true); cb(!!ok); }).catch(() => { setVisible(true); cb(false); });
  });
  ses.setPermissionCheckHandler((_wc, perm) => perm === 'fullscreen');
  win.on('resize', layout);
}
const app = () => APPS[current] || {};
function layout() { if (view && win) { const [w, h] = win.getContentSize(), top = app().bar ? BAR : 0; view.setBounds({ x: 0, y: top, width: w, height: Math.max(0, h - top) }); } }
function state() {
  if (!view) return { open: false };
  const wc = view.webContents;
  return { open: true, app: current, url: wc.getURL(), title: wc.getTitle(), loading: wc.isLoading(), canBack: wc.navigationHistory.canGoBack(), canForward: wc.navigationHistory.canGoForward() };
}
function safeUrl(u) { try { const x = new URL(u); return x.protocol === 'https:' || x.protocol === 'http:' ? x.toString() : null; } catch (e) { return null; } }
// Eingabe aus der Adressleiste: Adresse öffnen oder mit Google suchen.
function toUrl(text) {
  const t = String(text || '').trim(); if (!t) return null;
  if (/^https?:\/\//i.test(t)) return safeUrl(t);
  if (!/\s/.test(t) && /^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?([/?#].*)?$/i.test(t)) return safeUrl('http://' + t);
  if (!/\s/.test(t) && /^[\w-]+(\.[\w-]+)+(:\d+)?([/?#].*)?$/.test(t)) return safeUrl('https://' + t);
  return 'https://www.google.com/search?q=' + encodeURIComponent(t);
}

function open(appId, url) {
  const a = APPS[appId]; if (!a) return { ok: false };
  close(true);
  view = new WebContentsView({ webPreferences: { partition: 'persist:fs-media', sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } });
  current = appId;
  view.setBackgroundColor('#000000');
  const wc = view.webContents;
  wc.setUserAgent(a.tv ? TV_UA : wc.getUserAgent().replace(/\s*Electron\/\S+/, '').replace(/\s*freestation\/\S+/i, ''));
  wc.setWindowOpenHandler(({ url: u }) => { const s = safeUrl(u); if (s) wc.loadURL(s); return { action: 'deny' }; });
  wc.on('will-navigate', (e, u) => { if (!safeUrl(u)) e.preventDefault(); });
  // App beendet sich selbst (YouTube: B / Zurück auf der Startseite ruft window.close()), Absturz oder fremde Seite: alles aufräumen.
  const self = view;
  const gone = () => { if (view === self) { try { win.contentView.removeChildView(self); } catch (e) {} view = null; current = null; onState({ open: false, closed: true }); } };
  wc.once('destroyed', gone);
  wc.on('render-process-gone', () => { try { wc.close(); } catch (e) {} gone(); });
  wc.on('did-navigate', (_e, u) => {
    if (!a.hosts) return;
    try { const h = new URL(u); if (h.protocol === 'about:' || !a.hosts.test(h.hostname)) { wc.close(); gone(); } } catch (e) { /* ungültig */ }
  });
  for (const ev of ['did-navigate', 'did-navigate-in-page', 'page-title-updated', 'did-start-loading', 'did-stop-loading']) wc.on(ev, () => onState(state()));
  wc.on('did-finish-load', () => { if (current === 'browser') { drawCursor(); applyDark(); } });
  wc.on('did-navigate', () => { forceOff = false; });
  wc.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && (input.key === 'F1' || input.key === 'Home') && !input.isAutoRepeat) { event.preventDefault(); onHome(); }
  });
  win.contentView.addChildView(view); layout();
  const [w, h] = win.getContentSize(); cur = { x: Math.round(w / 2), y: Math.round((h - (a.bar ? BAR : 0)) / 2) };
  wc.loadURL(toUrl(url) || a.url);
  wc.focus();
  return { ok: true };
}
function close(silent) {
  if (!view) return;
  const v = view; view = null; current = null;
  try { win.contentView.removeChildView(v); v.webContents.close(); } catch (e) { /* schon zu */ }
  if (!silent) onState({ open: false });
}
function nav(cmd, arg) {
  if (!view) return state();
  const wc = view.webContents, h = wc.navigationHistory;
  if (cmd === 'back' && h.canGoBack()) h.goBack();
  else if (cmd === 'forward' && h.canGoForward()) h.goForward();
  else if (cmd === 'reload') wc.reload();
  else if (cmd === 'home') wc.loadURL(app().url);
  else if (cmd === 'go') { const u = toUrl(arg); if (u) wc.loadURL(u); }
  else if (cmd === 'dark') toggleDark();
  else if (cmd === 'focus') wc.focus();
  return state();
}
function setVisible(v) { if (view) { view.setVisible(!!v); if (v) view.webContents.focus(); } }
// Controller-Tasten an die Seite schicken (YouTube TV wird mit Pfeilen, Enter und Escape bedient).
function key(code) { if (view) { const wc = view.webContents; wc.sendInputEvent({ type: 'keyDown', keyCode: code }); if (code.length === 1) wc.sendInputEvent({ type: 'char', keyCode: code }); wc.sendInputEvent({ type: 'keyUp', keyCode: code }); } }
// Text in das gerade fokussierte Feld der Website schreiben (Bildschirmtastatur).
function insertText(text) { if (view && typeof text === 'string' && text.length <= 2000) view.webContents.insertText(text); }

/* ---------- Dunkler Modus für Websites ----------
 * Standard: dunkel. Seiten mit eigenem dunklen Design folgen automatisch (prefers-color-scheme). Helle Seiten ohne Dunkel-Design
 * werden zusätzlich abgedunkelt (Farben invertiert, Bilder und Videos bleiben normal). Pro Seite abschaltbar (🌙 in der Leiste). */
const DARK_CSS = 'html{filter:invert(1) hue-rotate(180deg)!important;background:#fff!important}img,picture,video,canvas,svg image,iframe,[style*="background-image"]{filter:invert(1) hue-rotate(180deg)!important}';
let darkKey = null;
function setDark(on) { dark = !!on; applyDark(); }
async function applyDark() {
  if (!view || current !== 'browser') return;
  const wc = view.webContents;
  try { if (darkKey) { await wc.removeInsertedCSS(darkKey); darkKey = null; } } catch (e) { darkKey = null; }
  if (!dark || forceOff) return;
  try {
    const light = await wc.executeJavaScript(`(function(){var m=document.querySelector('meta[name=color-scheme]');if(m&&/dark/.test(m.content))return false;var c=getComputedStyle(document.body||document.documentElement).backgroundColor,x=getComputedStyle(document.documentElement).backgroundColor,p=function(s){var a=s.match(/[\d.]+/g);return a?{r:+a[0],g:+a[1],b:+a[2],a:a[3]===undefined?1:+a[3]}:{a:0}};var b=p(c);if(!b.a)b=p(x);if(!b.a)return true;return (0.299*b.r+0.587*b.g+0.114*b.b)>110;})()`);
    if (light) darkKey = await wc.insertCSS(DARK_CSS);
  } catch (e) { /* Seite weg */ }
}
function toggleDark() { forceOff = !forceOff; applyDark(); return !forceOff; }

/* ---------- Mauszeiger für den Controller (Browser) ---------- */
function drawCursor() {
  if (!view || current !== 'browser') return;
  clearTimeout(curTimer);
  curTimer = setTimeout(() => {
    if (!view) return;
    const js = `(function(){var c=document.getElementById('__fs_cursor');if(!c){c=document.createElement('div');c.id='__fs_cursor';c.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;width:22px;height:22px;margin:-3px 0 0 -3px;border-left:4px solid #ff8a1f;border-top:4px solid #ff8a1f;transform:skewX(-14deg);filter:drop-shadow(0 0 3px #000);transition:opacity .3s';(document.body||document.documentElement).appendChild(c);}c.style.left=${cur.x}+'px';c.style.top=${cur.y}+'px';c.style.opacity='1';})();`;
    view.webContents.executeJavaScript(js, false).catch(() => {});
  }, 16);
}
function pointer(dx, dy) {
  if (!view) return;
  const b = view.getBounds();
  cur.x = Math.max(0, Math.min(b.width - 1, cur.x + dx)); cur.y = Math.max(0, Math.min(b.height - 1, cur.y + dy));
  view.webContents.sendInputEvent({ type: 'mouseMove', x: Math.round(cur.x), y: Math.round(cur.y) });
  drawCursor();
}
function click(button) {
  if (!view) return;
  const wc = view.webContents, x = Math.round(cur.x), y = Math.round(cur.y), btn = button === 'right' ? 'right' : 'left';
  wc.focus();
  wc.sendInputEvent({ type: 'mouseDown', x, y, button: btn, clickCount: 1 });
  wc.sendInputEvent({ type: 'mouseUp', x, y, button: btn, clickCount: 1 });
}
function scroll(dx, dy) { if (view) view.webContents.sendInputEvent({ type: 'mouseWheel', x: Math.round(cur.x), y: Math.round(cur.y), deltaX: -dx, deltaY: -dy, canScroll: true }); }

module.exports = { setDark, toggleDark, setup, open, close, nav, setVisible, key, insertText, pointer, click, scroll, state, toUrl, APPS, BAR };
