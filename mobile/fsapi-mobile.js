/* FreeStation für Android (Capacitor): stellt dieselbe "window.fsapi"-Schnittstelle bereit wie die Windows-App,
 * damit die Oberfläche (src/renderer/app.js) unverändert läuft.
 *  - Einstellungen, Spielstände, Erfolge: localStorage
 *  - Konto, Cloud-Speicher, Ranglisten: Supabase-Funktion fs-api (wie am PC)
 *  - Store: Paket laden, SHA-256 prüfen, entpacken, als Dateien speichern (Capacitor Filesystem)
 *  - YouTube öffnet die YouTube-App; PC-Funktionen (WLAN, HDMI, Virenscan, Steam) gibt es am Handy nicht. */
(function () {
  'use strict';
  const D = window.FS_DATA;
  const CAP = window.Capacitor;
  const plugin = (n) => (CAP && CAP.Plugins && CAP.Plugins[n]) || (CAP && CAP.registerPlugin ? CAP.registerPlugin(n) : null);
  const FSYS = plugin('Filesystem'), APP = plugin('App'), ORIENT = plugin('ScreenOrientation'), CLIP = plugin('Clipboard');
  const DEFAULTS = { lang: 'system', sound: true, fullscreen: true, renderer: 'auto', highPerf: true, tutorialDone: false, vibration: true, vibStrength: 'medium',
    uiHaptics: true, clock: 'system', autoUpdate: true, saves: {}, achievements: {}, stats: {}, account: null, cloud: true, online: true, gameOpts: {}, saveTimes: {},
    lastSync: null, volume: 0.8, audioOut: '', tvMode: false, overscan: 0, inputMode: 'touch', oskLayout: 'auto', autostart: false, defenderScan: true, pcGames: [] };
  const KEY = 'fs.settings', INST = 'fs.installed';
  const read = () => { try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return Object.assign({}, DEFAULTS); } };
  const write = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* voll */ } };
  const installed = () => { try { return JSON.parse(localStorage.getItem(INST) || '{}'); } catch (e) { return {}; } };
  const forRenderer = (s) => { const c = Object.assign({}, s); c.account = s.account ? { username: s.account.username, displayName: s.account.displayName, isAdmin: !!s.account.isAdmin } : null; return c; };
  const listeners = {};
  const on = (n) => (cb) => { (listeners[n] = listeners[n] || []).push(cb); };
  const emit = (n, v) => (listeners[n] || []).forEach((cb) => { try { cb(v); } catch (e) { console.error(e); } });

  /* ---------- Sprache ---------- */
  function resolveLang(code) {
    if (!code) return 'en';
    if (D.locales[code]) return code;
    const lower = String(code).toLowerCase();
    if (lower.startsWith('zh')) return /tw|hk|mo|hant/.test(lower) ? 'zh-TW' : 'zh-CN';
    const base = lower.split(/[-_]/)[0];
    if (base === 'no' || base === 'nn') return 'nb';
    if (base === 'tl') return 'fil';
    return D.locales[base] ? base : 'en';
  }
  function systemLang() { for (const l of navigator.languages || [navigator.language]) { const r = resolveLang(l); if (r !== 'en' || /^en/i.test(l)) return r; } return 'en'; }
  const effectiveLang = (s) => (s.lang && s.lang !== 'system' ? s.lang : systemLang());

  /* ---------- Spiele: mitgelieferte (www/games) und aus dem Store installierte (Dateien) ---------- */
  let baseCache = {};
  async function gameBase(id) {
    if (baseCache[id]) return baseCache[id];
    const r = await FSYS.getUri({ directory: 'DATA', path: 'games/' + id });
    return (baseCache[id] = CAP.convertFileSrc(r.uri) + '/');
  }
  function pub(m, base, locales) {
    const url = (f) => (f ? base + f.split('/').map(encodeURIComponent).join('/') : null);
    return { id: m.id, title: m.title, description: m.description, author: m.author, version: m.version, license: m.license, ageRating: m.ageRating, tags: m.tags || [], entry: m.entry,
      source: base.startsWith('games/') ? 'bundled' : 'user', controls: m.controls || [], platforms: m.platforms || ['desktop'], graphics: m.graphics || null, locales: locales || [],
      achievements: Array.isArray(m.achievements) ? m.achievements.map((a) => ({ id: a.id, name: a.name, description: a.description || '' })) : [],
      icon: url(m.icon || 'icon.svg'), banner: url(m.banner), logo: url(m.logo), base };
  }
  const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
  async function gameList() {
    const map = new Map();
    for (const b of D.bundled) map.set(b.manifest.id, pub(b.manifest, 'games/' + b.manifest.id + '/', b.locales));
    const inst = installed();
    for (const id of Object.keys(inst)) {
      const it = inst[id]; const old = map.get(id);
      if (old && cmp(it.manifest.version, old.version) <= 0) continue;
      try { map.set(id, pub(it.manifest, await gameBase(id), it.locales)); } catch (e) { /* Datei fehlt */ }
    }
    return [...map.values()];
  }

  /* ---------- ZIP lesen (Store-Pakete), ohne Bibliothek: DecompressionStream("deflate-raw") ---------- */
  async function inflate(bytes) { const ds = new DecompressionStream('deflate-raw'); const out = new Response(new Blob([bytes]).stream().pipeThrough(ds)); return new Uint8Array(await out.arrayBuffer()); }
  async function unzip(buf) {
    const u = new Uint8Array(buf), dv = new DataView(buf); let eocd = -1;
    for (let i = u.length - 22; i >= Math.max(0, u.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('zip');
    const count = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true); const files = [];
    for (let n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('zip');
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nlen)); p += 46 + nlen + elen + clen;
      if (name.endsWith('/')) continue;
      if (name.includes('..') || name.startsWith('/') || name.includes('\\')) throw new Error('zip path');
      const lnl = dv.getUint16(off + 26, true), lel = dv.getUint16(off + 28, true), start = off + 30 + lnl + lel;
      const raw = u.subarray(start, start + csize);
      files.push({ name, data: method === 0 ? raw : method === 8 ? await inflate(raw) : null });
    }
    return files;
  }
  const b64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
  const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  const C = D.store;
  const HEAD = { apikey: C.anonKey, Authorization: 'Bearer ' + C.anonKey };
  const publicUrl = (p) => C.url + '/storage/v1/object/public/' + C.bucket + '/' + p.split('/').map(encodeURIComponent).join('/');
  async function catalog() {
    const r = await fetch(C.url + '/rest/v1/fs_games?select=*&status=eq.approved&order=updated_at.desc', { headers: HEAD });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (await r.json()).map((x) => ({ id: x.id, title: x.title, description: x.description, author: x.author, version: x.version, license: x.license, ageRating: x.age_rating,
      graphics: x.graphics, tags: x.tags || [], languages: x.languages || [], achievements: x.achievements, size: Number(x.package_size), downloads: Number(x.downloads), updatedAt: x.updated_at,
      platforms: x.platforms || ['desktop'], controls: x.controls || [], sourceUrl: x.source_url || null,
      icon: x.icon_path ? publicUrl(x.icon_path) : null, banner: x.banner_path ? publicUrl(x.banner_path) : null, logo: x.logo_path ? publicUrl(x.logo_path) : null }));
  }
  const stage = async (name, fn) => { try { return await fn(); } catch (e) { const x = new Error(name + ': ' + (e && e.message ? e.message : String(e))); x.code = name; throw x; } };
  async function writeGame(id, files, m, onP) {
    await stage('clean', async () => { try { await FSYS.rmdir({ directory: 'DATA', path: 'games/' + id, recursive: true }); } catch (e) { /* neu */ } });
    let n = 0;
    for (const f of files) {
      let data = f.data;
      if (/\.html?$/i.test(f.name) && window.FS_GAME_META) { const t = new TextDecoder().decode(data); if (!t.includes('Content-Security-Policy')) data = new TextEncoder().encode(t.replace(/<head([^>]*)>/i, (x) => x + window.FS_GAME_META)); }
      await stage('write ' + f.name, async () => { for (let a = 0; ; a++) { try { await FSYS.writeFile({ directory: 'DATA', path: 'games/' + id + '/' + f.name, data: b64(data), recursive: true }); return; } catch (e) { if (a >= 2) throw e; await new Promise((r) => setTimeout(r, 150)); } } });
      if (onP) onP(0.9 + 0.1 * (++n / files.length));
    }
    const inst = installed(); inst[id] = { manifest: m, locales: files.map((f) => (/^locales\/([a-zA-Z-]+)\.json$/.exec(f.name) || [])[1]).filter(Boolean) };
    localStorage.setItem(INST, JSON.stringify(inst)); delete baseCache[id];
  }
  async function install(id) {
    if (!FSYS) throw new Error('Filesystem plugin missing');
    const row = await stage('catalog', async () => { const rows = await (await fetch(C.url + '/rest/v1/fs_games?select=*&status=eq.approved&id=eq.' + encodeURIComponent(id), { headers: HEAD })).json(); if (!rows[0]) throw new Error('not in store'); return rows[0]; });
    const size = Number(row.package_size);
    const buf = await stage('download', async () => {
      const res = await fetch(publicUrl(row.package_path)); if (!res.ok) throw new Error('HTTP ' + res.status);
      const reader = res.body.getReader(); const parts = []; let got = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; got += value.length; if (got > size + 1024) throw new Error('too big'); parts.push(value); emit('store-progress', { id, p: Math.min(0.9, got / size * 0.9) }); }
      const b = await new Blob(parts).arrayBuffer(); if (b.byteLength !== size) throw new Error('incomplete'); return b;
    });
    await stage('checksum', async () => { if (hex(await crypto.subtle.digest('SHA-256', buf)) !== row.package_sha256) throw new Error('wrong checksum'); });
    const files = await stage('unzip', () => unzip(buf));
    const mf = files.find((f) => f.name === 'manifest.json'); if (!mf) throw new Error('manifest missing');
    const m = JSON.parse(new TextDecoder().decode(mf.data));
    if (m.id !== row.id || m.version !== row.version || m.free !== true || m.price !== 0) throw new Error('manifest mismatch');
    await writeGame(id, files, m, (p) => emit('store-progress', { id, p }));
    fetch(C.url + '/rest/v1/rpc/fs_count_download', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, HEAD), body: JSON.stringify({ game: id }) }).catch(() => {});
    return row.version;
  }
  /* Eigenes Spiel hinzufügen (.fsgame / .zip): gleiche Regeln wie am PC, kurz gefasst. */
  const LIC = ['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', 'Unlicense', 'CC0-1.0', 'CC-BY-4.0', 'CC-BY-SA-4.0', 'GPL-3.0', 'LGPL-3.0', 'MPL-2.0', 'Zlib', 'Freeware-FreeStation'];
  const OKEXT = /\.(html?|css|m?js|json|png|jpe?g|webp|gif|svg|mp3|ogg|wav|woff2?|ttf|otf|txt|md|wasm|ico|wgsl|eot)$/i, BADEXT = /\.(exe|dll|bat|cmd|msi|ps1|sh|scr|com|jar|vbs|lnk|apk)$/i;
  const BADCODE = [[/adsbygoogle|googletag|doubleclick|googlesyndication|admob|applovin|unityads/i, 'ads'], [/google-analytics|googletagmanager|gtag\(|mixpanel|segment\.com|hotjar|sentry\.io/i, 'tracking'], [/stripe\.com|paypal\.com|js\.stripe|paddle\.com|in[-_ ]?app[-_ ]?purchase/i, 'payments']];
  function checkGame(files) {
    const errors = []; const mf = files.find((f) => f.name === 'manifest.json'); if (!mf) return { errors: ['manifest.json missing'] };
    let m; try { m = JSON.parse(new TextDecoder().decode(mf.data)); } catch (e) { return { errors: ['manifest.json is not valid JSON'] }; }
    if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(m.id || '')) errors.push('id: a-z, 0-9, "-" (3-40)');
    if (typeof m.title !== 'string' || !m.title.trim()) errors.push('title missing');
    if (!/^\d+\.\d+\.\d+$/.test(m.version || '')) errors.push('version like 1.0.0');
    if (!m.author) errors.push('author missing');
    if (m.free !== true || m.price !== 0) errors.push('free must be true and price 0');
    if (m.ads || m.inAppPurchases) errors.push('no ads or purchases');
    if (!LIC.includes(m.license)) errors.push('license must be one of: ' + LIC.join(', '));
    if (![0, 6, 12, 16, 18].includes(m.ageRating)) errors.push('ageRating 0/6/12/16/18');
    if (!m.entry || !files.some((f) => f.name === m.entry)) errors.push('entry file missing');
    let total = 0;
    for (const f of files) {
      total += f.data.length;
      if (BADEXT.test(f.name)) errors.push('forbidden file: ' + f.name); else if (!OKEXT.test(f.name)) errors.push('file type not allowed: ' + f.name);
      if (/\.(html?|m?js|css|json)$/i.test(f.name) && f.data.length < 5e6) { const t = new TextDecoder().decode(f.data);
        for (const [re, why] of BADCODE) if (re.test(t)) errors.push(why + ' found in ' + f.name);
        if (/\b(?:fetch|XMLHttpRequest|WebSocket)\b[^;\n]{0,80}https?:\/\//i.test(t) || /<(?:script|iframe|img|link)[^>]+(?:src|href)=["']https?:\/\//i.test(t)) errors.push('internet address in ' + f.name); }
    }
    if (total > 100 * 1048576) errors.push('larger than 100 MB');
    return { errors, m };
  }
  async function addGame() {
    const file = await new Promise((resolve) => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.fsgame,.zip,application/zip,application/octet-stream'; i.onchange = () => resolve(i.files[0] || null); i.addEventListener('cancel', () => resolve(null)); i.click(); });
    if (!file) return { canceled: true };
    try {
      const files = await unzip(await file.arrayBuffer());
      const { errors, m } = checkGame(files);
      if (errors.length) return { ok: false, errors, warnings: [] };
      const games = await gameList(); const bundledIds = D.bundled.map((b) => b.manifest.id);
      if (bundledIds.includes(m.id)) return { ok: false, errors: ['A game with id "' + m.id + '" already exists.'], warnings: [] };
      await writeGame(m.id, files, m);
      const list = await gameList(); return { ok: true, warnings: [], game: list.find((g) => g.id === m.id), games: list };
    } catch (e) { return { ok: false, errors: [String(e && e.message || e)], warnings: [] }; }
  }

  /* ---------- Konto und Cloud ---------- */
  async function api(action, payload) {
    const r = await fetch(C.url + '/functions/v1/fs-api', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, HEAD), body: JSON.stringify(Object.assign({ action }, payload || {})) });
    let j = {}; try { j = await r.json(); } catch (e) { /* leer */ }
    if (!j.ok) { const e = new Error(j.error || 'network'); e.code = j.error || 'network'; throw e; }
    return j;
  }
  let syncError = null, lastPresence = null, hb = null;
  async function sync(pull) {
    const s = read(); if (!s.account || s.cloud === false) return;
    try {
      if (pull) {
        const r = await api('saves_get', { token: s.account.token });
        for (const row of r.saves) {
          const id = row.game_id, cloudAt = new Date(row.updated_at).getTime(), localAt = new Date(s.saveTimes[id] || 0).getTime();
          s.achievements[id] = [...new Set([...(s.achievements[id] || []), ...(row.achievements || [])])];
          if (cloudAt > localAt) { s.saves[id] = row.data || {}; s.stats[id] = Object.assign({}, s.stats[id], row.stats); s.saveTimes[id] = new Date(cloudAt).toISOString(); }
        }
      }
      const ids = new Set([...Object.keys(s.saves), ...Object.keys(s.achievements), ...Object.keys(s.stats)]);
      const saves = [...ids].filter((id) => !(s.gameOpts[id] && s.gameOpts[id].autosave === false)).map((id) => ({ game_id: id, data: s.saves[id] || {}, achievements: s.achievements[id] || [], stats: s.stats[id] || {}, updated_at: s.saveTimes[id] || new Date(0).toISOString() }));
      await api('saves_put', { token: s.account.token, saves });
      s.lastSync = new Date().toISOString(); syncError = null; write(s);
      if (pull) emit('synced', { settings: forRenderer(s) });
    } catch (e) { syncError = e.code || e.message; if (e.code === 'not_logged_in') { s.account = null; write(s); } }
  }
  async function heartbeat() {
    clearTimeout(hb); hb = setTimeout(heartbeat, 60000);
    const s = read(); if (!s.account || s.online === false) return;
    try { lastPresence = await api('presence', { token: s.account.token, game_id: currentGame }); emit('presence', lastPresence); } catch (e) { /* offline */ }
  }
  let currentGame = null;
  async function signedIn(r) {
    const s = read(); s.account = { token: r.token, username: r.account.username, displayName: r.account.displayName, isAdmin: r.account.isAdmin }; write(s);
    await sync(true); heartbeat();
    const s2 = read(); return { ok: true, account: forRenderer(s2).account, lastSync: s2.lastSync, recoveryCode: r.recoveryCode };
  }
  const fail = (e) => ({ ok: false, error: e.code || e.message });
  const touchSave = (s, id) => { s.saveTimes[id] = new Date().toISOString(); };
  let syncT = null; const later = () => { clearTimeout(syncT); syncT = setTimeout(() => sync(false), 4000); };

  window.fsapi = {
    boot: async () => {
      const s = read();
      return { settings: forRenderer(s), lang: effectiveLang(s), systemLang: systemLang(), systemLocale: navigator.language, locales: D.locales, gameKeys: D.gameKeys,
        games: await gameList(), apps: [], fullscreen: true, version: D.version, platform: 'android', storeUrl: C.url, guides: D.guides };
    },
    setSettings: async (patch) => {
      const s = read();
      if (patch && typeof patch === 'object') for (const k of Object.keys(patch)) if (k in DEFAULTS && !['account', 'saves', 'achievements', 'stats'].includes(k)) s[k] = patch[k];
      write(s); return { settings: forRenderer(s), lang: effectiveLang(s) };
    },
    gpu: async () => null, system: async () => ({}), restart: async () => location.reload(), setFullscreen: async () => true,
    gameOpen: async (open, id) => { currentGame = open ? id || null : null; heartbeat(); },
    saveGame: async (id, data) => { const s = read(); s.saves[id] = Object.assign({}, s.saves[id], data); touchSave(s, id); write(s); later(); return true; },
    addGame: addGame,
    award: async (id, ach) => { const s = read(); const l = s.achievements[id] || (s.achievements[id] = []); if (!l.includes(ach)) l.push(ach); touchSave(s, id); write(s); later(); return l; },
    played: async (id, ms) => { const s = read(); const st = s.stats[id] || (s.stats[id] = { plays: 0, ms: 0, last: 0 }); st.plays++; st.ms += Math.max(0, Math.min(ms || 0, 864e5)); st.last = Date.now(); touchSave(s, id); write(s); later(); return s.stats; },
    apps: async () => [], locateApp: async () => [], launchApp: async () => ({ ok: false }), openWebsite: async () => {},
    storeCatalog: async () => { try { return { ok: true, games: await catalog() }; } catch (e) { return { ok: false, error: e.message }; } },
    storeInstall: async (id) => { try { const v = await install(id); const games = await gameList(); return { ok: true, version: v, scan: 'off', game: games.find((g) => g.id === id), games }; } catch (e) { return { ok: false, error: e.message }; } },
    uninstall: async (id) => { const inst = installed(); delete inst[id]; localStorage.setItem(INST, JSON.stringify(inst)); try { await FSYS.rmdir({ directory: 'DATA', path: 'games/' + id, recursive: true }); } catch (e) { /* weg */ } return { ok: true, games: await gameList() }; },
    // Updates der Android-App kommen über die neue APK / den Play Store.
    updateCheck: async () => ({ ok: true, current: D.version, available: false }), updateDownload: async () => ({}), updateRestart: async () => location.reload(),
    onStoreProgress: on('store-progress'), onUpdateProgress: on('x'), onUpdateReady: on('x'), onUpdateInstalling: on('x'),
    accountInfo: async () => { const s = read(); return { account: forRenderer(s).account, cloud: s.cloud !== false, online: s.online !== false, lastSync: s.lastSync, syncError, presence: lastPresence }; },
    login: async (u, p) => { try { return await signedIn(await api('login', { username: u, password: p })); } catch (e) { return fail(e); } },
    register: async (u, d, p) => { try { return await signedIn(await api('register', { username: u, displayName: d, password: p })); } catch (e) { return fail(e); } },
    logout: async () => { const s = read(); if (s.account) { await sync(false); api('offline', { token: s.account.token }).catch(() => {}); api('logout', { token: s.account.token }).catch(() => {}); } s.account = null; s.lastSync = null; write(s); return { ok: true }; },
    resetPassword: async (u, c, p) => { try { return await signedIn(await api('reset_password', { username: u, code: c, newPassword: p })); } catch (e) { return fail(e); } },
    recoveryNew: async (p) => { const s = read(); if (!s.account) return { ok: false }; try { return await api('recovery_new', { token: s.account.token, password: p }); } catch (e) { return fail(e); } },
    recoveryStatus: async () => { const s = read(); if (!s.account) return { ok: false }; try { return await api('recovery_status', { token: s.account.token }); } catch (e) { return fail(e); } },
    recoverySave: async (u, c) => {
      // Am Handy: als Textdatei in "Dokumente" speichern (oder teilen), sonst kopieren.
      const text = 'FreeStation\n\nUsername: ' + u + '\nRecovery code: ' + c + '\n\nThe code works once. After you use it, FreeStation shows a new one.\n';
      try { await FSYS.writeFile({ directory: 'DOCUMENTS', path: 'FreeStation-Code-' + u + '.txt', data: text, encoding: 'utf8', recursive: true }); return { ok: true }; }
      catch (e) { try { await navigator.clipboard.writeText(c); return { ok: true }; } catch (x) { return { ok: false }; } }
    },
    recoveryLoad: async () => new Promise((resolve) => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = '.txt,text/plain';
      i.onchange = async () => { const f = i.files[0]; if (!f) return resolve({ canceled: true }); const t = await f.text(); const code = (/[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}/.exec(t) || [])[0]; const user = (/Username:\s*([a-z0-9_]{3,20})/i.exec(t) || [])[1]; resolve({ ok: !!code, code, username: user }); };
      i.click();
    }),
    copyText: async (t) => { try { if (CLIP) await CLIP.write({ string: t }); else await navigator.clipboard.writeText(t); } catch (e) { /* egal */ } return true; },
    sync: async () => { await sync(false); const s = read(); return { lastSync: s.lastSync, syncError, settings: forRenderer(s) }; },
    scores: async (id) => { try { const s = read(); return await api('scores_top', { game_id: id, token: s.account && s.account.token }); } catch (e) { return fail(e); } },
    gameOpts: async (id, patch) => { const s = read(); const o = s.gameOpts[id] || (s.gameOpts[id] = {}); for (const k of ['vibration', 'online', 'autosave']) if (patch && typeof patch[k] === 'boolean') o[k] = patch[k]; write(s); return s.gameOpts; },
    setNet: async (patch) => { const s = read(); for (const k of ['cloud', 'online']) if (patch && typeof patch[k] === 'boolean') s[k] = patch[k]; write(s); heartbeat(); return { cloud: s.cloud, online: s.online }; },
    // YouTube: in der YouTube-App bzw. im Browser öffnen.
    mediaOpen: async () => {
      // YouTube bleibt in dieser App (WebView). Zurück-Taste: erst Listener entfernen, damit Android die Seite zurückgeht.
      try { if (APP && APP.removeAllListeners) await APP.removeAllListeners(); } catch (e) { /* egal */ }
      location.href = 'https://m.youtube.com/'; return { ok: true, external: true };
    },
    mediaClose: async () => ({ ok: true }), mediaNav: async () => ({}), mediaVisible: async () => {}, mediaKey: async () => {},
    onMediaState: on('media'), onSynced: on('synced'), onPresence: on('presence'),
    quit: async () => { if (APP) APP.exitApp(); }, onExitGame: on('exit-game'), onHome: on('home'), onFullscreen: on('x'),
    wifiList: async () => ({ ok: false, error: 'windows_only', networks: [] }), wifiStatus: async () => ({ ok: false }), wifiConnect: async () => ({ ok: false }),
    openSettings: async () => ({ ok: false }), project: async () => ({ ok: false }), displays: async () => [], moveDisplay: async () => ({ ok: false }), defender: async () => ({ available: false }),
    pcGames: async () => [], pcLaunch: async () => ({ ok: false }), pcAdd: async () => ({ canceled: true }), pcImport: async () => ({ canceled: true }), pcRemove: async () => ({ ok: true }),
    legal: async () => D.legal, setZoom: async () => true,
    setOrientation: async (o) => { try { if (!ORIENT) return; if (o === 'portrait') await ORIENT.lock({ orientation: 'portrait' }); else await ORIENT.unlock(); } catch (e) { /* egal */ } },
  };

  // Android-Zurück-Taste: im Spiel -> Spiel verlassen, sonst wie Esc.
  if (APP) APP.addListener('backButton', () => {
    if (!document.getElementById('game').hidden) emit('exit-game');
    else window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  });
  setTimeout(() => { sync(true); heartbeat(); }, 2500);
  setInterval(() => sync(false), 5 * 60000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sync(false); });
})();
