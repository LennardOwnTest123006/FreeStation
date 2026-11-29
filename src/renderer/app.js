'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const RTL = { ar: 1, he: 1, fa: 1, ur: 1 };
  const S = {
    settings: {}, lang: 'en', systemLang: 'en', locales: {}, gameKeys: [], games: [], apps: [], version: '', platform: '',
    page: 'home', tab: 'games', sel: { games: 1, media: 0, pc: 0 }, focus: null, groupMem: {}, inGame: null, started: false,
    setCat: 'language', gpu: null, webgpu: '', tutStep: 0, setupStep: -1, filter: {}, pcGames: [], lastInput: 'mouse', offline: false, osk: null,
  };

  /* ---------- Symbole (eigene, einfache Zeichnungen) ---------- */
  const I = {
    bell: '<svg viewBox="0 0 24 24"><path d="M12 22a2.2 2.2 0 0 0 2.2-2.2H9.8A2.2 2.2 0 0 0 12 22zm6.5-6.4V11a6.5 6.5 0 0 0-5-6.3V3.9a1.5 1.5 0 0 0-3 0v.8a6.5 6.5 0 0 0-5 6.3v4.6L3.8 17.3V19h16.4v-1.7z" fill="currentColor"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z" fill="currentColor"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><path d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z" fill="currentColor"/></svg>',
    pad: '<svg viewBox="0 0 24 24"><path d="M7 7h10a5 5 0 0 1 4.8 6.5l-1 3.2a2.6 2.6 0 0 1-4.4 1L14.2 15H9.8l-2.2 2.7a2.6 2.6 0 0 1-4.4-1l-1-3.2A5 5 0 0 1 7 7zm0 3v1.5H5.5V13H7v1.5h1.5V13H10v-1.5H8.5V10zm9.5.2a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm-2 2a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" fill="currentColor"/></svg>',
    keys: '<svg viewBox="0 0 24 24"><path d="M3 6h18a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zm1 2v2h2V8zm3 0v2h2V8zm3 0v2h2V8zm3 0v2h2V8zm3 0v2h4V8zM4 11v2h3v-2zm4 0v2h2v-2zm3 0v2h2v-2zm3 0v2h2v-2zm3 0v2h3v-2zM7 14v2h10v-2z" fill="currentColor"/></svg>',
    mouse: '<svg viewBox="0 0 24 24"><path d="M12 2a6 6 0 0 1 6 6v8a6 6 0 0 1-12 0V8a6 6 0 0 1 6-6zm-1 2.1A4 4 0 0 0 8 8v1h3zm2 0V9h3V8a4 4 0 0 0-3-3.9z" fill="currentColor"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z" fill="currentColor"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8zm8.3 4.6-.1-2.4 2-1.6-2-3.4-2.4.9a8 8 0 0 0-2-1.2L15.4 3h-3.9l-.4 2.5a8 8 0 0 0-2 1.2l-2.4-1-2 3.5 2 1.6a8 8 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-.9a8 8 0 0 0 2 1.2l.4 2.5h3.9l.4-2.5a8 8 0 0 0 2-1.2l2.4.9 2-3.4z" fill="currentColor"/></svg>',
    power: '<svg viewBox="0 0 24 24"><path d="M11 2h2v10h-2zM7.1 5.4l1.4 1.4A6 6 0 1 0 15.5 6.8l1.4-1.4A8 8 0 1 1 7.1 5.4z" fill="currentColor"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" fill="currentColor"/></svg>',
    full: '<svg viewBox="0 0 24 24"><path d="M4 4h6v2H6v4H4zm10 0h6v6h-2V6h-4zM4 14h2v4h4v2H4zm14 0h2v6h-6v-2h4z" fill="currentColor"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 9h-3a15 15 0 0 0-1.3-5.6A8 8 0 0 1 18.9 11zM12 4c.9 1.2 1.8 3.7 2 7h-4c.2-3.3 1.1-5.8 2-7zM9.4 5.4A15 15 0 0 0 8.1 11h-3a8 8 0 0 1 4.3-5.6zM5.1 13h3a15 15 0 0 0 1.3 5.6A8 8 0 0 1 5.1 13zM12 20c-.9-1.2-1.8-3.7-2-7h4c-.2 3.3-1.1 5.8-2 7zm2.6-1.4a15 15 0 0 0 1.3-5.6h3a8 8 0 0 1-4.3 5.6z" fill="currentColor"/></svg>',
    upload: '<svg viewBox="0 0 24 24"><path d="M11 16V7.8L7.4 11.4 6 10l6-6 6 6-1.4 1.4L13 7.8V16zm-7 2h16v2H4z" fill="currentColor"/></svg>',
    remote: '<svg viewBox="0 0 24 24"><path d="M3 4h18a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-7v2h3v2H7v-2h3v-2H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm1 2v9h16V6zm6 1.5 5 3-5 3z" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
    resume: '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><path d="M6 6h12v12H6z" fill="currentColor"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><path d="M7 7V6a5 5 0 0 1 10 0v1h3l-1.3 13.2A2 2 0 0 1 16.7 22H7.3a2 2 0 0 1-2-1.8L4 7zm2 0h6V6a3 3 0 0 0-6 0z" fill="currentColor"/></svg>',
    cup: '<svg viewBox="0 0 24 24"><path d="M7 3h10v2h4v3a5 5 0 0 1-5 5h-.3A5 5 0 0 1 13 15.9V18h4v3H7v-3h4v-2.1A5 5 0 0 1 8.3 13H8a5 5 0 0 1-5-5V5h4zm10 4v4a3 3 0 0 0 2-3V7zM5 7v1a3 3 0 0 0 2 3V7z" fill="currentColor"/></svg>',
  };

  /* ---------- Texte ---------- */
  const t = (k) => (S.locales[S.lang] && S.locales[S.lang][k]) || (S.locales.en && S.locales.en[k]) || k;
  function pick(v) {
    if (typeof v === 'string') return v;
    if (!v) return '';
    return v[S.lang] || v[S.lang.split('-')[0]] || v.en || Object.values(v)[0] || '';
  }
  function langName(code, inLang) {
    try { return new Intl.DisplayNames([inLang || code], { type: 'language' }).of(code); } catch (e) { return code; }
  }
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function btn(cls, text, act, group) { const b = el('button', cls + ' f', text); b.type = 'button'; b._act = act; if (group) b.dataset.group = group; return b; }
  function svgEl(html) { const s = el('span'); s.innerHTML = html; return s.firstChild; } // nur eigene, feste Symbole

  /* ---------- Ton ---------- */
  let ac = null;
  function tone(f, when, dur, type, vol) {
    if (!S.settings.sound) return;
    try {
      if (!ac) { ac = new AudioContext(); applySink(); }
      const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + (when || 0);
      o.type = type || 'sine'; o.frequency.value = f;
      const master = S.settings.volume != null ? S.settings.volume : 0.8;
      if (master <= 0) return;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, (vol || 0.04) * master / 0.8), t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.05);
    } catch (e) { /* ohne Ton weiter */ }
  }
  const sfx = {
    boot: () => { [261.6, 329.6, 392, 493.9, 523.3].forEach((f, i) => tone(f, i * 0.09, 2.2, 'sine', 0.035)); tone(1046.5, 0.5, 1.6, 'triangle', 0.015); },
    move: () => tone(1500, 0, 0.035, 'sine', 0.018),
    ok: () => { tone(880, 0, 0.08, 'sine', 0.04); tone(1320, 0.05, 0.12, 'sine', 0.03); },
    back: () => { tone(700, 0, 0.07, 'sine', 0.03); tone(520, 0.05, 0.1, 'sine', 0.03); },
    open: () => { tone(523, 0, 0.18, 'triangle', 0.03); tone(784, 0.06, 0.24, 'triangle', 0.03); },
  };

  /* ---------- Fokus: Richtungs-Navigation für Gamepad, Tastatur und Maus ---------- */
  function layerRoot() {
    if (!$('osk').hidden) return $('osk');
    if (!$('tutorial').hidden) return $('tutorial');
    if (!$('quick').hidden) return $('quick');
    if (!$('dialog').hidden) return $('dialog');
    if (S.inApp && S.barMode) return $('appbar');
    if (S.inGame || S.inApp) return null;
    return $(S.page);
  }
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  function focusables() { const root = layerRoot(); return root ? [...root.querySelectorAll('.f')].filter(visible) : []; }
  function setFocus(e, silent) {
    if (!e) return;
    if (S.focus && S.focus !== e) S.focus.classList.remove('focused');
    S.focus = e; e.classList.add('focused');
    if (e.dataset.group) S.groupMem[e.dataset.group] = e;
    if (e.tagName === 'INPUT') { e.focus(); if (!silent && wantsOsk() && $('osk').hidden && Date.now() - (S.oskClosed || 0) > 500) setTimeout(() => { if (S.focus === e) openOsk(e); }, 0); } else if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
    try { e.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); } catch (x) {}
    if (e._onFocus) e._onFocus();
    if (!silent) { sfx.move(); if (S.settings.uiHaptics) rumble(0, 0.08, 18, true); }
  }
  function ensureFocus() {
    const list = focusables();
    if (!S.focus || !list.includes(S.focus)) {
      const d = list.find((x) => x.dataset.default) || list[0];
      if (d) setFocus(d, true);
    }
  }
  function move(dx, dy) {
    const list = focusables(); if (!list.length) return;
    ensureFocus();
    const cur = S.focus, a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bs = Infinity;
    for (const e of list) {
      if (e === cur) continue;
      const b = e.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2;
      const p = dx ? (bx - ax) * dx : (by - ay) * dy;
      if (p <= 4) continue;
      const side = dx ? Math.max(0, Math.abs(by - ay) - (a.height + b.height) / 4) : Math.max(0, Math.abs(bx - ax) - (a.width + b.width) / 4);
      const score = p + side * 3;
      if (score < bs) { bs = score; best = e; }
    }
    if (!best) return;
    const g = best.dataset.group;
    if (g && g !== cur.dataset.group && S.groupMem[g] && list.includes(S.groupMem[g])) best = S.groupMem[g];
    setFocus(best);
  }
  function activate() { ensureFocus(); if (S.focus && S.focus._act) { sfx.ok(); S.focus._act(); } }
  function back() {
    if (!$('osk').hidden) { closeOsk(); return; }
    if (!$('tutorial').hidden) { if (S.setupStep >= 0) closeSetup(); else closeTutorial(); return; }
    if (!$('quick').hidden) { closeQuick(); return; }
    if (!$('dialog').hidden) { if (!S.dialogLocked) closeDialog(); return; }
    if (S.inApp && S.barMode) { exitBar(); return; }
    if (S.inGame || S.inApp) return;
    if (S.page !== 'home') { showPage('home'); sfx.back(); return; }
    const shelfSel = $('shelf').querySelector('.tile.sel');
    if (S.focus !== shelfSel && shelfSel) { setFocus(shelfSel); sfx.back(); }
  }

  /* ---------- Hintergrund ---------- */
  let bgFlip = false, bgUrl = null;
  function setBg(url) {
    if (url === bgUrl) return; bgUrl = url;
    const a = $(bgFlip ? 'bgA' : 'bgB'), b = $(bgFlip ? 'bgB' : 'bgA'); bgFlip = !bgFlip;
    a.style.backgroundImage = url ? 'url("' + url + '")' : 'none';
    a.classList.add('on'); b.classList.remove('on');
  }

  /* ---------- Startbildschirm ---------- */
  function items() {
    if (S.tab === 'media') return MEDIA.map((m) => ({ kind: 'media', m })).concat(S.games.filter((g) => g.category === 'media').map((g) => ({ kind: 'game', g })), S.apps.map((a) => ({ kind: 'app', a })));
    if (S.tab === 'pc') { const q = (S.pcQ || '').trim().toLowerCase(); return [{ kind: 'pcsearch' }].concat((S.streamApps || []).filter((n) => !q || n.toLowerCase().includes(q)).map((n) => ({ kind: 'stream', n })), [{ kind: 'streamsetup' }], (S.pcGames || []).filter((p) => !q || p.name.toLowerCase().includes(q)).map((p) => ({ kind: 'pc', p })), [{ kind: 'pcadd' }]); }
    const st = S.settings.stats || {};
    const sorted = S.games.filter((g) => g.category !== 'media').sort((a, b) => ((st[b.id] || {}).last || 0) - ((st[a.id] || {}).last || 0) || a.title.localeCompare(b.title));
    // Offline: kein Store, nur installierte Spiele.
    return (S.offline ? [] : [{ kind: 'store' }]).concat(sorted.map((g) => ({ kind: 'game', g })), [{ kind: 'library' }]);
  }
  function tabList() { return S.platform === 'win32' || (S.pcGames && S.pcGames.length) ? ['games', 'pc', 'media'] : ['games', 'media']; }
  function buildTabs() {
    const nav = $('tabs'); nav.textContent = '';
    tabList().forEach((id) => {
      const b = btn('tab' + (S.tab === id ? ' active' : ''), id === 'pc' ? t('pcGames') : t(id), () => { const s = $('shelf').querySelector('.tile.sel'); if (s) setFocus(s); }, 'tabs');
      b.dataset.tab = id;
      b._onFocus = () => { if (S.tab !== id) { S.tab = id; renderHome(true); } };
      nav.appendChild(b);
    });
  }
  function tileArt(item) {
    const art = el('div', 'art');
    if (item.kind === 'game' && item.g.icon) { const im = el('img'); im.src = item.g.icon; im.alt = ''; art.appendChild(im); }
    else if (item.kind === 'game') art.appendChild(el('b', '', item.g.title.charAt(0)));
    else if (item.kind === 'media' && item.m.svg && item.m.id === 'browser') { const w = el('span', 'yt-logo web-logo'); w.appendChild(svgEl(item.m.svg)); art.appendChild(w); art.style.background = item.m.bg; }
    else if (item.kind === 'media' && item.m.svg) { const w = el('span', 'yt-logo'); w.appendChild(svgEl(item.m.svg)); art.appendChild(w); art.style.background = item.m.bg; }
    else if (item.kind === 'media') { art.appendChild(el('span', 'media-art', item.m.mark)); art.style.background = item.m.bg; }
    else if (item.kind === 'pc' && item.p.image) {
      const im = el('img'); im.src = fileUrl(item.p.image); im.alt = ''; art.appendChild(im);
      // Programm-Symbol (kein Titelbild): mittig auf einem zum Symbol passenden Hintergrund; Steam-Titelbilder füllen die ganze Kachel
      if (item.p.art === 'icon') { art.classList.add('icon'); art.style.background = 'linear-gradient(135deg,' + (item.p.tint || '#2a2a3a') + ',#0b0b10)'; }
    }
    else if (item.kind === 'pc') { art.appendChild(svgEl(I.pad)); art.style.background = PC_BG[item.p.kind] || PC_BG.exe; }
    else if (item.kind === 'pcadd') art.appendChild(svgEl(I.plus));
    else if (item.kind === 'pcsearch') art.appendChild(el('span', 'glyph', '🔎'));
    else if (item.kind === 'stream' || item.kind === 'streamsetup') art.appendChild(el('span', 'glyph', item.kind === 'stream' ? '🖥' : '📡'));
    else art.appendChild(svgEl(item.kind === 'store' ? I.bag : item.kind === 'library' ? I.grid : I.remote));
    return art;
  }
  const PC_BG = { steam: 'linear-gradient(135deg,#1b2838,#2a475e)', epic: 'linear-gradient(135deg,#202020,#3a3a3a)', exe: 'linear-gradient(135deg,#2a1d45,#1a1214)', uwp: 'linear-gradient(135deg,#1d3a22,#121a14)' };
  function fileUrl(p) { return 'file:///' + String(p).replace(/\\/g, '/').replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/').replace(/^([A-Za-z])%3A/, '$1:'); }
  function itemName(item) {
    return item.kind === 'pc' ? item.p.name : item.kind === 'pcadd' ? t('addPcGame') : item.kind === 'pcsearch' ? (S.pcQ ? t('search') + ': ' + S.pcQ : t('search')) : item.kind === 'stream' ? item.n : item.kind === 'streamsetup' ? t('streamSetup') : item.kind === 'game' ? item.g.title : item.kind === 'store' ? t('store') : item.kind === 'media' ? mediaName(item.m) : item.kind === 'library' ? t('library') : item.a.name;
  }
  function renderHome(keepTabFocus) {
    buildTabs();
    const shelf = $('shelf'); shelf.textContent = '';
    const list = items();
    let sel = Math.min(S.sel[S.tab] || 0, list.length - 1);
    list.forEach((item, i) => {
      // Eine kaputte Kachel (z. B. ein PC-Spiel mit unerwarteten Daten) darf nie den ganzen Startbildschirm verhindern
      const tile = btn('tile' + (item.kind !== 'game' ? ' special' : ''), null, () => primary(item, i), 'shelf');
      try { tile.appendChild(tileArt(item)); tile.appendChild(el('span', 'label', itemName(item))); } catch (e) { console.error('FreeStation: Kachel', e); tile.appendChild(el('span', 'label', String((item.p && item.p.name) || '?'))); }
      tile._onFocus = () => select(i);
      shelf.appendChild(tile);
    });
    S.groupMem.shelf = shelf.children[sel] || null;
    select(sel);
    if (keepTabFocus) { const tb = $('tabs').querySelector('[data-tab="' + S.tab + '"]'); if (tb) { S.focus = null; setFocus(tb, true); } }
  }
  function select(i) {
    const list = items(); if (!list.length) { $('info').textContent = ''; $('cards').textContent = ''; setBg(null); return; }
    S.sel[S.tab] = i;
    [...$('shelf').children].forEach((c, k) => { c.classList.toggle('sel', k === i); if (k === i) c.dataset.default = '1'; else delete c.dataset.default; });
    const item = list[i];
    setBg(item.kind === 'game' ? item.g.banner : item.kind === 'pc' && item.p.hero ? fileUrl(item.p.hero) : null);
    try { renderInfo(item); } catch (e) { showError(e); const box = $('info'); if (!box.querySelector('.actions') && item.kind === 'game') { const a = el('div', 'actions'); const pb = btn('btn', t('play'), () => launch(item.g), 'actions'); a.appendChild(pb); box.appendChild(a); } }
    try { renderCards(item); } catch (e) { showError(e); }
  }
  // Fehler sichtbar machen (hilft beim Melden), statt dass die Seite still leer bleibt.
  function showError(e) { try { console.error(e); if (S.platform === 'android') toast('⚠ ' + String(e && e.message || e).slice(0, 160)); } catch (x) { /* egal */ } }
  window.addEventListener('error', (ev) => showError(ev.error || ev.message));
  window.addEventListener('unhandledrejection', (ev) => showError(ev.reason));
  // Spiel antippen/anklicken: erst Infos anzeigen (Lizenz, Erfolge, Rangliste), gestartet wird erst mit "Spielen".
  function focusPlay() { const pb = $('info').querySelector('.actions .btn'); if (pb) setFocus(pb); }
  function showGameInfo(g) {
    closeQuick(true);
    if (S.inGame) quitGame();
    S.tab = 'games'; showPage('home');
    const i = items().findIndex((x) => x.kind === 'game' && x.g.id === g.id);
    if (i >= 0) { S.sel.games = i; renderHome(); [...$('shelf').children][i] && setFocus($('shelf').children[i], true); focusPlay(); }
  }
  function primary(item, i) {
    if (item.kind === 'game' || item.kind === 'pc') { select(i); focusPlay(); return; }
    else if (item.kind === 'store') showPage('store');
    else if (item.kind === 'media') openMedia(item.m);
    else if (item.kind === 'library') showPage('library');
    else if (item.kind === 'app') appAction(item.a);
    else if (item.kind === 'pc') launchPc(item.p);
    else if (item.kind === 'pcadd') addPcGame();
    else if (item.kind === 'pcsearch') pcSearch();
    else if (item.kind === 'stream') startStream(item.n);
    else if (item.kind === 'streamsetup') streamSetup();
  }
  function gameLangOwn(g) {
    if (!g.locales || !g.locales.length) return '';
    if (g.locales.includes(S.lang)) return S.lang;
    const b = S.lang.split('-')[0]; return g.locales.includes(b) ? b : '';
  }
  function dimLabel(g) { return g.graphics ? g.graphics.dimensions.toUpperCase() : ''; }
  function renderInfo(item) {
    const box = $('info'); box.textContent = '';
    const meta = el('div', 'meta'), actions = el('div', 'actions');
    if (item.kind === 'game') {
      const g = item.g;
      if (g.logo) { const im = el('img', 'logo'); im.src = g.logo; im.alt = g.title; box.appendChild(im); } else box.appendChild(el('div', 'name', g.title));
      meta.appendChild(el('span', 'pill free', t('free')));
      if (g.license) meta.appendChild(el('span', 'pill lic', '© ' + g.license));
      if (g.graphics) { meta.appendChild(el('span', 'pill', dimLabel(g))); meta.appendChild(el('span', 'pill gpu', g.graphics.api === 'webgpu' ? 'WebGPU' : g.graphics.api)); }
      meta.appendChild(el('span', '', g.author)); meta.appendChild(el('span', 'sep', '·'));
      meta.appendChild(el('span', '', (g.ageRating || 0) + '+')); meta.appendChild(el('span', 'sep', '·'));
      meta.appendChild(el('span', '', gameLangOwn(g) ? t('gameLangOwn') : t('gameLangFs')));
      box.appendChild(meta);
      const play = btn('btn', null, () => launch(g), 'actions'); play.appendChild(svgEl(I.play)); play.appendChild(el('span', '', t('play')));
      actions.appendChild(play);
      actions.appendChild(btn('btn round', '…', () => openGameOptions(g), 'actions'));
    } else if (item.kind === 'store') {
      box.appendChild(el('div', 'name', t('store')));
      meta.appendChild(el('span', 'pill free', t('free'))); meta.appendChild(el('span', '', S.storeGames ? S.storeGames.length + ' ' + t('games') : '')); box.appendChild(meta);
      box.appendChild(el('p', 'desc', t('tagline')));
      const sb = btn('btn', null, () => showPage('store'), 'actions'); sb.appendChild(svgEl(I.bag)); sb.querySelector('svg').style.cssText = 'width:20px;height:20px'; sb.appendChild(el('span', '', t('store'))); actions.appendChild(sb);
      actions.appendChild(btn('btn', '+ ' + t('publish'), () => showPage('publish'), 'actions'));
    } else if (item.kind === 'library') {
      box.appendChild(el('div', 'name', t('library')));
      meta.appendChild(el('span', 'pill free', t('free'))); meta.appendChild(el('span', '', S.games.length + ' ' + t('games'))); box.appendChild(meta);
      actions.appendChild(btn('btn', t('library'), () => showPage('library'), 'actions'));
    } else if (item.kind === 'pc') {
      const pg = item.p;
      box.appendChild(el('div', 'name', pg.name));
      meta.appendChild(el('span', 'pill', pg.kind === 'steam' ? 'Steam' : pg.kind === 'epic' ? 'Epic Games' : pg.kind === 'uwp' ? 'Microsoft Store' : 'PC'));
      if (pg.scan) meta.appendChild(el('span', pg.scan === 'clean' ? 'badge-ok' : 'badge-off', pg.scan === 'clean' ? '🛡 ' + t('scanClean') : pg.scan === 'threat' ? '⚠ ' + t('scanThreat') : '🛡 –'));
      if (!pg.installed) meta.appendChild(el('span', 'badge-off', t('notFound')));
      box.appendChild(meta);
      box.appendChild(el('p', 'desc', t('pcNote')));
      const pb = btn('btn', null, () => launchPc(pg), 'actions'); pb.appendChild(svgEl(I.play)); pb.appendChild(el('span', '', t('play'))); actions.appendChild(pb);
      if (pg.custom) actions.appendChild(btn('btn', t('uninstall'), async () => { await window.fsapi.pcRemove(pg.id); await loadPc(); renderHome(); }, 'actions'));
    } else if (item.kind === 'stream') {
      box.appendChild(el('div', 'name', item.n)); box.appendChild(el('p', 'desc', t('streamInfo')));
      const a1 = btn('btn', '▶ ' + t('play'), () => startStream(item.n), 'actions'); a1.dataset.default = '1'; actions.appendChild(a1);
    } else if (item.kind === 'streamsetup') {
      box.appendChild(el('div', 'name', t('streamSetup'))); box.appendChild(el('p', 'desc', t('streamSetupInfo')));
      const a1 = btn('btn', t('streamSetup'), () => streamSetup(), 'actions'); a1.dataset.default = '1'; actions.appendChild(a1);
    } else if (item.kind === 'pcsearch') {
      box.appendChild(el('div', 'name', t('search')));
      box.appendChild(el('p', 'desc', S.pcQ ? t('search') + ': ' + S.pcQ : t('pcSearchInfo')));
      const a0 = btn('btn', '🔎 ' + t('search'), () => pcSearch(), 'actions'); a0.dataset.default = '1'; actions.appendChild(a0);
      if (S.pcQ) actions.appendChild(btn('btn ghost', '✕', () => { S.pcQ = ''; renderHome(); S.focus = null; ensureFocus(); }, 'actions'));
    } else if (item.kind === 'pcadd') {
      box.appendChild(el('div', 'name', t('addPcGame')));
      box.appendChild(el('p', 'desc', t('pcAddInfo')));
      const a1 = btn('btn', '+ .exe', () => addPcGame(), 'actions'); a1.dataset.default = '1'; actions.appendChild(a1);
      actions.appendChild(btn('btn', '☰ ' + t('pickProgram'), () => pickProgram(), 'actions'));
      actions.appendChild(btn('btn', '📁 ' + t('importFolder'), () => importPcFolder(), 'actions'));
    } else if (item.kind === 'media') {
      const m = item.m;
      box.appendChild(el('div', 'name', mediaName(m)));
      meta.appendChild(el('span', 'pill free', t('free'))); meta.appendChild(el('span', 'pill', 'FreeStation')); if (m.tv) meta.appendChild(el('span', 'pill gpu', 'TV'));
      box.appendChild(meta);
      box.appendChild(el('p', 'desc', m.id === 'browser' ? 'Y ' + t('address') + ' · X ' + t('typeText') + ' · L-Stick 🖱 · A ' + t('select') + ' · R-Stick ↕ · ' + glyph('b') + ' ' + t('back') : glyph('a') + ' ' + t('select') + ' · ' + glyph('b') + ' ' + t('back') + ' · ' + padText(t('hintExitPad'))));
      const pb = btn('btn', null, () => openMedia(m), 'actions'); pb.appendChild(svgEl(I.play)); pb.appendChild(el('span', '', t('play'))); actions.appendChild(pb);
    } else {
      const a = item.a;
      box.appendChild(el('div', 'name', a.name));
      meta.appendChild(el('span', 'pill', t('remotePlay'))); meta.appendChild(el('span', 'pill', a.license));
      meta.appendChild(el('span', a.installed ? 'badge-ok' : 'badge-off', a.installed ? a.path : t('notFound'))); box.appendChild(meta);
      if (a.installed) { const p = btn('btn', null, () => appAction(a), 'actions'); p.appendChild(svgEl(I.play)); p.appendChild(el('span', '', t('play'))); actions.appendChild(p); }
      actions.appendChild(btn('btn', t('locate'), () => locateApp(), 'actions'));
      actions.appendChild(btn('btn', 'github.com/chiaki-ng ↗', () => window.fsapi.openWebsite(a.id), 'actions'));
    }
    box.appendChild(actions);
  }
  function card(title, body) { const c = el('div', 'card'); c.appendChild(el('h3', '', title)); if (typeof body === 'string') c.appendChild(el('p', '', body)); else c.appendChild(body); return c; }
  function controlsCard(g) {
    const wrap = el('div', 'keys');
    const has = (c) => !g || !g.controls || !g.controls.length || g.controls.includes(c);
    if (has('gamepad')) { const k = el('span', 'key'); k.appendChild(svgEl(I.pad)); k.querySelector('svg').style.cssText = 'width:16px;height:16px;vertical-align:-3px'; wrap.appendChild(k); }
    ['✛ / ' + t('stick'), glyph('a') + ' ' + t('select'), glyph('b') + ' ' + t('back')].forEach((x) => wrap.appendChild(el('span', 'key', x)));
    if (has('mouse')) { const k = el('span', 'key'); k.appendChild(svgEl(I.mouse)); k.querySelector('svg').style.cssText = 'width:16px;height:16px;vertical-align:-3px'; wrap.appendChild(k); }
    const box = el('div'); box.style.cssText = 'display:flex;flex-direction:column;gap:10px';
    box.appendChild(wrap); box.appendChild(el('p', '', padText(t('hintExitPad')))); return box;
  }
  function renderCards(item) {
    const c = $('cards'); c.textContent = '';
    if (item.kind === 'game') {
      const g = item.g;
      const own = gameLangOwn(g);
      const langs = (g.locales || []).map((x) => langName(x, S.lang)).join(', ');
      const about = el('div'); about.style.cssText = 'display:flex;flex-direction:column;gap:8px';
      about.appendChild(el('p', '', pick(g.description)));
      const lp = el('p', '', (own ? t('gameLangOwn') : t('gameLangFs')) + (langs ? ' · ' + langs : '')); lp.style.cssText = 'color:var(--muted);font-size:14px'; about.appendChild(lp);
      c.appendChild(card(g.title, about));
      c.appendChild(card(t('achievements'), achCard(g)));
      c.appendChild(card(t('leaderboard'), leaderboardCard(g)));
      c.appendChild(card(t('tutorial'), controlsCard(g)));
    } else if (item.kind === 'app') {
      c.appendChild(card(t('remotePlay'), 'chiaki-ng · PS4 / PS5 Remote Play · ' + item.a.license));
      c.appendChild(card(t('tutorial'), controlsCard(null)));
    }
  }

  /* ---------- Seiten ---------- */
  function showPage(p) {
    if (p === 'store' && S.offline) { notify(I.globe, t('offline'), t('offlineNote')); return; }
    ['home', 'library', 'settings', 'publish', 'store', 'account', 'inbox'].forEach((id) => { $(id).hidden = id !== p; });
    S.page = p; S.focus = null;
    if (p === 'home') { renderHome(); setFocus($('shelf').querySelector('.tile.sel'), true); }
    else if (p === 'library') renderLibrary();
    else if (p === 'settings') renderSettings();
    else if (p === 'publish') renderPublish();
    else if (p === 'store') renderStore();
    else if (p === 'account') renderAccount();
    else if (p === 'inbox') renderInbox();
    if (p !== 'home') { setBg(null); ensureFocus(); }
    hints();
  }
  document.querySelectorAll('[data-back]').forEach((b) => { b._act = back; b.dataset.group = 'head'; });

  /* Filter: Handy, nur PC, Touch, Controller, Tastatur/Maus */
  const FILTERS = ['all', 'games', 'media', 'gamepad', 'touch'];
  function matchFilter(g, f) {
    const pl = g.platforms || ['desktop'], c = g.controls || [];
    if (f === 'mobile') return pl.includes('mobile');
    if (f === 'desktopOnly') return !pl.includes('mobile');
    if (f === 'games') return (g.category || 'game') !== 'media';
    if (f === 'media') return g.category === 'media';
    if (f === 'touch') return c.includes('touch');
    if (f === 'gamepad') return !c.length || c.includes('gamepad');
    return true;
  }
  function filterName(f) { return f === 'games' ? '🎮 ' + t('games') : f === 'media' ? '▶ ' + t('media') : f === 'all' ? t('all') : f === 'mobile' ? '📱 ' + t('mobile') : f === 'desktopOnly' ? '🖥 ' + t('desktopOnly') : f === 'touch' ? '👆 Touch' : f === 'gamepad' ? '🎮 ' + t('controller') : '⌨ ' + t('kbm'); }
  S.search = {};
  function searchHit(g, key) { const q = (S.search[key] || '').trim().toLowerCase(); if (!q) return true; return [g.title, g.name, g.author, (g.tags || []).join(' ')].filter(Boolean).join(' ').toLowerCase().includes(q); }
  function renderFilters(box, key, rerender) {
    box.textContent = '';
    // Suche: tippen (Tastatur) oder mit Controller A drücken -> Bildschirmtastatur
    const sl = el('label', 'search'); sl.appendChild(svgEl('<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'));
    const si = el('input', 'inp f'); si.type = 'search'; si.placeholder = t('search'); si.value = S.search[key] || ''; si.dataset.group = key + 'filter'; si.spellcheck = false;
    si._act = () => { si.focus(); if (wantsOsk()) openOsk(si); };
    si._submit = () => { S.search[key] = si.value; rerender(true); };
    si.addEventListener('input', () => { S.search[key] = si.value; rerender(true); });
    sl.appendChild(si); box.appendChild(sl);
    FILTERS.forEach((f) => {
      const b = btn('chip' + ((S.filter[key] || 'all') === f ? ' on' : ''), filterName(f), () => { S.filter[key] = f; [...box.querySelectorAll('.chip')].forEach((x) => x.classList.toggle('on', x.dataset.f === f)); rerender(true); const again = box.querySelector('[data-f="' + f + '"]'); if (again) setFocus(again, true); }, key + 'filter');
      b.dataset.f = f; box.appendChild(b);
    });
  }
  function renderLibrary(gridOnly) {
    $('libTitle').textContent = t('library');
    if (gridOnly !== true) renderFilters($('libFilters'), 'lib', renderLibrary);
    const grid = $('libGrid'); grid.textContent = '';
    // Medien-Apps (YouTube, Browser) stehen auch in der Bibliothek.
    MEDIA.filter((m) => matchFilter(m, S.filter.lib || 'all') && searchHit({ title: mediaName(m) }, 'lib')).forEach((m) => {
      const c = btn('lib-card', null, () => openMedia(m), 'lib');
      const cover = el('div', 'cover'); cover.style.background = m.bg; const im = el('img', 'lib-logo'); im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(m.svg.replace(/^<svg /, '<svg xmlns="http://www.w3.org/2000/svg" ')); im.alt = ''; cover.appendChild(im); c.appendChild(cover);
      const bar = el('div', 'bar', mediaName(m)); bar.appendChild(el('small', '', t('free') + ' · ' + t('media'))); c.appendChild(bar);
      c._onFocus = () => setBg(null); grid.appendChild(c);
    });
    const list = S.games.filter((g) => matchFilter(g, S.filter.lib || 'all') && searchHit(g, 'lib'));
    if (!list.length && !grid.children.length) grid.appendChild(el('div', 'store-empty', '–'));
    list.forEach((g, i) => {
      const c = btn('lib-card', null, () => showGameInfo(g), 'lib');
      if (i === 0) c.dataset.default = '1';
      const cover = el('div', 'cover');
      if (g.icon) { const im = el('img'); im.src = g.icon; im.alt = ''; cover.appendChild(im); }
      cover.appendChild(el('span', 'ok', '✓'));
      cover.appendChild(ctlBadges(g));
      c.appendChild(cover);
      const got = ((S.settings.achievements || {})[g.id] || []).length;
      const bar = el('div', 'bar', g.title); bar.appendChild(el('small', '', [t('free'), dimLabel(g), g.graphics && g.graphics.api === 'webgpu' ? 'WebGPU' : '', g.achievements.length ? '🏆 ' + got + '/' + g.achievements.length : ''].filter(Boolean).join(' · ')));
      c.appendChild(bar);
      c._onFocus = () => setBg(g.banner);
      grid.appendChild(c);
    });
  }

  // Beim Hochladen wählen: Spiel oder Medien (bestimmt Reiter und Filter).
  function chooseCategory(done) {
    const d = $('dialog'); d.textContent = ''; d.hidden = false;
    const box = el('div', 'dlg'); box.appendChild(el('h2', '', t('chooseCategory')));
    const row = el('div', 'tut-modes'); row.style.gridTemplateColumns = '1fr 1fr';
    [['game', '🎮', t('games')], ['media', '▶', t('media')]].forEach(([id, ic, name]) => {
      const b = btn('tut-mode', null, () => { closeDialog(); done(id); }, 'dlg'); b.appendChild(el('div', 'tut-auto', ic)); b.appendChild(el('b', '', name));
      if (id === 'game') b.dataset.default = '1'; row.appendChild(b);
    });
    box.appendChild(row); d.appendChild(box); S.focus = null; ensureFocus();
  }
  function renderPublish() {
    $('pubTitle').textContent = t('publish');
    const b = $('pubBody'); b.textContent = '';
    b.appendChild(el('p', '', t('addGameInfo') + (S.platform === 'android' ? '  (.fsgame / .zip)' : '')));
    const rules = el('div', 'rules');
    ['price = 0', 'free license', 'offline', 'no ads', 'no purchases', 'WebGPU / 2D · 2.5D · 3D', 'locales/*.json (optional)'].forEach((x) => rules.appendChild(el('span', 'key', '✓ ' + x)));
    b.appendChild(rules);
    const out = el('div');
    const add = btn('btn', '+ ' + t('addGame'), () => chooseCategory((cat) => {
      window.fsapi.addGame(cat).then((res) => {
        out.textContent = '';
        if (!res || res.canceled) return;
        const box = el('div', 'result ' + (res.ok ? 'ok' : 'bad'));
        box.appendChild(el('b', '', res.ok ? t('added') : t('rejected')));
        const list = (res.ok ? res.warnings : res.errors) || [];
        if (list.length) { const ul = el('ul'); list.forEach((x) => ul.appendChild(el('li', '', x))); box.appendChild(ul); }
        out.appendChild(box);
        if (res.ok) { S.games = res.games; sfx.open(); notify(res.game.icon || I.plus, t('added'), res.game.title + ' · ' + (res.game.category === 'media' ? t('media') : t('games'))); }
      });
    }), 'pub');
    add.dataset.default = '1'; add.style.alignSelf = 'flex-start';
    b.appendChild(add); b.appendChild(out);
  }

  /* ---------- Einstellungen ---------- */
  const CATS = ['language', 'controller', 'display', 'mods', 'tv', 'sound', 'network', 'remote', 'tutorial', 'requests', 'system', 'about'];
  function catName(c) { return { controller: t('controller'), language: t('language'), display: t('display'), mods: t('mods'), tv: t('tvMode'), sound: t('sound'), network: t('network'), remote: t('remotePlay'), tutorial: t('tutorial'), requests: t('requests'), about: t('about') }[c] || 'FreeStation'; }
  function renderSettings() {
    $('setTitle').textContent = t('settings');
    const nav = $('setNav'); nav.textContent = '';
    CATS.forEach((c) => {
      const b = btn('set-item' + (S.setCat === c ? ' active' : ''), null, () => { const first = $('setBody').querySelector('.f'); if (first) setFocus(first); }, 'setnav');
      b.appendChild(el('i')); b.appendChild(el('span', '', catName(c)));
      if (S.setCat === c) b.dataset.default = '1';
      b._onFocus = () => { if (S.setCat !== c) { S.setCat = c; [...nav.children].forEach((x, k) => { x.classList.toggle('active', CATS[k] === c); if (CATS[k] === c) x.dataset.default = '1'; else delete x.dataset.default; }); renderSetBody(); } };
      nav.appendChild(b);
    });
    renderSetBody();
  }
  function optRow(label, val, act, cls) {
    const b = btn('row-opt' + (cls ? ' ' + cls : ''), null, act, 'setbody');
    b.appendChild(el('span', '', label));
    if (val instanceof Node) b.appendChild(val); else if (val != null) b.appendChild(el('span', 'val', val));
    return b;
  }
  function toggleRow(label, on, act) { const r = optRow(label, el('i', 'sw'), act, on ? 'on' : ''); return r; }
  function renderSetBody() {
    const body = $('setBody');
    // Fokus an derselben Stelle behalten, wenn ein Schalter die Liste neu zeichnet.
    const before = [...body.querySelectorAll('.f')]; const keepIdx = before.indexOf(S.focus);
    if (keepIdx >= 0) Promise.resolve().then(() => { const now = [...body.querySelectorAll('.f')]; if (now[keepIdx] && (!S.focus || !document.body.contains(S.focus))) setFocus(now[keepIdx], true); });
    body.textContent = '';
    const c = S.setCat;
    body.appendChild(el('h2', '', catName(c)));
    if (c === 'language') {
      const grid = el('div', 'lang-grid');
      const sys = optRow(t('systemDefault'), langName(S.systemLang, S.systemLang), () => setLang('system'), S.settings.lang === 'system' ? 'chosen' : '');
      sys.insertBefore(el('i', 'radio'), sys.firstChild); grid.appendChild(sys);
      Object.keys(S.locales).forEach((code) => {
        const r = optRow(langName(code), code, () => setLang(code), S.settings.lang === code ? 'chosen' : '');
        r.lang = code; r.insertBefore(el('i', 'radio'), r.firstChild); grid.appendChild(r);
      });
      body.appendChild(grid);
    } else if (c === 'controller') {
      renderControllerSettings(body);
    } else if (c === 'display') {
      body.appendChild(toggleRow(t('fullscreen') + '  (F11)', S.fullscreen, async () => {
        S.fullscreen = await window.fsapi.setFullscreen(!S.fullscreen); await saveSettings({ fullscreen: S.fullscreen }); renderSetBody(); refocus();
      }));
      const sample = (fmt) => { const keep = S.settings.clock; S.settings.clock = fmt; const x = clockText(new Date(2026, 0, 1, 14, 30)); S.settings.clock = keep; return x; };
      body.appendChild(el('p', 'note', '🕒 ' + clockText(new Date(), true)));
      [['system', t('systemDefault')], ['24', '24 h'], ['12', '12 h']].forEach(([id, label]) => {
        const r = optRow(label, sample(id), async () => { await saveSettings({ clock: id }); tickClock(); renderSetBody(); refocus(); }, (S.settings.clock || 'system') === id ? 'chosen' : '');
        r.insertBefore(el('i', 'radio'), r.firstChild); body.appendChild(r);
      });
      body.appendChild(el('p', 'note', '🌙 ' + t('webDarkMode')));
      [['dark', t('darkMode')], ['light', t('lightMode')], ['system', t('systemDefault')]].forEach(([id, label]) => {
        const r = optRow(label, null, async () => { await saveSettings({ webDark: id }); renderSetBody(); refocus(); }, (S.settings.webDark || 'dark') === id ? 'chosen' : '');
        r.insertBefore(el('i', 'radio'), r.firstChild); body.appendChild(r);
      });
      body.appendChild(el('p', 'note', t('renderer')));
      [['auto', t('auto') + ' · WebGPU (Vulkan / D3D12)'], ['vulkan', 'Vulkan']].forEach(([id, label]) => {
        const r = optRow(label, null, async () => { await saveSettings({ renderer: id }); renderSetBody(); refocus(); }, S.settings.renderer === id ? 'chosen' : '');
        r.insertBefore(el('i', 'radio'), r.firstChild); body.appendChild(r);
      });
      body.appendChild(toggleRow(t('highPerf'), S.settings.highPerf, async () => { await saveSettings({ highPerf: !S.settings.highPerf }); renderSetBody(); refocus(); }));
      const g = S.gpu;
      if (g && (g.running !== S.settings.renderer || g.highPerf !== S.settings.highPerf)) body.appendChild(optRow(t('restart'), '↻', () => window.fsapi.restart()));
      const kv = el('dl', 'kv');
      const add = (k, v, ok) => { kv.appendChild(el('dt', '', k)); kv.appendChild(el('dd', ok === undefined ? '' : ok ? 'badge-ok' : 'badge-off', v)); };
      add('WebGPU', S.webgpu || '–', !!S.webgpu);
      if (g) {
        add('Vulkan', g.status.vulkan || '–', /enabled/.test(g.status.vulkan || ''));
        add('WebGPU (Chromium)', g.status.webgpu || '–', /enabled/.test(g.status.webgpu || ''));
        add('GPU', g.status.gpu_compositing || '–', /enabled/.test(g.status.gpu_compositing || ''));
        if (g.device && g.device.vendorId) add('PCI', '0x' + g.device.vendorId.toString(16) + ' : 0x' + g.device.deviceId.toString(16));
      }
      body.appendChild(kv);
    } else if (c === 'sound') {
      body.appendChild(toggleRow(t('sound'), S.settings.sound, async () => { await saveSettings({ sound: !S.settings.sound }); if (S.settings.sound) sfx.ok(); renderSetBody(); refocus(); }));
      const vol = Math.round((S.settings.volume != null ? S.settings.volume : 0.8) * 100);
      const vr = el('div', 'row-split'); vr.appendChild(el('span', '', t('volume') + ': ' + vol + ' %'));
      vr.appendChild(btn('btn small', '−', async () => { await saveSettings({ volume: Math.max(0, vol - 10) / 100 }); sfx.ok(); renderSetBody(); keepSet('vol-'); }, 'setbody')).dataset.k = 'vol-';
      vr.appendChild(btn('btn small', '+', async () => { await saveSettings({ volume: Math.min(100, vol + 10) / 100 }); sfx.ok(); renderSetBody(); keepSet('vol+'); }, 'setbody')).dataset.k = 'vol+';
      body.appendChild(vr);
      body.appendChild(el('p', 'note', t('audioOut')));
      const outs = el('div'); outs.style.cssText = 'display:flex;flex-direction:column;gap:8px'; body.appendChild(outs);
      listOutputs().then((devs) => {
        [{ label: 'auto', name: '✨ ' + t('audioAuto') + (S.autoSink ? ' · 🎮 ' + S.autoSink : '') }, { label: '', name: t('systemDefault') }].concat(devs.map((d) => ({ label: d.label, name: d.label + (/wireless controller|dualsense|dualshock/i.test(d.label) ? '  🎮' : '') }))).forEach((d) => {
          const r = optRow(d.name, null, async () => { await saveSettings({ audioOut: d.label }); applySink(); sfx.ok(); renderSetBody(); refocus(); }, (S.settings.audioOut == null ? 'auto' : S.settings.audioOut) === d.label ? 'chosen' : '');
          r.insertBefore(el('i', 'radio'), r.firstChild); outs.appendChild(r);
        });
      });
      body.appendChild(el('p', 'note', '🎮 ' + t('padAudioNote')));
      body.appendChild(optRow('Windows · ' + t('sound'), '↗', () => window.fsapi.openSettings('sound')));
    } else if (c === 'tv') {
      renderTvSettings(body);
    } else if (c === 'network') {
      renderNetSettings(body);
    } else if (c === 'mods') {
      body.appendChild(el('p', 'note', t('modsInfo')));
      window.fsapi.mods().then((m) => {
        const row = (id, label, sub) => { const r = optRow(label, sub || null, async () => { applyMod(await window.fsapi.modSet(id)); renderSetBody(); refocus(); }, (m.active || null) === id ? 'chosen' : ''); r.insertBefore(el('i', 'radio'), r.firstChild); body.appendChild(r); };
        row(null, t('modDefault'));
        m.list.forEach((x) => row(x.id, x.name, [x.author, x.accent || '', x.background ? '🖼' : ''].filter(Boolean).join(' · ')));
        body.appendChild(optRow(t('modAddBg'), '🖼', async () => { const r = await window.fsapi.modAddBg(); if (r && r.ok) { applyMod(r); notify(I.plus, t('mods'), r.activeMod.name); renderSetBody(); refocus(); } else if (r && !r.canceled) notify(I.upload, t('mods'), t('modBad')); }));
        if (m.active) body.appendChild(optRow(t('modRemove'), '🗑', async () => { applyMod(await window.fsapi.modRemove(m.active)); renderSetBody(); refocus(); }));
        body.appendChild(optRow(t('modFolder'), '📁', () => window.fsapi.modsFolder()));
        body.appendChild(el('p', 'note', t('modSafe')));
        ensureFocus();
      });
    } else if (c === 'requests') {
      renderRequests(body);
    } else if (c === 'about') {
      renderAbout(body);
    } else if (c === 'remote') {
      const a = S.apps[0];
      body.appendChild(el('p', 'note', 'chiaki-ng · PS4 / PS5 Remote Play · ' + a.license));
      body.appendChild(optRow('chiaki-ng', a.installed ? a.path : t('notFound'), () => appAction(a)));
      body.appendChild(optRow(t('locate'), '…', () => locateApp()));
      body.appendChild(optRow('github.com/chiaki-ng/chiaki-ng', '↗', () => window.fsapi.openWebsite(a.id)));
    } else if (c === 'tutorial') {
      body.appendChild(optRow('📺 ' + gtext('setup').title, '▶', () => openSetup()));
      body.appendChild(optRow(t('tutorial'), '▶', () => openTutorial()));
      body.appendChild(optRow('🎮 ' + t('controller') + ' · ' + t('tutorial') + (firstPad() ? ' (' + padName(firstPad()) + ')' : ''), '▶', () => openTutorial('pad')));
      body.appendChild(el('p', 'note', t('guides')));
      GUIDE_IDS.forEach((g) => body.appendChild(optRow(guideTitle(g), '›', () => openGuide(g))));
    } else {
      const kv = el('dl', 'kv');
      [['Version', S.version], ['System', S.platform], [t('language'), langName(S.lang, S.lang)], [t('games'), String(S.games.length)]].forEach(([k, v]) => { kv.appendChild(el('dt', '', k)); kv.appendChild(el('dd', '', v)); });
      body.appendChild(kv);
      const up = optRow(t('checkUpdates'), S.update.ready ? t('updateReady') + ' · ' + S.update.ready : S.update.status || '', async () => {
        if (S.update.ready) { window.fsapi.updateRestart(); return; }
        S.update.status = '…'; renderSetBody(); refocus();
        const r = await window.fsapi.updateCheck();
        S.update.status = !r.ok ? t('offline') : r.available ? t('updateAvailable') + ' · ' + r.version : t('upToDate') + ' · ' + r.current;
        if (r.ok && r.available) { window.fsapi.updateDownload(); }
        if (S.page === 'settings') { renderSetBody(); refocus(); }
      });
      body.appendChild(up);
      if (S.update.ready) body.appendChild(optRow(t('restartNow'), '↻', () => window.fsapi.updateRestart()));
      body.appendChild(toggleRow(t('autoUpdate'), S.settings.autoUpdate !== false, async () => { await saveSettings({ autoUpdate: S.settings.autoUpdate === false }); renderSetBody(); refocus(); }));
      body.appendChild(toggleRow('🛡 ' + t('defenderScan'), S.settings.defenderScan !== false, async () => { await saveSettings({ defenderScan: S.settings.defenderScan === false }); renderSetBody(); refocus(); }));
      body.appendChild(el('p', 'note', t('scanWrong')));
      // Lokale Sicherung: alles bleibt auf dem PC (täglich automatisch), Export/Import für Cloud-Ordner oder USB-Stick
      body.appendChild(el('h3', '', t('backup')));
      body.appendChild(el('p', 'note', t('backupInfo')));
      body.appendChild(optRow(t('backupExport'), '⭳', async () => { const r = await window.fsapi.backupExport(); if (r && r.ok) notify(I.upload, t('backup'), t('backupDone')); else if (r && !r.canceled) notify(I.upload, t('backup'), t('requestFailed')); }));
      body.appendChild(optRow(t('backupImport'), '⭱', async () => { const r = await window.fsapi.backupImport(); if (r && r.ok) { S.settings = r.settings; notify(I.upload, t('backup'), t('backupRestored').replace('{n}', r.games)); } else if (r && !r.canceled) notify(I.upload, t('backup'), t('backupInvalid')); }));
      body.appendChild(optRow(t('backupFolder'), '📁', () => window.fsapi.backupFolder()));
      if (S.platform === 'win32') body.appendChild(toggleRow(t('autostart'), !!S.settings.autostart, async () => { await saveSettings({ autostart: !S.settings.autostart }); renderSetBody(); refocus(); }));
      body.appendChild(el('p', 'note', t('inputMode')));
      [['auto', t('auto')], ['gamepad', t('controller')], ['touch', t('phoneRemote')]].forEach(([id, label]) => {
        const r = optRow(label, null, async () => { await saveSettings({ inputMode: id }); renderSetBody(); refocus(); }, (S.settings.inputMode || 'auto') === id ? 'chosen' : '');
        r.insertBefore(el('i', 'radio'), r.firstChild); body.appendChild(r);
      });
      body.appendChild(el('p', 'note', t('keyboardLayout')));
      [['auto', t('auto') + ' · ' + oskLayout().toUpperCase()], ['qwertz', 'QWERTZ'], ['qwerty', 'QWERTY'], ['azerty', 'AZERTY']].forEach(([id, label]) => {
        const r = optRow(label, null, async () => { await saveSettings({ oskLayout: id }); renderSetBody(); refocus(); }, (S.settings.oskLayout || 'auto') === id ? 'chosen' : '');
        r.insertBefore(el('i', 'radio'), r.firstChild); body.appendChild(r);
      });
      body.appendChild(optRow(t('store'), '›', () => showPage('store')));
      body.appendChild(optRow(t('publish'), '+', () => showPage('publish')));
      body.appendChild(optRow(t('quit'), '⏻', () => window.fsapi.quit()));
    }
  }
  function refocus() { const f = S.focus; if (!f || !document.body.contains(f)) { const nav = $('setNav').querySelector('.set-item.active'); S.focus = null; ensureFocus(); if (nav && !S.focus) setFocus(nav, true); } }
  async function saveSettings(patch) { const r = await window.fsapi.setSettings(patch); S.settings = r.settings; return r; }
  async function setLang(code) {
    const r = await saveSettings({ lang: code });
    S.lang = r.lang; applyLang(); renderAll(); sfx.open();
  }
  function applyLang() { document.documentElement.lang = S.lang; document.documentElement.dir = RTL[S.lang.split('-')[0]] ? 'rtl' : 'ltr'; }
  function renderAll() {
    const page = S.page;
    S.focus = null; S.groupMem = {};
    showPage(page);
    if (page === 'settings') { const n = $('setNav').querySelector('.set-item.active'); if (n) setFocus(n, true); }
  }

  /* ---------- Apps ---------- */
  async function appAction(a) {
    if (!a.installed) { locateApp(); return; }
    const r = await window.fsapi.launchApp(a.id);
    if (!r.ok) toast(r.error === 'notFound' ? t('notFound') : String(r.error));
  }
  async function locateApp() {
    S.apps = await window.fsapi.locateApp();
    if (S.page === 'home') renderHome(); else renderSetBody();
    S.focus = null; ensureFocus();
  }

  /* ---------- Spiel starten, im Fenster spielen, verlassen ---------- */
  let barTimer = null;
  function launch(g) {
    const strings = {}; S.gameKeys.forEach((k) => { strings[k] = t(k); });
    const own = gameLangOwn(g), fallback = (g.locales || []).includes('en') ? 'en' : '';
    const entry = g.entry.split('/').map(encodeURIComponent).join('/');
    const url = (g.base || 'fsgame://' + g.id + '/') + entry + '?lang=' + encodeURIComponent(S.lang) + '&gl=' + own + '&gf=' + fallback +
      '&pad=' + gameKind(padKind(firstPad())) + '&vib=' + (S.settings.vibration && gameOpt(g.id, 'vibration') !== false ? (STRENGTH[S.settings.vibStrength] || 0.75) : 0) +
      '&vol=' + (S.settings.sound === false ? 0 : (S.settings.volume != null ? S.settings.volume : 0.8)) + '&sink=' + encodeURIComponent(sinkLabel()) + '&t=' + encodeURIComponent(JSON.stringify(strings)) + '&s=' + encodeURIComponent(JSON.stringify((S.settings.saves || {})[g.id] || {}));
    closeQuick(true);
    S.inGame = g; S.gameStart = Date.now(); $('game').classList.remove('dim');
    $('frame').src = url; window.fsapi.gameOpen(true, g.id); sfx.open(); rumble(0.2, 0.4, 120);
    if (g.icon) { $('launchImg').src = g.icon; $('launch').hidden = false; }
    setTimeout(() => { if (S.inGame === g) { $('game').hidden = false; $('launch').hidden = true; $('frame').focus(); } }, g.icon ? 850 : 0);
    $('gameHint').textContent = t('tutHome') + '  ·  ' + padText(t('hintExitPad'));
    $('gameBar').classList.add('show'); clearTimeout(barTimer); barTimer = setTimeout(() => $('gameBar').classList.remove('show'), 4200);
  }

  /* ---------- Online-Spiele (nur Spiele mit "online" im Manifest) ----------
   * FreeStation vermittelt über den Server nur kurz (Raum, Angebot, Antwort) und verbindet die Spieler dann direkt (WebRTC).
   * Das Spiel hat keinen Netzwerkzugriff: Züge werden von FreeStation signiert, die Signatur des Gegners geprüft, alle signierten Züge gemerkt.
   * Meldet das Spiel einen unmöglichen Zug, gehen die signierten Züge als Beweis an den Server (er prüft und sperrt den Schummler automatisch). */
  const NET = { s: null };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const b2h = (u8) => [...new Uint8Array(u8)].map((x) => x.toString(16).padStart(2, '0')).join('');
  const h2b = (h) => Uint8Array.from(h.match(/../g).map((x) => parseInt(x, 16)));
  function netEmit(ev) { try { $('frame').contentWindow.postMessage(Object.assign({ type: 'fs-net-ev' }, ev), '*'); } catch (e) { /* Spiel zu */ } }
  function netLeave() {
    const s = NET.s; if (!s) return; NET.s = null; s.dead = true;
    try { s.dc && s.dc.close(); } catch (e) { /* schon zu */ } try { s.pc && s.pc.close(); } catch (e) { /* schon zu */ }
    if (s.room && !s.closedRoom) window.fsapi.mm('close', { room: s.room }).catch(() => {});
  }
  function netErr(s, reason) { if (s.dead) return; netEmit({ ev: 'state', state: 'error', reason }); netLeave(); }
  function waitIce(pc, ms) { return new Promise((res) => { if (pc.iceGatheringState === 'complete') return res(); const t = setTimeout(res, ms || 4500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } }); }); }
  const netVerify = (pubHex, msg, sigHex) => window.fsapi.netVerify(pubHex, msg, sigHex).catch(() => false); // Ed25519 prüft der Hauptprozess (WebCrypto kann es in dieser Electron-Version noch nicht)
  async function netRecv(s, raw) {
    if (s.dead || typeof raw !== 'string' || raw.length > 400) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (m.t === 'hello') {
      if (s.peerPub || !/^[0-9a-f]{64}$/.test(m.pub || '')) return;
      const id = b2h(await crypto.subtle.digest('SHA-256', h2b(m.pub))).slice(0, 32);
      if (id !== m.id) return netErr(s, 'bad_peer');
      s.peerPub = m.pub; s.peerId = id; clearTimeout(s.timer); s.closedRoom = true; if (s.role === 'host') window.fsapi.mm('close', { room: s.room }).catch(() => {});
      netEmit({ ev: 'state', state: 'connected', role: s.role });
    } else if (m.t === 'move' && s.peerPub) {
      const n = m.n | 0, c = m.c | 0, sig = String(m.s || '');
      if (!(n >= 1 && n <= 42 && c >= 0 && c <= 9 && /^[0-9a-f]{128}$/.test(sig))) return;
      if (!(await netVerify(s.peerPub, 'fs4|' + s.room + '|' + n + '|' + c, sig))) return netErr(s, 'bad_signature');
      s.log.push({ k: s.peerPub, n, c, s: sig }); netEmit({ ev: 'move', n, c });
    } else if (m.t === 'say' && s.peerPub) { netEmit({ ev: 'say', data: m.d }); }
  }
  const RTC_CFG = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
  async function netFind(gid) {
    netLeave();
    const id = await window.fsapi.netIdentity();
    const s = NET.s = { gid, id, log: [], room: null, role: null, pc: null, dc: null, peerPub: null, dead: false, open: false, closedRoom: false, timer: null };
    netEmit({ ev: 'state', state: 'searching' });
    const arm = () => { s.timer = setTimeout(() => netErr(s, 'nat'), 25000); };   // nach dem Austausch muss die Verbindung in 25 Sekunden stehen
    const bind = (dc) => { s.dc = dc; dc.onopen = () => { s.open = true; dc.send(JSON.stringify({ t: 'hello', pub: id.pub, id: id.id })); }; dc.onclose = () => { if (!s.dead && s.peerPub) { netEmit({ ev: 'state', state: 'closed' }); netLeave(); } }; dc.onmessage = (e) => netRecv(s, e.data); };
    const mkPc = () => {
      const pc = s.pc = new RTCPeerConnection(RTC_CFG);
      pc.addEventListener('connectionstatechange', () => { if (s.dead || s.pc !== pc) return; if (pc.connectionState === 'failed') netErr(s, 'nat'); else if (pc.connectionState === 'disconnected' && s.peerPub) { netEmit({ ev: 'state', state: 'closed' }); netLeave(); } });
      return pc;
    };
    // Angebot zuerst vorbereiten (lokal, ohne Server). Suche und Angebot gehen dann in EINEM Aufruf an den Server: ein Aufruf weniger je Partie, und der Raum ist sofort findbar.
    let pc = mkPc(); bind(pc.createDataChannel('fs'));
    await pc.setLocalDescription(await pc.createOffer()); await waitIce(pc, 2500); if (s.dead) return;
    const offer = () => JSON.stringify(pc.localDescription);
    // Warteschlange: Ist der Server voll (busy) oder nicht erreichbar, wartet die App automatisch (8 bis 60 Sekunden Pause, mit Zufallsanteil), bis zu 5 Minuten.
    let f = null; const q0 = Date.now();
    for (let tries = 0; ; tries++) {
      f = await window.fsapi.mm('find', { offer: offer() }); if (s.dead) return;
      if (f && f.ok) break;
      if (f && f.error === 'too_many_attempts') return netErr(s, 'Too many tries, wait a few minutes.');
      if (Date.now() - q0 > 300000) return netErr(s, 'busy');
      const wait = Math.round(Math.min(60, Math.max(f && f.retry || 0, 8 + tries * 6)) * (1 + Math.random() * 0.4));
      netEmit({ ev: 'state', state: 'queued', wait, waited: Math.round((Date.now() - q0) / 1000), busy: !!(f && f.error === 'busy') });
      await sleep(wait * 1000); if (s.dead) return;
    }
    const asGuest = async (g) => {
      try { pc.close(); } catch (e) { /* schon zu */ }
      pc = mkPc(); s.room = g.room; s.role = 'guest'; netEmit({ ev: 'state', state: 'connecting' });
      pc.addEventListener('datachannel', (e) => bind(e.channel));
      await pc.setRemoteDescription(JSON.parse(g.offer)); await pc.setLocalDescription(await pc.createAnswer()); await waitIce(pc); if (s.dead) return;
      await window.fsapi.mm('answer', { room: s.room, answer: JSON.stringify(pc.localDescription) }); arm();
    };
    if (f.role === 'guest') return asGuest(f);
    s.room = f.room; s.role = 'host';
    // Auf einen Gegner warten: Abfragen mit wachsender Pause (3 bis 8 Sekunden), höchstens 90 Sekunden.
    // Einmal nach 6 bis 10 Sekunden nachsehen, ob inzwischen ein anderer Raum da ist (falls zwei im selben Moment gesucht haben).
    const t0 = Date.now(); let wait = 3000, refind = Date.now() + 6000 + Math.random() * 4000;
    while (!s.dead && Date.now() - t0 < 90000) {
      await sleep(wait); wait = Math.min(8000, wait + 1000); if (s.dead) return;
      const r = await window.fsapi.mm('poll', { room: s.room }); if (s.dead) return;
      if (!r || !r.ok) return netErr(s, 'net');
      if (r.answer) { netEmit({ ev: 'state', state: 'connecting' }); await pc.setRemoteDescription(JSON.parse(r.answer)); arm(); return; }
      if (refind && Date.now() >= refind) {
        refind = 0;
        const g = await window.fsapi.mm('find', { offer: offer() }); if (s.dead) return;
        if (g && g.ok && g.role === 'guest') return asGuest(g);
        if (g && g.ok && g.role === 'host') s.room = g.room;
      }
    }
    netErr(s, 'timeout');
  }
  async function netMove(n, c) {
    const s = NET.s; if (!s || !s.dc || s.dc.readyState !== 'open' || !s.peerPub || !(n >= 1 && n <= 42 && c >= 0 && c <= 9)) return;
    const sig = await window.fsapi.netSign('fs4|' + s.room + '|' + n + '|' + c); if (!sig || s.dead) return;
    s.log.push({ k: s.id.pub, n, c, s: sig }); s.dc.send(JSON.stringify({ t: 'move', n, c, s: sig }));
  }
  function netSay(d) { const s = NET.s; if (!s || !s.dc || s.dc.readyState !== 'open' || !s.peerPub) return; const raw = JSON.stringify({ t: 'say', d }); if (raw.length <= 400) s.dc.send(raw); }
  async function netReport() {
    const s = NET.s; if (!s || !s.room) return; const log = s.log.slice().sort((a, b) => a.n - b.n);
    const r = await window.fsapi.mm('report', { room: s.room, log }); netEmit({ ev: 'report', verdict: r && r.verdict ? r.verdict : (r && r.error) || 'error' });
  }
  function handleNet(d) {
    if (!S.inGame || !S.inGame.online) return;
    if (d.op === 'hello') netEmit({ ev: 'hello' });
    else if (d.op === 'find') netFind(S.inGame.id);
    else if (d.op === 'move') netMove(d.n, d.c);
    else if (d.op === 'say') netSay(d.data);
    else if (d.op === 'report') netReport();
    else if (d.op === 'leave') netLeave();
  }

  function quitGame() {
    if (!S.inGame) return;
    netLeave(); const g = S.inGame; S.inGame = null; $('frame').src = 'about:blank'; $('game').hidden = true; $('launch').hidden = true; window.fsapi.gameOpen(false);
    if (g.source === 'review') { window.fsapi.reviewEnd().then((d) => { S.games = d.games; S.setCat = 'requests'; showPage('settings'); }); return; }
    window.fsapi.played(g.id, Date.now() - (S.gameStart || Date.now())).then((st) => { if (st) S.settings.stats = st; if (S.page === 'home' && !S.inGame) { S.sel.games = 1; renderHome(); S.focus = null; ensureFocus(); } });
    closeQuick(true); window.focus(); sfx.back(); S.focus = null; ensureFocus();
  }
  function postGame(type) { try { $('frame').contentWindow.postMessage({ type }, '*'); } catch (e) {} }
  window.addEventListener('message', (ev) => {
    if (!S.inGame || ev.source !== $('frame').contentWindow || !ev.data) return;
    if (ev.data.type === 'fs-rumble') { if (!ev.data.handled && gameOpt(S.inGame.id, 'vibration') !== false) rumble(+ev.data.strong, +ev.data.weak, +ev.data.ms); return; }
    if (ev.data.type === 'fs-award') { award(S.inGame, String(ev.data.id)); return; }
    if (ev.data.type === 'fs-net') { handleNet(ev.data); return; }
    if (ev.data.type !== 'fs-save') return;
    const d = ev.data.data; if (!d || typeof d !== 'object') return;
    const saves = S.settings.saves || (S.settings.saves = {});
    saves[S.inGame.id] = Object.assign({}, saves[S.inGame.id], d);
    window.fsapi.saveGame(S.inGame.id, d);
  });
  $('frame').addEventListener('load', () => { if (S.inGame && $('quick').hidden) $('frame').focus(); });

  /* ---------- Schnellmenü ---------- */
  function qIcon(svg, label, act, cls) { const b = btn('q-icon' + (cls ? ' ' + cls : ''), null, act, 'qtop'); b.appendChild(svgEl(svg)); b.setAttribute('aria-label', label); b.title = label; return b; }
  function qBtn(svg, label, act, group) { const b = btn('q-btn', null, act, group || 'qmid'); b.appendChild(svgEl(svg)); b.appendChild(el('span', '', label)); return b; }
  function openQuick() {
    const q = $('quick'); q.textContent = ''; q.hidden = false; q.tabIndex = -1;
    const top = el('div', 'q-icons');
    top.appendChild(qIcon(I.home, t('home'), () => { quitGame(); closeQuick(); showPage('home'); }, S.page === 'home' && !S.inGame ? 'cur' : ''));
    top.appendChild(qIcon(I.grid, t('library'), () => { quitGame(); closeQuick(); showPage('library'); }, S.page === 'library' ? 'cur' : ''));
    top.appendChild(qIcon(I.gear, t('settings'), () => { quitGame(); closeQuick(); showPage('settings'); }, S.page === 'settings' ? 'cur' : ''));
    top.appendChild(qIcon(I.upload, t('publish'), () => { quitGame(); closeQuick(); showPage('publish'); }));
    top.appendChild(qIcon(I.power, t('quit'), () => window.fsapi.quit()));
    q.appendChild(top);
    const qc = el('div', 'q-clock'); qc.id = 'qClock'; qc.appendChild(el('b', '', clockText(new Date()))); qc.appendChild(el('span', '', dateText(new Date()))); q.appendChild(qc);
    if (S.inApp) {
      q.appendChild(el('div', 'q-title', mediaName(S.inApp)));
      const col = el('div', 'q-row');
      const r = qBtn(I.resume, t('resume'), () => closeQuick()); r.dataset.default = '1';
      col.appendChild(r); col.appendChild(qBtn(I.stop, t('quit'), () => { closeMedia(); closeQuick(true); }));
      q.appendChild(col);
    } else if (S.inGame) {
      const g = S.inGame;
      const qt = el('div', 'q-title', g.title);
      if (g.achievements.length) qt.appendChild(el('small', '', '🏆 ' + ((S.settings.achievements || {})[g.id] || []).length + ' / ' + g.achievements.length));
      q.appendChild(qt);
      const now = el('div', 'q-now');
      if (g.icon) { const im = el('img'); im.src = g.icon; im.alt = ''; now.appendChild(im); }
      const col = el('div'); col.style.cssText = 'display:flex;flex-direction:column;gap:10px;flex:1';
      const r = qBtn(I.resume, t('resume'), () => closeQuick()); r.dataset.default = '1';
      col.appendChild(r); col.appendChild(qBtn(I.stop, t('quitGame'), () => { quitGame(); showPage('home'); }));
      now.appendChild(col); q.appendChild(now);
    } else {
      const row = el('div', 'q-row');
      const h = qBtn(I.home, t('home'), () => { closeQuick(); showPage('home'); }); h.dataset.default = '1';
      row.appendChild(h); row.appendChild(qBtn(I.grid, t('library'), () => { closeQuick(); showPage('library'); }));
      q.appendChild(row);
    }
    if (S.account && S.presence) {
      const ot = el('div', 'q-title', t('online')); ot.appendChild(el('small', '', S.presence.online + ' ' + t('playersOnline'))); q.appendChild(ot);
      const ol = el('div', 'q-online');
      const fillPeople = (list) => { ol.textContent = ''; (list || []).slice(0, 8).forEach((pp) => { const g = S.games.find((x) => x.id === pp.game); ol.appendChild(el('span', 'q-person', pp.name + (g ? ' · ' + g.title : ''))); }); };
      fillPeople(S.presence.people);
      q.appendChild(ol);
      window.fsapi.people().then((r) => { if (r && r.ok) { S.presence.online = r.online; S.presence.people = r.people; ot.firstChild.nextSibling && (ot.lastChild.textContent = r.online + ' ' + t('playersOnline')); fillPeople(r.people); } }).catch(() => {});
    }
    const tt = el('div', 'q-title', t('games')); tt.appendChild(el('small', '', String(S.games.length))); q.appendChild(tt);
    const games = el('div', 'q-games');
    S.games.forEach((g) => {
      const b = btn('q-game', null, () => showGameInfo(g), 'qgames');
      if (g.icon) { const im = el('img'); im.src = g.icon; im.alt = g.title; b.appendChild(im); }
      b.title = g.title; games.appendChild(b);
    });
    q.appendChild(games);
    const bottom = el('div', 'q-bottom');
    bottom.appendChild(qIcon(I.sound, t('sound'), async () => { await saveSettings({ sound: !S.settings.sound }); S.focus.classList.toggle('on', S.settings.sound); }, S.settings.sound ? 'on' : ''));
    bottom.appendChild(qIcon(I.full, t('fullscreen'), async () => { S.fullscreen = await window.fsapi.setFullscreen(!S.fullscreen); S.focus.classList.toggle('on', S.fullscreen); }, S.fullscreen ? 'on' : ''));
    bottom.appendChild(qIcon(I.globe, t('language'), () => { quitGame(); closeQuick(); S.setCat = 'language'; showPage('settings'); }));
    bottom.appendChild(qIcon(I.remote, t('remotePlay'), () => { quitGame(); closeQuick(); S.tab = 'media'; showPage('home'); }));
    bottom.appendChild(qIcon('<svg viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 21h8M12 17v4" stroke="currentColor" stroke-width="2"/></svg>', t('tvMode'), () => { quitGame(); if (S.inApp) closeMedia(); closeQuick(); S.setCat = 'tv'; showPage('settings'); }));
    [...bottom.children].forEach((b) => { b.dataset.group = 'qbottom'; });
    q.appendChild(bottom);
    if (S.inGame) { $('game').classList.add('dim'); postGame('fs-pause'); $('frame').blur(); }
    if (S.inApp) window.fsapi.mediaVisible(false);
    q.focus(); S.focus = null; ensureFocus(); sfx.open();
  }
  function closeQuick(silent) {
    const q = $('quick'); if (q.hidden) return;
    q.hidden = true; q.textContent = ''; S.focus = null;
    if (S.inGame) { $('game').classList.remove('dim'); postGame('fs-resume'); $('frame').focus(); }
    else if (S.inApp) window.fsapi.mediaVisible(true);
    else ensureFocus();
    if (!silent) sfx.back();
  }
  function toggleQuick() { if (!$('tutorial').hidden || !S.started) return; if ($('quick').hidden) openQuick(); else closeQuick(); }
  $('btnQuick')._act = () => showPage('account'); $('btnQuick').dataset.group = 'top';
  $('btnSettings')._act = () => showPage('settings'); $('btnSettings').dataset.group = 'top';
  $('btnInbox')._act = () => showPage('inbox'); $('btnInbox').dataset.group = 'top';

  /* ---------- Einführung ---------- */
  const PIC_KEYS = '<svg viewBox="0 0 230 110"><g fill="none" stroke="currentColor" stroke-width="2"><rect x="80" y="10" width="34" height="30" rx="6"/><rect x="40" y="46" width="34" height="30" rx="6"/><rect x="80" y="46" width="34" height="30" rx="6"/><rect x="120" y="46" width="34" height="30" rx="6"/><rect x="164" y="10" width="56" height="66" rx="6"/><rect x="4" y="10" width="30" height="30" rx="6"/></g><g fill="#fff" font-size="13" font-family="Segoe UI,sans-serif" text-anchor="middle"><text x="97" y="30">↑</text><text x="57" y="66">←</text><text x="97" y="66">↓</text><text x="137" y="66">→</text><text x="192" y="48">Enter</text><text x="19" y="30">Esc</text></g><rect x="40" y="86" width="40" height="18" rx="4" fill="none" stroke="#3ddc84" stroke-width="2"/><text x="60" y="99" fill="#3ddc84" font-size="11" text-anchor="middle" font-family="Segoe UI,sans-serif">F1</text></svg>';
  const PIC_PAD = '<svg viewBox="0 0 230 110"><path d="M60 22h110a38 38 0 0 1 36 49l-7 22a16 16 0 0 1-27 6l-17-19H75L58 99a16 16 0 0 1-27-6l-7-22a38 38 0 0 1 36-49z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M56 44h10v10h10v10H66v10H56V64H46V54h10z" fill="#fff"/><circle cx="170" cy="48" r="7" fill="none" stroke="#fff" stroke-width="2"/><circle cx="184" cy="62" r="7" fill="none" stroke="#fff" stroke-width="2"/><circle cx="156" cy="62" r="7" fill="none" stroke="#fff" stroke-width="2"/><circle cx="170" cy="76" r="7" fill="#fff"/><text x="170" y="80" font-size="9" text-anchor="middle" font-family="Segoe UI,sans-serif">A</text><text x="184" y="66" font-size="9" fill="#fff" text-anchor="middle" font-family="Segoe UI,sans-serif">B</text><circle cx="115" cy="52" r="8" fill="none" stroke="#3ddc84" stroke-width="2.5"/><rect x="98" y="34" width="10" height="6" rx="3" fill="#ff8a1f"/><rect x="122" y="34" width="10" height="6" rx="3" fill="#ff8a1f"/></svg>';
  const PIC_TOUCH = '<svg viewBox="0 0 230 110"><rect x="60" y="6" width="110" height="98" rx="12" fill="none" stroke="currentColor" stroke-width="2"/><rect x="70" y="16" width="90" height="56" rx="4" fill="none" stroke="#8b5cf6" stroke-width="2"/><circle cx="92" cy="88" r="9" fill="none" stroke="#fff" stroke-width="2"/><path d="M86 88h12M92 82v12" stroke="#fff" stroke-width="2"/><circle cx="140" cy="84" r="5" fill="#fff"/><circle cx="150" cy="94" r="5" fill="none" stroke="#fff" stroke-width="2"/><path d="M118 44c0-6 8-6 8 0v14l6-2c4-1 6 2 5 5l-6 14h-14l-6-12c-2-4 2-6 5-4l2 2z" fill="#ff8a1f" opacity=".9"/></svg>';
  // Einführung: zuerst die Steuerung wählen (automatisch erkannt oder selbst gewählt), dann passende Schritte.
  function detectMode() { const m = S.settings.inputMode; if (m && m !== 'auto') return m === 'gamepad' ? 'pad' : m === 'touch' ? 'touch' : 'pad'; return firstPad() || S.lastInput === 'gamepad' ? 'pad' : S.lastInput === 'touch' || S.platform === 'android' ? 'touch' : 'pad'; }
  function openTutorial(mode) { S.tutPad = null; if (mode === 'pad') { S.tutStep = 0; S.tutMode = 'pad'; } else { S.tutStep = -1; S.tutMode = null; } S.tutAuto = !mode; $('tutorial').hidden = false; renderTutorial(); }
  /* Ein Controller wurde angeschlossen: Läuft gerade die Einführung, wechselt sie von selbst zur Controller-Einführung (mit den Tasten dieses Controllers).
   * Sonst bietet FreeStation sie einmal je Controller-Art an. */
  function onPadConnected(p) {
    const kind = padKind(p), open = !$('tutorial').hidden && S.setupStep < 0;
    if (open && S.tutMode !== 'pad') { S.tutMode = 'pad'; S.tutStep = 0; renderTutorial(); notify(I.pad, t('controller'), padName(p)); return; }
    if (open) { renderTutorial(); return; }
    const seen = S.settings.padTutSeen || {};
    if (!S.started || S.inGame || !$('dialog').hidden || seen[kind]) return;
    saveSettings({ padTutSeen: Object.assign({}, seen, { [kind]: true }) });
    const d = $('dialog'); d.textContent = ''; d.hidden = false;
    const box = el('div', 'dlg'); box.appendChild(el('h2', '', '🎮 ' + padName(p))); box.appendChild(el('p', '', t('padTutOffer')));
    const row = el('div', 'dlg-row');
    const go = btn('btn', t('padTutShow'), () => { closeDialog(); openTutorial('pad'); }, 'dlg'); go.dataset.default = '1';
    row.appendChild(go); row.appendChild(btn('btn ghost', t('padTutLater'), closeDialog, 'dlg')); box.appendChild(row);
    d.appendChild(box); S.focus = null; ensureFocus();
  }
  function tutSteps(mode) {
    if (mode === 'pad') return [[t('controller'), padText(t('hintNavPad'))], [t('play'), t('tutPlay')], [t('home'), t('tutPadQuick')], [t('quitGame'), padText(t('hintExitPad'))]];
    if (mode === 'touch') return [[t('tutorial'), t('tutTouchNav')], [t('play'), t('tutTouchGame')], [t('home'), t('tutHome')]];
  }
  function renderTutorial() {
    const box = $('tutorial'); box.textContent = '';
    const card = el('div', 'tut');
    if (S.tutStep < 0) {
      // Auswahl
      card.appendChild(el('h2', '', t('tutChoose')));
      const det = detectMode();
      const grid = el('div', 'tut-modes');
      [['auto', t('auto'), t('tutDetected') + ': ' + (det === 'touch' ? t('phoneRemote') : t('controller')), null],
        ['pad', t('controller') + (firstPad() ? ' · ' + padName(firstPad()) : ''), padLabels().a + ' · ' + padLabels().b + ' · ' + padLabels().start, picPad(padKind(firstPad()))], ['touch', t('phoneRemote'), t('tutTouch'), PIC_TOUCH]].forEach(([id, name, sub, pic]) => {
        const b = btn('tut-mode', null, () => { S.tutMode = id === 'auto' ? det : id; S.tutStep = 0; renderTutorial(); }, 'tutmodes');
        if (pic) b.appendChild(svgEl(pic)); else b.appendChild(el('div', 'tut-auto', '✨'));
        b.appendChild(el('b', '', name)); b.appendChild(el('small', '', sub));
        if (id === 'auto') b.dataset.default = '1';
        grid.appendChild(b);
      });
      card.appendChild(grid); box.appendChild(card); S.focus = null; ensureFocus(); return;
    }
    const steps = tutSteps(S.tutMode);
    card.appendChild(el('div', 'step', (S.tutStep + 1) + ' / ' + steps.length));
    card.appendChild(el('h2', '', steps[S.tutStep][0])); card.appendChild(el('p', '', steps[S.tutStep][1]));
    const pics = el('div', 'pics');
    const tk = S.tutPad || padKind(firstPad());
    const pic = S.tutMode === 'pad' ? [picPad(tk), (firstPad() ? padName(firstPad()) : t('controller'))] : [PIC_TOUCH, t('phoneRemote')];
    const p = el('div', 'pic'); p.appendChild(svgEl(pic[0])); p.appendChild(el('span', '', pic[1])); pics.appendChild(p);
    card.appendChild(pics);
    if (S.tutMode === 'pad') { // die echten Tasten dieses Controllers
      const L = padLabels(tk), leg = el('div', 'legend');
      [[L.a, t('select')], [L.b, t('back')], [L.start + ' / ' + L.home, t('home')], [L.lb + ' ' + L.rb, t('tabsSwitch')]].forEach(([k, a]) => { const it = el('span', 'lg'); it.appendChild(el('b', '', k)); it.appendChild(document.createTextNode(' ' + a)); leg.appendChild(it); });
      card.appendChild(leg);
    }
    const foot = el('div', 'foot'); const dots = el('div', 'dots');
    steps.forEach((_, i) => dots.appendChild(el('i', i === S.tutStep ? 'on' : '')));
    foot.appendChild(dots);
    const last = S.tutStep === steps.length - 1;
    foot.appendChild(btn('btn ghost', t('back'), () => { S.tutStep--; renderTutorial(); }, 'tut'));
    const nx = btn('btn', last ? t('play') : t('next'), () => { if (last) closeTutorial(); else { S.tutStep++; renderTutorial(); } }, 'tut');
    nx.dataset.default = '1'; foot.appendChild(nx); card.appendChild(foot); box.appendChild(card);
    S.focus = null; ensureFocus();
  }
  function closeTutorial() {
    const first = !S.settings.tutorialDone;
    $('tutorial').hidden = true; $('tutorial').textContent = ''; S.focus = null;
    saveSettings({ tutorialDone: true }); ensureFocus(); sfx.ok();
    if (first) setTimeout(openSetup, 300); // nach der Einführung: Konsolen-Einrichtung anbieten
  }

  /* ---------- Konsolen-Einrichtung: Fernseher, Controller, Ton, Netzwerk, Fernbedienung (wie bei einer Konsole) ---------- */
  let setupTimer = null;
  function closeSetup() { clearInterval(setupTimer); $('tutorial').hidden = true; $('tutorial').textContent = ''; S.focus = null; S.setupStep = -1; ensureFocus(); sfx.back(); }
  function openSetup() { S.setupStep = 0; $('tutorial').hidden = false; renderSetup(); }
  async function renderSetup() {
    clearInterval(setupTimer);
    const steps = gtext('setup').steps, i = S.setupStep, st = steps[i];
    const box = $('tutorial'); box.textContent = '';
    const card = el('div', 'tut setup');
    card.appendChild(el('div', 'step', (i + 1) + ' / ' + steps.length));
    card.appendChild(el('h2', '', st.h)); card.appendChild(el('p', '', padText(st.p)));
    const live = el('div', 'setup-live'); card.appendChild(live);
    const acts = el('div', 'dlg-row'); card.appendChild(acts);
    const A = (label, fn, ghost) => { const b = btn('btn small' + (ghost ? ' ghost' : ''), label, fn, 'tut'); acts.appendChild(b); return b; };
    if (i === 1) { // Fernseher
      [['external', t('onlyTv')], ['clone', t('duplicate')], ['extend', t('extend')]].forEach(([m, l]) => A(l, () => window.fsapi.project(m), true));
      A('📡 ' + t('castOpen'), () => window.fsapi.openSettings('cast'), true);
      const ds = await window.fsapi.displays(); live.textContent = '🖥 ' + ds.length + ' ' + t('screen') + (ds.length > 1 ? ' · ' + ds.map((d) => d.width + '×' + d.height).join(' · ') : '');
    } else if (i === 2) { // Controller (live)
      A('🔵 Bluetooth', () => window.fsapi.openSettings('bluetooth'), true);
      const upd = () => { const p = firstPad(); const pressed = p ? p.buttons.map((b, k) => b.pressed ? k : -1).filter((k) => k >= 0) : []; live.textContent = p ? '🎮 ' + padName(p) + ' ✓' + (pressed.length ? '  ·  ' + t('select') + ' #' + pressed.join(',') : '') : '🎮 ' + t('noController'); live.classList.toggle('ok', !!p); };
      upd(); setupTimer = setInterval(upd, 250);
    } else if (i === 3) { // Ton
      A('🔊 ' + t('testVibration').replace(/.*/, 'Test'), () => { sfx.ok(); setTimeout(() => sfx.open(), 250); rumble(0.6, 0.6, 200); }, true);
      A('Windows · ' + t('sound'), () => window.fsapi.openSettings('sound'), true);
      const upd = () => { live.textContent = '🔊 ' + (S.autoSink ? '🎮 ' + S.autoSink : t('systemDefault')); }; upd(); setupTimer = setInterval(upd, 800);
    } else if (i === 4) { // Netzwerk
      A('📶 ' + t('network'), () => { closeSetup(); S.setCat = 'network'; showPage('settings'); }, true);
      const s = await window.fsapi.wifiStatus(); live.textContent = s && s.ssid ? '✓ ' + t('connected') + ': ' + s.ssid : (navigator.onLine ? '✓ ' + t('online') : '✕ ' + t('offline'));
    } else if (i === 5) { // Fernbedienung
      const ri = await window.fsapi.remoteInfo();
      const tg = A(ri.on ? t('remoteOff') : t('phoneRemote'), async () => { await window.fsapi.remoteToggle(!ri.on); renderSetup(); }, ri.on);
      if (ri.on) live.textContent = (ri.urls[0] || 'http://<PC>:' + ri.port) + '   ' + t('remoteCode') + ' ' + ri.code.replace(/(\d{3})(\d{3})/, '$1 $2');
    } else if (i === 6) { // Fertig
      A('📺 ' + t('tvBig') + (S.settings.tvMode ? ' ✓' : ''), async () => { await saveSettings({ tvMode: !S.settings.tvMode }); applyTv(); renderSetup(); }, true);
      A(t('overscan') + ' ' + (S.settings.overscan || 0) + ' %', async () => { await saveSettings({ overscan: ((S.settings.overscan || 0) + 2) % 8 }); applyTv(); renderSetup(); }, true);
    }
    const foot = el('div', 'foot'); const dots = el('div', 'dots'); steps.forEach((_, k) => dots.appendChild(el('i', k === i ? 'on' : ''))); foot.appendChild(dots);
    if (i > 0) foot.appendChild(btn('btn ghost', t('back'), () => { S.setupStep--; renderSetup(); }, 'tut'));
    const last = i === steps.length - 1;
    const nx = btn('btn', last ? t('play') : t('next'), () => { if (last) closeSetup(); else { S.setupStep++; renderSetup(); } }, 'tut'); nx.dataset.default = '1'; foot.appendChild(nx);
    card.appendChild(foot); box.appendChild(card); S.focus = null; ensureFocus();
  }

  /* ---------- Hinweise, Uhr, Meldungen ---------- */
  function hints() {
    const h = $('hints'); h.textContent = '';
    [[glyph('a'), 'OK'], [glyph('b'), t('back')], [padLabels().home, t('home')]].forEach(([k, l]) => { const s = el('span'); s.appendChild(el('b', '', k)); s.appendChild(document.createTextNode(l)); h.appendChild(s); });
  }
  function clockText(d, withSec) {
    const o = { hour: '2-digit', minute: '2-digit' };
    if (S.settings.clock === '24') o.hourCycle = 'h23'; else if (S.settings.clock === '12') { o.hourCycle = 'h12'; o.hour = 'numeric'; }
    if (withSec) o.second = '2-digit';
    const loc = !S.settings.clock || S.settings.clock === 'system' ? S.systemLocale : S.lang;
    for (const l of [loc, S.lang, undefined]) { try { return new Intl.DateTimeFormat(l, o).format(d); } catch (e) { /* nächstes Format versuchen */ } }
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  function dateText(d) { try { return new Intl.DateTimeFormat(S.lang, { weekday: 'long', day: 'numeric', month: 'long' }).format(d); } catch (e) { return d.toDateString(); } }
  // Uhr: genau zum Minutenwechsel aktualisieren, nach Systemzeit und Zeitzone von Windows.
  let clockTimer = null;
  function tickClock() {
    const d = new Date();
    $('clock').textContent = clockText(d);
    const qc = document.getElementById('qClock'); if (qc) { qc.firstChild.textContent = clockText(d); qc.lastChild.textContent = dateText(d); }
    clearTimeout(clockTimer); clockTimer = setTimeout(tickClock, 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 30);
  }
  // System-Standard folgt Windows automatisch (Sprache und Uhrzeit-Format), auch ohne Neustart.
  async function syncSystem() {
    try {
      const r = await window.fsapi.system();
      S.systemLocale = r.locale; S.systemLang = r.systemLang;
      if (S.settings.lang === 'system' && r.lang !== S.lang && !S.inGame) { S.lang = r.lang; applyLang(); renderAll(); }
      tickClock();
    } catch (e) { /* nichts */ }
  }
  window.addEventListener('focus', syncSystem);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncSystem(); });

  let toastTimer = null;
  function toast(msg) { const n = $('toast'); n.textContent = msg; n.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { n.hidden = true; }, 2800); }

  /* ---------- Eingabe: Tastatur ---------- */
  window.addEventListener('keydown', (e) => {
    if (!S.started) { finishBoot(); return; }
    S.lastInput = 'keyboard';
    if (!$('osk').hidden && e.key.length === 1 && !e.ctrlKey && !e.altKey) { oskType(e.key); e.preventDefault(); return; }
    if (!$('osk').hidden && e.key === 'Backspace') { oskType('\b'); e.preventDefault(); return; }
    if (!$('osk').hidden && e.key === 'Enter') { const ok = $('osk').querySelector('.osk-k.ok'); if (ok) ok._act(); e.preventDefault(); return; }
    if ((S.inGame || S.inApp) && $('quick').hidden && $('osk').hidden && $('dialog').hidden && !S.barMode) return; // im Spiel / in der App bekommt das Spiel die Tasten
    const k = e.key; let used = true;
    if (e.target && e.target.tagName === 'INPUT' && e.target.id !== 'abUrl') {
      if (k === 'ArrowUp') { move(0, -1); e.preventDefault(); }
      else if (k === 'ArrowDown' || k === 'Tab') { move(0, 1); e.preventDefault(); }
      else if (k === 'Enter') { const sub = e.target.dataset.submit && document.getElementById(e.target.dataset.submit); if (sub) { setFocus(sub, true); sub._act(); } else move(0, 1); e.preventDefault(); }
      else if (k === 'Escape') { e.target.blur(); back(); }
      return;
    }
    if (k === 'ArrowLeft') move(-1, 0); else if (k === 'ArrowRight') move(1, 0);
    else if (k === 'ArrowUp') move(0, -1); else if (k === 'ArrowDown') move(0, 1);
    else if (k === 'Enter' || k === ' ') activate();
    else if (k === 'Escape' || k === 'Backspace') back();
    else if (k === 'PageUp' || k === 'PageDown') { if (S.page === 'home') { S.tab = k === 'PageUp' ? 'games' : 'media'; renderHome(true); } }
    else used = false;
    if (used) e.preventDefault();
  });
  /* ---------- Eingabe: Maus ---------- */
  document.addEventListener('mousemove', (e) => {
    if (!e.movementX && !e.movementY) return;
    const f = e.target.closest && e.target.closest('.f');
    if (f && f !== S.focus && focusables().includes(f)) setFocus(f, true);
  });
  document.addEventListener('click', (e) => {
    if (!S.started) { finishBoot(); return; }
    if (!$('osk').hidden && !e.target.closest('#osk')) closeOsk(true); // Klick neben die Bildschirmtastatur schließt sie
    const f = e.target.closest && e.target.closest('.f');
    if (f && f._act && focusables().includes(f)) { e.preventDefault(); setFocus(f, true); sfx.ok(); f._act(); }
  });
  $('shelf').addEventListener('wheel', (e) => { $('shelf').scrollLeft += e.deltaY; }, { passive: true });

  /* ---------- Eingabe: Controller ---------- */
  const prev = {}, held = {}; let combo = 0;
  function padLoop(now) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let p = null; for (const x of pads) if (x && x.connected) { p = x; break; }
    $('padDot').classList.toggle('on', !!p);
    trackPads(pads);
    if (p) {
      const b = (n) => !!(p.buttons[n] && p.buttons[n].pressed);
      const edge = (n, fn) => { const c = b(n); if (c && !prev[n]) fn(); prev[n] = c; };
      if (p.buttons.some((x) => x.pressed) || p.axes.some((v) => Math.abs(v) > 0.6)) S.lastInput = 'gamepad';
      if (!$('osk').hidden) { edge(2, () => oskType('\b')); edge(3, () => { S.osk.shift = S.osk.shift ? false : 1; keepKey('shift'); }); }
      edge(16, toggleQuick);
      if (S.inApp && $('quick').hidden && $('osk').hidden && $('dialog').hidden && !S.barMode) {
        if (S.inApp.id === 'browser') browserPad(p, b, edge, now);
        else {
          const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
          const dirs = { Left: b(14) || ax < -0.55, Right: b(15) || ax > 0.55, Up: b(12) || ay < -0.55, Down: b(13) || ay > 0.55 };
          for (const d of Object.keys(dirs)) {
            if (!dirs[d]) { held[d] = 0; continue; }
            if (!held[d]) { held[d] = now + 380; window.fsapi.mediaKey(d); } else if (now >= held[d]) { held[d] = now + 120; window.fsapi.mediaKey(d); }
          }
          edge(0, () => window.fsapi.mediaKey('Enter')); edge(1, () => window.fsapi.mediaKey('Escape'));
        }
        edge(9, toggleQuick);
        if (b(8) && b(9)) { combo = combo || now; if (now - combo > 700) { combo = 0; closeMedia(); } } else combo = 0;
      } else if (S.inGame && $('quick').hidden) {
        if (b(8) && b(9)) { combo = combo || now; if (now - combo > 700) { combo = 0; quitGame(); } } else combo = 0;
      } else if (S.started) {
        const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
        const dirs = { l: b(14) || ax < -0.55, r: b(15) || ax > 0.55, u: b(12) || ay < -0.55, d: b(13) || ay > 0.55 };
        for (const d of Object.keys(dirs)) {
          if (!dirs[d]) { held[d] = 0; continue; }
          if (!held[d]) { held[d] = now + 380; fire(d); } else if (now >= held[d]) { held[d] = now + 120; fire(d); }
        }
        edge(0, activate); edge(1, back);
        edge(4, () => { if (S.page === 'home') { S.tab = 'games'; renderHome(true); } });
        edge(5, () => { if (S.page === 'home') { S.tab = 'media'; renderHome(true); } });
        edge(9, toggleQuick);
      } else if (b(0) || b(9)) finishBoot();
    }
    requestAnimationFrame(padLoop);
  }
  function fire(d) { if (d === 'l') move(-1, 0); else if (d === 'r') move(1, 0); else if (d === 'u') move(0, -1); else move(0, 1); }


  /* ---------- Vibration ---------- */
  const STRENGTH = { low: 0.45, medium: 0.75, high: 1 };
  function rumble(strong, weak, ms, ui) {
    if (!S.settings.vibration && !ui) return;
    if (ui && !S.settings.uiHaptics) return;
    const k = STRENGTH[S.settings.vibStrength] || 0.75;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected || !(p.vibrationActuator || (p.hapticActuators && p.hapticActuators.length))) continue;
      try {
        if (!p.vibrationActuator && p.hapticActuators && p.hapticActuators[0]) { p.hapticActuators[0].pulse(Math.min(1, Math.max(strong || 0, weak || 0) * k), ms || 100); continue; }
        p.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration: Math.max(10, Math.min(ms || 100, 2000)),
          strongMagnitude: Math.max(0, Math.min(1, (strong || 0) * k)), weakMagnitude: Math.max(0, Math.min(1, (weak || 0) * k)) }).catch(() => {});
      } catch (e) { /* Controller ohne Vibration */ }
    }
  }

  /* ---------- Controller erkennen ---------- */
  let knownPads = {};
  function padName(p) { return (p.id || 'Controller').replace(/\s*\(.*?Vendor:.*?\)\s*/i, '').replace(/\s+/g, ' ').trim() || 'Controller'; }
  // Controller-Familie: PlayStation, Xbox, Nintendo oder andere (generic). Die Spiele bekommen bei "generic" die Xbox-Beschriftung (A/B).
  function padKind(p) { const id = (p && p.id || '').toLowerCase(); return /054c|sony|dualsense|dualshock|wireless controller/.test(id) ? 'ps' : /057e|nintendo|pro controller|joy-?con/.test(id) ? 'nin' : /045e|xbox|xinput|microsoft/.test(id) || !id ? 'xbox' : 'generic'; }
  const gameKind = (k) => (k === 'generic' ? 'xbox' : k);
  // Tastennamen je Controller: a = unten (bestätigen), b = rechts (zurück), x = links, y = oben
  const PAD_LABELS = {
    xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', start: 'Menu', select: 'View', home: 'Xbox' },
    ps: { a: '✕', b: '○', x: '□', y: '△', lb: 'L1', rb: 'R1', start: 'Options', select: 'Create', home: 'PS' },
    nin: { a: 'B', b: 'A', x: 'Y', y: 'X', lb: 'L', rb: 'R', start: '+', select: '−', home: 'Home' },
    generic: { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', start: 'Start', select: 'Select', home: 'Guide' },
  };
  const padLabels = (kind) => PAD_LABELS[kind || padKind(firstPad())] || PAD_LABELS.xbox;
  /** Ersetzt {a} {b} {x} {y} {lb} {rb} {start} {select} {home} im Text durch die Tasten des angeschlossenen (oder gewählten) Controllers. */
  const padText = (str, kind) => { const L = padLabels(kind); return String(str).replace(/\{(a|b|x|y|lb|rb|start|select|home)\}/g, (_m, k) => L[k]); };
  function picPad(kind) {
    const L = PAD_LABELS[kind] || PAD_LABELS.xbox, col = kind === 'ps' ? { a: '#5b9bff', b: '#ff6b6b', x: '#ff7ad9', y: '#3ddc84' } : kind === 'nin' ? { a: 'currentColor', b: 'currentColor', x: 'currentColor', y: 'currentColor' } : { a: '#3ddc84', b: '#ff6b6b', x: '#5b9bff', y: '#ffd23f' };
    const btn = (cx, cy, k) => '<circle cx="' + cx + '" cy="' + cy + '" r="9.5" fill="none" stroke="' + col[k] + '" stroke-width="2"/><text x="' + cx + '" y="' + (cy + 4.2) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + col[k] + '" font-family="Segoe UI, sans-serif">' + L[k] + '</text>';
    const body = kind === 'ps' ? 'M70 28h90a40 40 0 0 1 38 52l-8 22a15 15 0 0 1-26 4l-14-18h-60l-14 18a15 15 0 0 1-26-4l-8-22a40 40 0 0 1 38-52z' : kind === 'nin' ? 'M62 26h106a34 34 0 0 1 34 34v16a34 34 0 0 1-34 34h-20l-10-12h-40l-10 12H62a34 34 0 0 1-34-34V60a34 34 0 0 1 34-34z' : 'M60 22h110a38 38 0 0 1 36 49l-7 22a16 16 0 0 1-27 6l-17-19H75L58 99a16 16 0 0 1-27-6l-7-22a38 38 0 0 1 36-49z';
    return '<svg viewBox="0 0 230 110"><path d="' + body + '" fill="none" stroke="currentColor" stroke-width="2"/>'
      + '<circle cx="78" cy="62" r="11" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="148" cy="80" r="11" fill="none" stroke="currentColor" stroke-width="2"/>'
      + '<path d="M54 44v14M47 51h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'
      + btn(172, 66, 'a') + btn(186, 52, 'b') + btn(158, 52, 'x') + btn(172, 38, 'y')
      + '<text x="72" y="16" font-size="10" fill="currentColor" font-family="Segoe UI, sans-serif">' + L.lb + '</text><text x="150" y="16" font-size="10" fill="currentColor" font-family="Segoe UI, sans-serif">' + L.rb + '</text></svg>';
  }
  function firstPad() { const ps = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of ps) if (p && p.connected) return p; return null; }
  function glyph(b) { const L = padLabels(); return b === 'a' ? L.a : L.b; }
  function trackPads(pads) {
    const now = {};
    for (const p of pads) if (p && p.connected) now[p.index] = padName(p);
    for (const p of pads) if (p && p.connected && knownPads[p.index] !== now[p.index]) { if (S.started) notify(I.pad, t('connected'), now[p.index]); setTimeout(() => rumble(0.3, 0.6, 180), 50); hints(); if (S.started) onPadConnected(p); }
    for (const i in knownPads) if (!now[i] && S.started) { notify(I.pad, t('disconnected'), knownPads[i]); hints(); if (!$('tutorial').hidden && S.setupStep < 0 && S.tutMode === 'pad' && S.tutAuto && !firstPad()) { S.tutMode = detectMode(); S.tutStep = 0; renderTutorial(); } }
    knownPads = now;
    if (S.page === 'settings' && S.setCat === 'controller') updatePadTest();
  }
  const PAD_SVG = '<svg viewBox="0 0 400 230" aria-hidden="true">' +
    '<path d="M110 52h180a62 62 0 0 1 59 80l-13 42a26 26 0 0 1-44 10l-28-32H136l-28 32a26 26 0 0 1-44-10l-13-42a62 62 0 0 1 59-80z" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.3)" stroke-width="2"/>' +
    '<rect class="pb" data-b="6" x="78" y="8" width="56" height="16" rx="8"/><rect class="pb" data-b="7" x="266" y="8" width="56" height="16" rx="8"/>' +
    '<rect class="pb" data-b="4" x="78" y="30" width="56" height="12" rx="6"/><rect class="pb" data-b="5" x="266" y="30" width="56" height="12" rx="6"/>' +
    '<rect class="pb" data-b="12" x="96" y="78" width="20" height="22" rx="4"/><rect class="pb" data-b="13" x="96" y="124" width="20" height="22" rx="4"/>' +
    '<rect class="pb" data-b="14" x="72" y="102" width="22" height="20" rx="4"/><rect class="pb" data-b="15" x="118" y="102" width="22" height="20" rx="4"/>' +
    '<circle class="pb" data-b="3" cx="294" cy="84" r="12"/><circle class="pb" data-b="2" cx="268" cy="110" r="12"/><circle class="pb" data-b="1" cx="320" cy="110" r="12"/><circle class="pb" data-b="0" cx="294" cy="136" r="12"/>' +
    '<text x="294" y="140" id="glA">A</text><text x="320" y="114" id="glB">B</text>' +
    '<rect class="pb" data-b="8" x="160" y="80" width="22" height="12" rx="6"/><rect class="pb" data-b="9" x="218" y="80" width="22" height="12" rx="6"/>' +
    '<circle class="pb" data-b="16" cx="200" cy="118" r="11"/>' +
    '<circle class="pb" data-b="10" cx="156" cy="160" r="22"/><circle class="pb" data-b="11" cx="244" cy="160" r="22"/>' +
    '<circle class="knob" id="lsK" cx="156" cy="160" r="12"/><circle class="knob" id="rsK" cx="244" cy="160" r="12"/></svg>';
  function renderControllerSettings(body) {
    const list = el('div', 'pad-list');
    const pads = (navigator.getGamepads ? [...navigator.getGamepads()] : []).filter((p) => p && p.connected);
    if (!pads.length) list.appendChild(el('p', 'note', t('noController')));
    pads.forEach((p) => {
      const it = el('div', 'pad-item'); it.appendChild(svgEl(I.pad)); it.appendChild(el('span', '', padName(p)));
      it.appendChild(el('small', '', (p.vibrationActuator ? t('vibration') + ' ✓' : t('vibration') + ' –') + ' · #' + (p.index + 1)));
      list.appendChild(it);
    });
    body.appendChild(list);
    const test = el('div', 'pad-test'); test.id = 'padTest'; test.innerHTML = PAD_SVG; body.appendChild(test);
    body.appendChild(toggleRow(t('vibration'), S.settings.vibration, async () => { await saveSettings({ vibration: !S.settings.vibration }); rumble(0.4, 0.6, 200); renderSetBody(); refocus(); }));
    body.appendChild(el('p', 'note', t('intensity')));
    [['low', t('low')], ['medium', t('medium')], ['high', t('high')]].forEach(([id, label]) => {
      const r = optRow(label, null, async () => { await saveSettings({ vibStrength: id }); rumble(0.7, 0.7, 260); renderSetBody(); refocus(); }, S.settings.vibStrength === id ? 'chosen' : '');
      r.insertBefore(el('i', 'radio'), r.firstChild); body.appendChild(r);
    });
    body.appendChild(toggleRow(t('uiHaptics'), S.settings.uiHaptics, async () => { await saveSettings({ uiHaptics: !S.settings.uiHaptics }); renderSetBody(); refocus(); }));
    body.appendChild(optRow(t('testVibration'), '≋', () => { rumble(1, 0.3, 220); setTimeout(() => rumble(0.2, 1, 220), 320); setTimeout(() => rumble(1, 1, 400), 640); }));
    body.appendChild(el('p', 'note', t('howConnect')));
    body.appendChild(optRow('🔵 ' + t('pairController'), '↗', () => openGuide('pair')));
    updatePadTest();
  }
  function updatePadTest() {
    const box = $('padTest'); if (!box) return;
    const p = firstPad();
    const ga = box.querySelector('#glA'), gb = box.querySelector('#glB');
    if (ga) { ga.textContent = glyph('a'); gb.textContent = glyph('b'); }
    box.querySelectorAll('.pb').forEach((n) => { const b = p && p.buttons[+n.dataset.b]; n.classList.toggle('on', !!(b && (b.pressed || b.value > 0.5))); });
    const ax = p ? p.axes : [0, 0, 0, 0];
    const L = box.querySelector('#lsK'), R = box.querySelector('#rsK');
    if (L) { L.setAttribute('cx', 156 + (ax[0] || 0) * 12); L.setAttribute('cy', 160 + (ax[1] || 0) * 12); R.setAttribute('cx', 244 + (ax[2] || 0) * 12); R.setAttribute('cy', 160 + (ax[3] || 0) * 12); }
  }

  /* ---------- Meldungen oben rechts ---------- */
  function notify(icon, title, sub, gold) {
    const n = el('div', 'notice'); const ic = el('div', 'ic' + (gold ? ' gold' : ''));
    if (icon && icon.startsWith('<svg')) ic.appendChild(svgEl(icon)); else if (icon) { const im = el('img'); im.src = icon; im.alt = ''; ic.appendChild(im); }
    n.appendChild(ic); const tx = el('div'); tx.appendChild(el('b', '', title)); if (sub) tx.appendChild(el('span', '', sub)); n.appendChild(tx);
    $('notes').appendChild(n);
    setTimeout(() => { n.classList.add('out'); setTimeout(() => n.remove(), 400); }, 4200);
  }

  /* ---------- Erfolge ---------- */
  async function award(g, id) {
    const a = (g.achievements || []).find((x) => x.id === id); if (!a) return;
    const r = await window.fsapi.award(g.id, id);
    if (!r || !r.ok || !r.isNew) return;
    S.settings.achievements = r.achievements;
    notify(I.cup, t('unlocked'), pick(a.name) + ' · ' + g.title, true);
    tone(988, 0, 0.18, 'triangle', 0.04); tone(1318, 0.12, 0.3, 'triangle', 0.04);
  }
  function fmtTime(ms) {
    const min = Math.round(ms / 60000), h = Math.floor(min / 60), m = min % 60;
    try {
      const f = (v, u) => new Intl.NumberFormat(S.lang, { style: 'unit', unit: u, unitDisplay: 'short' }).format(v);
      return h ? f(h, 'hour') + ' ' + f(m, 'minute') : f(m, 'minute');
    } catch (e) { return (h ? h + ' h ' : '') + m + ' min'; }
  }
  function achCard(g) {
    const box = el('div'); box.style.cssText = 'display:flex;flex-direction:column;gap:10px';
    const got = (S.settings.achievements || {})[g.id] || [], total = g.achievements.length;
    const top = el('div', 'ach-top'); top.appendChild(el('strong', '', got.length + ' / ' + total));
    const st = (S.settings.stats || {})[g.id];
    top.appendChild(el('small', '', t('playTime') + ': ' + fmtTime(st ? st.ms : 0))); box.appendChild(top);
    const pr = el('div', 'prog'); const bar = el('i'); bar.style.width = (total ? got.length / total * 100 : 0) + '%'; pr.appendChild(bar); box.appendChild(pr);
    const list = el('div', 'ach-list');
    g.achievements.forEach((a) => list.appendChild(el('span', 'ach' + (got.includes(a.id) ? ' got' : ''), (got.includes(a.id) ? '✓ ' : '') + pick(a.name))));
    box.appendChild(list); return box;
  }

  /* ---------- Hintergrund: ruhige Linienwellen ---------- */
  const wv = $('waves'), wctx = wv.getContext('2d'), reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let wLast = 0;
  function waves(ts) {
    requestAnimationFrame(waves);
    if (S.inGame || ts - wLast < 33) return; wLast = ts;
    const dpr = Math.min(devicePixelRatio || 1, 1.5), w = innerWidth, h = innerHeight;
    if (wv.width !== Math.round(w * dpr)) { wv.width = Math.round(w * dpr); wv.height = Math.round(h * dpr); }
    wctx.setTransform(dpr, 0, 0, dpr, 0, 0); wctx.clearRect(0, 0, w, h);
    const time = reduceMotion ? 0 : ts / 1000;
    const ribbons = [[0.78, 0.0022, 46, 0.18, 'rgba(255,255,255,'], [0.86, 0.0016, 60, -0.12, 'rgba(255,255,255,'], [0.7, 0.0028, 30, 0.25, 'rgba(180,156,255,']];
    ribbons.forEach(([yb, fq, amp, sp, col], ri) => {
      for (let i = 0; i < 22; i++) {
        wctx.beginPath();
        for (let x = 0; x <= w; x += 24) {
          const y = h * yb + Math.sin(x * fq + time * sp + i * 0.09 + ri) * amp * (0.6 + i / 40) + Math.sin(x * fq * 2.3 - time * sp * 0.7) * 10 + i * 3;
          if (x === 0) wctx.moveTo(x, y); else wctx.lineTo(x, y);
        }
        wctx.strokeStyle = col + (0.012 + 0.03 * Math.sin(i / 22 * Math.PI)).toFixed(3) + ')'; wctx.lineWidth = 1; wctx.stroke();
      }
    });
  }
  requestAnimationFrame(waves);


  /* ---------- Store (Supabase) ---------- */
  S.storeGames = null; S.storeError = ''; S.installing = {}; S.update = { ready: null, status: '' };
  async function loadStore() {
    const r = await window.fsapi.storeCatalog();
    if (r.ok) { S.storeGames = r.games; S.storeError = ''; } else { S.storeError = r.error || 'offline'; }
    setOffline(!r.ok);
    return r.ok;
  }
  // Ohne Internet: Store und Online-Funktionen ausblenden, nur installierte Spiele zeigen.
  function setOffline(off) {
    if (S.offline === off) return; S.offline = off;
    if (S.page === 'home' && !S.inGame) { renderHome(); S.focus = null; ensureFocus(); }
    if (off && S.page === 'store') showPage('home');
    if (off) notify(I.globe, t('offline'), t('offlineNote'));
  }
  window.addEventListener('offline', () => setOffline(true));
  window.addEventListener('online', () => { S.storeGames = null; loadStore(); });
  // Store war nicht erreichbar (z. B. Server pausiert und wird gerade geweckt): alle 30 s still erneut versuchen, danach alles wieder einblenden.
  setInterval(() => { if (S.offline && navigator.onLine !== false) { S.storeGames = null; loadStore(); } }, 30000);
  function fmtSize(b) {
    const mb = b >= 1048576, v = mb ? b / 1048576 : Math.max(1, Math.round(b / 1024));
    try { return new Intl.NumberFormat(S.lang, { style: 'unit', unit: mb ? 'megabyte' : 'kilobyte', maximumFractionDigits: 1 }).format(v); } catch (e) { return v.toFixed(mb ? 1 : 0) + (mb ? ' MB' : ' kB'); }
  }
  function storeState(sg) {
    const local = S.games.find((g) => g.id === sg.id);
    if (!local) return 'get';
    return cmpVer(sg.version, local.version) > 0 ? 'update' : 'installed';
  }
  function cmpVer(a, b) { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) ? 1 : -1; } return 0; }
  async function renderStore(gridOnly) {
    $('storeTitle').textContent = t('store');
    const pub = $('storePublish'); pub.textContent = '+ ' + t('publish'); pub._act = () => showPage('publish'); pub.dataset.group = 'head';
    const grid = $('storeGrid');
    if (!S.storeGames) { grid.textContent = ''; grid.appendChild(el('div', 'store-empty', '…')); await loadStore(); if (S.page !== 'store') return; }
    if (gridOnly !== true) $('storeFilters').textContent = '';
    grid.textContent = '';
    $('storeSub').textContent = S.storeGames ? S.storeGames.length + ' ' + t('games') + ' · ' + t('free') : '';
    if (!S.storeGames) { grid.appendChild(el('div', 'store-empty', t('offline'))); const rb = btn('btn', '↻', async () => { S.storeGames = null; renderStore(); }, 'store'); rb.dataset.default = '1'; grid.appendChild(rb); S.focus = null; ensureFocus(); return; }
    if (gridOnly !== true) renderFilters($('storeFilters'), 'store', renderStore);
    S.storeGames.filter((sg) => matchFilter(sg, S.filter.store || 'all') && searchHit(sg, 'store')).forEach((sg, i) => {
      const state = storeState(sg);
      const c = btn('lib-card', null, () => storeAction(sg), 'store');
      if (i === 0) c.dataset.default = '1';
      c.dataset.id = sg.id;
      const cover = el('div', 'cover');
      if (sg.icon) { const im = el('img'); im.src = sg.icon; im.alt = ''; im.loading = 'lazy'; cover.appendChild(im); }
      const prog = el('div', 'st-prog'); prog.appendChild(el('i')); prog.hidden = !S.installing[sg.id]; cover.appendChild(prog);
      cover.appendChild(ctlBadges(sg));
      c.appendChild(cover);
      const bar = el('div', 'bar', sg.title);
      bar.appendChild(el('small', '', ['v' + sg.version, fmtSize(sg.size), sg.graphics ? sg.graphics.dimensions.toUpperCase() : '', sg.downloads + ' ' + t('downloads')].filter(Boolean).join(' · ')));
      const st = el('div', 'st-state');
      st.appendChild(el('span', 'st-pill' + (state === 'installed' ? ' inst' : state === 'update' ? ' upd' : ''), S.installing[sg.id] ? '…' : state === 'installed' ? '✓ ' + t('installed') : state === 'update' ? '↻ ' + t('update') : '↓ ' + t('download')));
      bar.appendChild(st);
      c.appendChild(bar);
      c._onFocus = () => setBg(sg.banner);
      grid.appendChild(c);
    });
    if (!S.focus || !document.body.contains(S.focus)) { S.focus = null; ensureFocus(); }
  }
  async function storeAction(sg, force) {
    const state = storeState(sg);
    if (state === 'installed' && !force) { const g = S.games.find((x) => x.id === sg.id); if (g) showGameInfo(g); return; }
    if (S.installing[sg.id]) return;
    S.installing[sg.id] = true; renderStore();
    const r = await window.fsapi.storeInstall(sg.id, force === true);
    delete S.installing[sg.id];
    if (r.ok) {
      S.games = r.games; rumble(0.3, 0.6, 200); sfx.open();
      notify(sg.icon || I.bag, state === 'update' ? t('updateReady') : t('installed'), sg.title + ' · v' + r.version + (r.scan === 'clean' ? ' · 🛡 ' + t('scanClean') : ''));
    } else if (r.error === 'threat') {
      scanWarning(sg.title, r.threats, () => storeAction(sg, true));
    } else notify(I.bag, t('rejected'), r.error || '');
    if (S.page === 'store') { const id = sg.id; renderStore(); const card = $('storeGrid').querySelector('[data-id="' + id + '"]'); if (card) setFocus(card, true); }
  }
  window.fsapi.onStoreProgress(({ id, p, phase }) => {
    const card = document.querySelector('#storeGrid [data-id="' + id + '"]'); if (!card) return;
    const pr = card.querySelector('.st-prog'); pr.hidden = false; pr.firstChild.style.width = Math.round(p * 100) + '%';
    if (phase === 'scan') { const pill = card.querySelector('.st-pill'); if (pill) pill.textContent = '🛡 ' + t('scanning'); }
  });
  function ctlBadges(g) {
    const ctl = el('span', 'ctl'); const c = g.controls || [], pl = g.platforms || ['desktop'];
    if (!c.length || c.includes('gamepad')) ctl.appendChild(svgEl(I.pad));
    
    if (c.includes('touch')) ctl.appendChild(el('b', '', '👆'));
    return ctl;
  }
  // Virenscanner hat etwas gefunden: warnen, aber der Nutzer entscheidet (Scanner können sich irren).
  function scanWarning(name, threats, proceed) {
    const d = $('dialog'); d.textContent = ''; d.hidden = false;
    const box = el('div', 'dlg'); box.appendChild(el('h2', '', '⚠ ' + t('scanThreat')));
    box.appendChild(el('p', '', name)); if (threats && threats.length) box.appendChild(el('p', 'code-sm', threats.join('\n')));
    box.appendChild(el('p', '', t('scanWrong')));
    const row = el('div', 'dlg-row');
    const no = btn('btn', t('back'), closeDialog, 'dlg'); no.dataset.default = '1'; row.appendChild(no);
    row.appendChild(btn('btn ghost', t('installAnyway'), () => { closeDialog(); proceed(); }, 'dlg'));
    box.appendChild(row); d.appendChild(box); S.focus = null; ensureFocus();
  }


  /* ---------- PC-Spiele: Steam, Epic, Minecraft, eigene .exe ---------- */
  /** Aktiven Mod anwenden: Hintergrundbild und Akzentfarbe (nur Daten, kein Code). */
  function applyMod(m) {
    const a = m && m.activeMod, bg = $('modBg'), root = document.documentElement;
    if (a && a.bgUrl) { bg.style.backgroundImage = 'url("' + a.bgUrl.replace(/"/g, '%22') + '")'; root.style.setProperty('--mod-dim', String(a.dim)); document.body.classList.add('has-modbg'); }
    else { bg.style.backgroundImage = ''; document.body.classList.remove('has-modbg'); }
    if (a && a.accent) root.style.setProperty('--accent', a.accent); else root.style.removeProperty('--accent');
  }
  /* ---------- PC-Streaming (Moonlight): Spiele laufen auf dem Spiele-PC und werden nach FreeStation übertragen ---------- */
  async function loadStream() {
    try { const st = await window.fsapi.mlStatus(); S.ml = st; if (!st.found || !st.host) { S.streamApps = []; return; } const r = await window.fsapi.mlList(); S.streamApps = r && r.ok ? r.apps : []; } catch (e) { S.streamApps = []; }
  }
  async function startStream(name) {
    notify(I.pad, t('streamStarting'), name); const r = await window.fsapi.mlStream(name);
    if (!r || !r.ok) notify(I.upload, t('streamFailed'), r && r.error === 'notFound' ? t('streamNoMl') : t('streamFailedInfo'));
  }
  /** Einrichtung: 1) Adresse des Spiele-PCs, 2) Koppeln (PIN am Spiele-PC eingeben), 3) Liste laden */
  async function streamSetup() {
    const st = await window.fsapi.mlStatus(); S.ml = st;
    const d = $('dialog'); d.textContent = ''; d.hidden = false;
    const box = el('div', 'dlg'); box.appendChild(el('h2', '', '📡 ' + t('streamSetup')));
    box.appendChild(el('p', '', t('streamSetupInfo')));
    if (!st.found) { box.appendChild(el('p', 'note', '⚠ ' + t('streamNoMl'))); }
    const f = el('div', 'acc-form'); const h = inputRow(f, 'mlHost', t('streamHost'), 'text', 'mlSave'); h.dataset.group = 'dlg'; h.dataset.default = '1'; h.value = st.host || ''; h.placeholder = '192.168.1.20';
    const msg = el('div', 'acc-err'); f.appendChild(msg);
    const save = btn('btn', t('streamConnect'), async () => {
      const r = await window.fsapi.mlHost(h.value); if (!r.ok) { msg.textContent = t('streamBadHost'); return; }
      msg.textContent = '…'; const l = await window.fsapi.mlList();
      if (l && l.ok) { S.streamApps = l.apps; closeDialog(); renderHome(); S.focus = null; ensureFocus(); notify(I.pad, t('streamSetup'), l.apps.length + ' ' + t('games')); return; }
      msg.textContent = t('streamPairNow');   // noch nicht gekoppelt: Koppeln anbieten
      pair.hidden = false;
    }, 'dlg'); save.id = 'mlSave';
    const pair = btn('btn ghost', t('streamPair'), async () => {
      msg.textContent = '…'; const r = await window.fsapi.mlPair();
      if (r && r.ok) { msg.textContent = t('streamPin') + ' ' + r.pin; window.fsapi.onMlPairDone(async (x) => { if (x.ok) { msg.textContent = '✓ ' + t('streamPaired'); await loadStream(); renderHome(); } }); }
      else msg.textContent = t('streamFailedInfo');
    }, 'dlg'); pair.hidden = true;
    f.appendChild(save); f.appendChild(pair); box.appendChild(f);
    box.appendChild(btn('btn ghost', t('back'), closeDialog, 'dlg'));
    d.appendChild(box); S.focus = null; ensureFocus();
  }
  /** Suche in den PC-Spielen (Eingabe mit Bildschirmtastatur am Controller) */
  function pcSearch() {
    const d = $('dialog'); d.textContent = ''; d.hidden = false;
    const box = el('div', 'dlg'); box.appendChild(el('h2', '', t('search')));
    const f = el('div', 'acc-form'); const q = inputRow(f, 'pcQ', t('search'), 'search', 'pcQGo'); q.dataset.group = 'dlg'; q.dataset.default = '1'; q.value = S.pcQ || '';
    const go = btn('btn', 'OK', () => { S.pcQ = q.value; closeDialog(); renderHome(); S.focus = null; ensureFocus(); }, 'dlg'); go.id = 'pcQGo';
    f.appendChild(go); box.appendChild(f); d.appendChild(box); S.focus = null; ensureFocus();
  }
  async function loadPc() { try { S.pcGames = await window.fsapi.pcGames(); } catch (e) { S.pcGames = []; } return S.pcGames; }
  async function launchPc(pg) {
    const r = await window.fsapi.pcLaunch(pg.id);
    if (r && r.ok) { sfx.open(); notify(I.play, pg.name, r.external ? t('startsOutside') : ''); }
    else notify(I.play, pg.name, t('notFound'));
  }
  async function pcAdded(r, retry) {
    if (!r || r.canceled) return;
    if (!r.ok && r.error === 'threat') { scanWarning(r.file || '', r.threats, () => retry(true)); return; }
    if (!r.ok) { notify(I.plus, t('rejected'), r.error || ''); return; }
    S.pcGames = r.games; S.tab = 'pc'; S.sel.pc = Math.max(1, S.pcGames.length); renderHome(); S.focus = null; ensureFocus();
    notify(I.plus, t('added'), r.scan === 'clean' ? '🛡 ' + t('scanClean') : r.scan === 'unavailable' ? t('scanNone') : '');
  }
  async function addPcGame(force, file) {
    if (!force) notify(I.plus, t('addPcGame'), '🛡 ' + t('scanning'));
    const r = await window.fsapi.pcAdd(force === true, file);
    pcAdded(r, (f) => addPcGame(f, r.file));
  }
  // Programm aus der Liste der installierten Programme wählen (Startmenü): Launcher und Spiele, die nicht automatisch erkannt wurden
  async function pickProgram() {
    const apps = await window.fsapi.pcApps().catch(() => []);
    const d = $('dialog'); d.textContent = ''; d.hidden = false;
    const box = el('div', 'dlg'); box.appendChild(el('h2', '', t('pickProgram')));
    const list = el('div', 'prog-list');
    if (!apps.length) list.appendChild(el('p', 'desc', t('pickProgramNone')));
    apps.forEach((a, i) => {
      const b = btn('row-opt', a.name, async () => { const r = await window.fsapi.pcAddLnk(a.id); closeDialog(); if (r && r.ok) { S.pcGames = r.games; S.tab = 'pc'; renderHome(); S.focus = null; ensureFocus(); notify(I.plus, t('added'), a.name); } }, 'dlg');
      if (i === 0) b.dataset.default = '1'; list.appendChild(b);
    });
    box.appendChild(list);
    const cl = btn('btn', t('cancel') || 'OK', () => closeDialog(), 'dlg'); if (!apps.length) cl.dataset.default = '1'; box.appendChild(cl);
    d.appendChild(box); S.focus = null; ensureFocus();
  }
  async function importPcFolder() {
    notify(I.plus, t('importFolder'), '…');
    const r = await window.fsapi.pcImport();
    if (!r || !r.ok) { if (r && r.error) notify(I.plus, t('rejected'), r.error); return; }
    addPcGame(false, r.file);
  }


  /* ---------- Benachrichtigungen und Anfragen ---------- */
  const inboxText = (v) => (v && typeof v === 'object' ? (v[S.lang] || v[String(S.lang).split('-')[0]] || v.en || '') : (v || ''));
  function inboxTitle(it) {
    if (it.kind === 'publish_request') return t('newRequest') + ': ' + inboxText(it.title);
    if (it.kind === 'request_approved') return t('requestApproved') + ': ' + inboxText(it.title);
    if (it.kind === 'request_rejected') return t('requestRejected') + ': ' + inboxText(it.title);
    if (it.kind === 'update') return t('updateReady') + ' · ' + inboxText(it.title);
    if (it.kind === 'appeal') return t('appealIn') + ': ' + inboxText(it.title);
    if (it.kind === 'review') return t('reviewIn');
    if (it.kind === 'dev_warn') return '⚠ ' + t('warnTitle');
    if (it.kind === 'dev_ban_days') return '⛔ ' + t('banDays').replace('{n}', it.body);
    if (it.kind === 'dev_ban_perm') return '⛔ ' + t('banPerm');
    if (it.kind === 'dev_ban_expired') return '✓ ' + t('banEnded');
    if (it.kind === 'dev_appeal_approved') return '✓ ' + t('appealApproved');
    if (it.kind === 'dev_appeal_declined') return '✕ ' + t('appealDeclined');
    return inboxText(it.title);
  }
  const inboxIcon = (it) => (it.kind === 'update' ? I.full : it.kind && it.kind.startsWith('dev_') ? I.power : it.kind === 'news' ? I.globe : it.kind === 'request_approved' ? I.cup : I.upload);
  function setBadge(n) { const b = $('inboxBadge'); if (!b) return; b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n || ''); }
  async function renderInbox() {
    $('inboxTitle').textContent = t('notifications');
    const ra = $('inboxReadAll'); ra.textContent = t('markAllRead'); ra._act = async () => { await window.fsapi.inboxRead('all'); renderInbox(); }; ra.dataset.group = 'head';
    const body = $('inboxBody'); body.textContent = '';
    const d = await window.fsapi.inbox(); setBadge(d.unread);
    if (!d.items.length) body.appendChild(el('p', 'inbox-empty', t('noNotifications')));
    d.items.forEach((it, i) => {
      const b = btn('inbox-item' + (it.read ? '' : ' unread'), null, async () => {
        if (!it.read) { await window.fsapi.inboxRead([it.id]); }
        if (it.kind === 'appeal' || it.kind === 'review') { S.setCat = 'requests'; showPage('settings'); }
        else if (it.kind && it.kind.startsWith('dev_')) { showPage('account'); }
        else if (it.kind === 'publish_request' || it.kind === 'request_approved' || it.kind === 'request_rejected') { S.reqFocus = it.ref || null; S.setCat = 'requests'; showPage('settings'); }
        else renderInbox();
      }, 'inbox');
      b.appendChild(el('i', 'u'));
      const col = el('div'); col.appendChild(el('b', '', inboxTitle(it))); const bt = (it.kind === 'dev_warn' ? t('warnText') : it.kind === 'dev_appeal_approved' ? t('appealApprovedText') : it.kind === 'dev_appeal_declined' ? (it.body || '') : (it.kind === 'dev_ban_days' || it.kind === 'dev_ban_perm' || it.kind === 'dev_ban_expired') ? '' : inboxText(it.body)); if (bt) col.appendChild(el('span', '', bt)); b.appendChild(col);
      b.appendChild(el('small', '', it.at ? new Date(it.at).toLocaleDateString(S.lang) : ''));
      if (i === 0) b.dataset.default = '1'; body.appendChild(b);
    });
    S.focus = null; ensureFocus();
  }
  window.fsapi.onInbox((d) => { setBadge(d.unread); (d.fresh || []).forEach((it) => notify(inboxIcon(it), inboxTitle(it), it.kind === 'dev_warn' ? t('warnText') : (it.kind && it.kind.startsWith('dev_') ? '' : inboxText(it.body)))); if (S.page === 'inbox') renderInbox(); });
  window.fsapi.inbox().then((d) => setBadge(d.unread)).catch(() => {});

  // Einstellungen → Anfragen: Spieler senden Spiele/Medien an den Admin (Lenny); Admins prüfen und geben frei oder lehnen ab.
  async function renderRequests(body) {
    if (!S.account) {
      body.appendChild(el('p', 'desc', t('requestsViaGithub')));
      const gh = btn('btn', '↗ ' + t('submitGame') + ' (GitHub)', () => window.fsapi.openIssue(), 'setbody'); gh.dataset.default = '1'; body.appendChild(gh);
      body.appendChild(el('p', 'note', t('adminSignIn') + ': ' + t('account') + ' →'));
      body.appendChild(btn('btn small ghost', t('adminSignIn'), () => showPage('account'), 'setbody')); return;
    }
    const box = el('div'); body.appendChild(box);
    const out = el('div');
    const sub = optRow(t('submitGame'), '+', async () => {
      out.textContent = '';
      const r = await window.fsapi.requestSubmit();
      if (!r || r.canceled) return;
      if (r.ok) { notify(I.upload, t('requestSent'), r.title + ' · v' + r.version); renderSetBody(); }
      else { const bad = el('div', 'result bad'); bad.appendChild(el('b', '', t('requestFailed'))); const ul = el('ul'); (r.errors || [r.error || '']).forEach((x) => ul.appendChild(el('li', '', x === 'tooBig' ? t('tooBig') : String(x)))); bad.appendChild(ul); out.appendChild(bad); }
    });
    sub.dataset.default = '1'; box.appendChild(sub); box.appendChild(out);
    const list = el('div'); box.appendChild(list); list.appendChild(el('p', 'desc', '…'));
    if (S.account.isAdmin) { // Einsprüche gegen Banns: prüfen, annehmen (Bann weg, unechte Punkte bleiben gelöscht) oder ablehnen (bleibt gebannt)
      const ap = await window.fsapi.appeals();
      if (ap && ap.ok && ap.items.length) {
        box.appendChild(el('h3', '', t('appealsAdmin') + ' · ' + ap.items.length));
        ap.items.forEach((x) => {
          const card = el('div', 'req-card'); const head = el('div', 'req-head'); head.appendChild(el('b', '', (x.name || 'Player') + ' · ' + x.device));
          head.appendChild(el('span', 'pill st-rejected', x.permanent ? t('banPerm') : t('banUntil').replace('{d}', new Date(x.until).toLocaleDateString(S.lang)))); card.appendChild(head);
          card.appendChild(el('div', 'req-note', '“' + x.text + '”'));
          card.appendChild(el('div', 'req-meta', (x.strikes || []).map((k) => k.kind + (k.detail ? ' (' + k.detail + ')' : '')).join(' · ') || x.reason || ''));
          const act = el('div', 'req-actions'); const why = el('input'); why.placeholder = t('reason'); why.className = 'f'; why.dataset.group = 'setbody';
          act.appendChild(btn('btn', '✓ ' + t('approve'), async () => { await window.fsapi.appealDecide(x.id, 'approve', why.value); renderSetBody(); }, 'setbody'));
          act.appendChild(btn('btn', '✕ ' + t('reject'), async () => { await window.fsapi.appealDecide(x.id, 'decline', why.value); renderSetBody(); }, 'setbody'));
          act.appendChild(why); card.appendChild(act); box.appendChild(card);
        });
      }
    }
    const r = await window.fsapi.requests();
    list.textContent = '';
    if (!r || !r.ok) { list.appendChild(el('p', 'desc', t('offline'))); return; }
    const intro = el('p', 'desc', r.admin ? t('requestsInfoAdmin') : t('requestsInfoUser')); box.insertBefore(intro, sub); ['rulesGames', 'rulesMedia', 'controllerOnlyNote'].forEach((k) => box.insertBefore(el('p', 'note', t(k)), sub));
    list.appendChild(el('h3', '', r.admin ? t('openRequests') : t('myRequests')));
    if (!r.items.length) list.appendChild(el('p', 'desc', t('noRequests')));
    r.items.forEach((x) => {
      const card = el('div', 'req-card');
      const head = el('div', 'req-head'); head.appendChild(el('b', '', x.title + ' · v' + x.version));
      head.appendChild(el('span', 'pill st-' + x.status, x.status === 'approved' ? t('stApproved') : x.status === 'rejected' ? t('stRejected') : t('stPending'))); card.appendChild(head);
      card.appendChild(el('div', 'req-meta', [x.category === 'media' ? t('media') : t('games'), x.author, x.size ? (x.size / 1024).toFixed(0) + ' kB' : '', new Date(x.at).toLocaleDateString(S.lang)].filter(Boolean).join(' · ')));
      if (x.status === 'rejected') card.appendChild(el('div', 'req-note bad', '✕ ' + t('reasonLabel') + ': ' + (x.note || '–')));
      if (x.status === 'approved') {
        card.appendChild(el('div', 'req-note ok', '✓ ' + t('stApproved') + (x.note ? ' · ' + x.note : '')));
        const act = el('div', 'req-actions'); act.appendChild(btn('btn', '🛍 ' + t('openInStore'), () => showPage('store'), 'setbody')); card.appendChild(act);
      }
      if (S.reqFocus && S.reqFocus === x.id) { card.classList.add('hl'); setTimeout(() => card.scrollIntoView({ block: 'center' }), 50); S.reqFocus = null; }
      if (r.admin && x.status === 'pending') {
        const act = el('div', 'req-actions'); const why = el('input'); why.placeholder = t('reason'); why.className = 'f'; why.dataset.group = 'setbody';
        const ok = btn('btn', '✓ ' + t('approve'), async () => { ok.textContent = t('approving'); const d = await window.fsapi.requestDecide(x.id, 'approve'); if (d && d.ok) notify(I.cup, t('published'), d.title + ' · v' + d.version); else notify(I.upload, t('requestFailed'), (d && (d.errors ? d.errors.join('; ') : d.error)) || ''); renderSetBody(); }, 'setbody');
        const no = btn('btn', '✕ ' + t('reject'), async () => { await window.fsapi.requestDecide(x.id, 'reject', why.value); renderSetBody(); }, 'setbody');
        const te = btn('btn', '🔍 ' + t('reviewTest'), async () => {
          te.textContent = '… ' + t('reviewScan'); const d = await window.fsapi.reviewTest(x.id);
          if (!d || !d.ok) { te.textContent = '🔍 ' + t('reviewTest'); return notify(I.upload, t('reviewTest'), d && d.error === 'threat' ? '🛡 ' + t('reviewThreat') + ': ' + (d.threats || []).join(', ') : d && d.errors ? d.errors.join('; ') : String(d && d.error || 'error')); }
          te.textContent = '🔍 ' + t('reviewTest'); S.games = d.games;
          const g = S.games.find((q) => q.id === d.id); notify(I.bag, '🛡 ' + (d.scan === 'clean' ? t('reviewClean') : t('reviewNoScan')), d.title + ' · v' + d.version);
          if (g) { S.reviewing = x.id; launch(g); }
        }, 'setbody');
        act.appendChild(te); act.appendChild(ok); act.appendChild(no); act.appendChild(why); card.appendChild(act);
      }
      list.appendChild(card);
    });
    ensureFocus();
  }

  /* ---------- Bildschirmtastatur (Controller, Touch) ---------- */
  // Layout nach Systemsprache: QWERTZ (Deutsch u. a.), AZERTY (Französisch), sonst QWERTY. In den Einstellungen änderbar.
  function oskLayout() {
    const set = S.settings.oskLayout || 'auto';
    if (set !== 'auto') return set;
    const l = (S.systemLocale || S.lang || 'en').toLowerCase();
    if (/^(de|cs|sk|hu|sl|hr|sq|sr-latn|lb|rm)\b/.test(l)) return 'qwertz';
    if (/^fr(?!-ca)|^nl-be|^br\b/.test(l)) return 'azerty';
    return 'qwerty';
  }
  const OSK_ROWS = {
    qwerty: ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
    qwertz: ['1234567890', 'qwertzuiop', 'asdfghjkl', 'yxcvbnm'],
    azerty: ['1234567890', 'azertyuiop', 'qsdfghjklm', 'wxcvbn'],
  };
  function wantsOsk() {
    const m = S.settings.inputMode || 'auto';
    return m === 'gamepad' || m === 'touch' || (m === 'auto' && (S.lastInput === 'gamepad' || S.lastInput === 'touch'));
  }
  function oskType(ch) {
    const i = S.osk && S.osk.target; if (!i) return;
    const a = i.selectionStart == null ? i.value.length : i.selectionStart, b = i.selectionEnd == null ? a : i.selectionEnd;
    if (ch === '\b') { if (a === b && a > 0) i.setRangeText('', a - 1, a, 'end'); else i.setRangeText('', a, b, 'end'); }
    else if (!i.maxLength || i.maxLength < 0 || i.value.length < i.maxLength) i.setRangeText(ch, a, b, 'end');
    i.dispatchEvent(new Event('input', { bubbles: true }));
    oskPreview();
  }
  function oskPreview() { const pv = $('osk').querySelector('.osk-prev'); const i = S.osk && S.osk.target; if (pv && i) pv.textContent = i.type === 'password' ? '•'.repeat(i.value.length) : i.value || ' '; }
  function openOsk(input) {
    S.osk = { target: input, shift: false, back: S.focus };
    renderOsk(); sfx.open();
  }
  function renderOsk() {
    const o = $('osk'); o.textContent = ''; o.hidden = false;
    const i = S.osk.target, sh = S.osk.shift;
    const lab = input => { const l = input.closest('label'); return l && l.firstChild ? l.firstChild.textContent : ''; };
    const head = el('div', 'osk-head'); head.appendChild(el('span', 'osk-label', lab(i))); head.appendChild(el('div', 'osk-prev')); o.appendChild(head);
    const kb = el('div', 'osk-keys');
    OSK_ROWS[oskLayout()].forEach((row, r) => {
      const line = el('div', 'osk-row');
      [...row].forEach((ch) => { const c = sh ? ch.toUpperCase() : ch; const k = btn('osk-k', c, () => { oskType(c); if (S.osk.shift === 1) { S.osk.shift = false; keepKey(c.toLowerCase()); } }, 'osk'); k.dataset.k = ch; if (r === 1 && ch === row[0]) k.dataset.default = '1'; line.appendChild(k); });
      if (r === 3) ['-', '_', '.', '@'].forEach((ch) => line.appendChild(btn('osk-k', ch, () => oskType(ch), 'osk')));
      kb.appendChild(line);
    });
    const last = el('div', 'osk-row');
    const shift = btn('osk-k wide' + (sh ? ' on' : ''), '⇧', () => { S.osk.shift = S.osk.shift ? false : 1; keepKey('shift'); }, 'osk'); shift.dataset.k = 'shift';
    last.appendChild(shift);
    last.appendChild(btn('osk-k space', t('space'), () => oskType(' '), 'osk'));
    last.appendChild(btn('osk-k wide', '⌫', () => oskType('\b'), 'osk'));
    last.appendChild(btn('osk-k wide', '⇥', () => { const tgt = S.osk.target; closeOsk(true); setFocus(tgt, true); S.oskClosed = 0; move(0, 1); }, 'osk'));
    const ok = btn('osk-k wide ok', '✓', () => { const tgt = S.osk.target; closeOsk(true); if (tgt._submit) { tgt._submit(); return; } const sub = tgt.dataset.submit && document.getElementById(tgt.dataset.submit); if (sub) { setFocus(sub, true); sub._act(); } else { setFocus(tgt, true); move(0, 1); } }, 'osk');
    last.appendChild(ok);
    kb.appendChild(last); o.appendChild(kb);
    const hint = el('div', 'osk-hint', glyph('a') + ' ' + t('select') + ' · ' + glyph('b') + ' ' + t('back') + ' · X ⌫ · Y ⇧'); o.appendChild(hint);
    oskPreview(); S.focus = null; ensureFocus();
  }
  function keepKey(k) { renderOsk(); const b = $('osk').querySelector('[data-k="' + k + '"]'); if (b) setFocus(b, true); }
  function closeOsk(silent) {
    if ($('osk').hidden) return;
    const back = S.osk && S.osk.target; S.oskClosed = Date.now(); $('osk').hidden = true; $('osk').textContent = ''; S.osk = null; S.focus = null;
    if (S.inApp) { if (S.barMode && back === $('abUrl')) setFocus(back, true); else { S.barMode = false; $('appbar').classList.remove('bar-mode'); window.fsapi.mediaVisible(true); } if (!silent) sfx.back(); return; }
    if (back && document.body.contains(back)) setFocus(back, true); else ensureFocus();
    if (!silent) sfx.back();
  }
  window.addEventListener('pointerdown', (e) => { S.lastInput = e.pointerType === 'touch' ? 'touch' : 'mouse'; }, true);


  /* ---------- Einstellungen: Fernseher, Netzwerk, Über ---------- */
  function keepSet(k) { const b = $('setBody').querySelector('[data-k="' + k + '"]'); if (b) setFocus(b, true); else refocus(); }
  function applyTv() {
    window.fsapi.setZoom(S.settings.tvMode ? 1.2 : 1);
    document.documentElement.classList.toggle('tv', !!S.settings.tvMode);
    document.documentElement.style.setProperty('--overscan', String(S.settings.overscan || 0));
  }
  async function renderTvSettings(body) {
    body.appendChild(toggleRow('📺 ' + t('tvBig'), !!S.settings.tvMode, async () => { await saveSettings({ tvMode: !S.settings.tvMode }); applyTv(); renderSetBody(); refocus(); }));
    body.appendChild(el('p', 'note', t('overscan')));
    const os = el('div', 'row-split');
    [0, 2, 4, 6].forEach((v) => { const b = btn('chip' + ((S.settings.overscan || 0) === v ? ' on' : ''), v + ' %', async () => { await saveSettings({ overscan: v }); applyTv(); renderSetBody(); keepSet('os' + v); }, 'setbody'); b.dataset.k = 'os' + v; os.appendChild(b); });
    body.appendChild(os);
    body.appendChild(el('p', 'note', '🔌 HDMI · ' + t('hdmi')));
    const hd = el('div', 'row-split');
    [['external', t('onlyTv')], ['clone', t('duplicate')], ['extend', t('extend')], ['internal', t('onlyPc')]].forEach(([m, label]) => hd.appendChild(btn('chip', label, () => window.fsapi.project(m), 'setbody')));
    body.appendChild(hd);
    body.appendChild(el('p', 'note', '📡 ' + t('wireless')));
    body.appendChild(optRow(t('castOpen') + '  (Windows + K)', '↗', () => window.fsapi.openSettings('cast')));
    const ds = await window.fsapi.displays();
    if (S.setCat !== 'tv') return;
    if (ds && ds.length > 1) {
      body.appendChild(el('p', 'note', t('moveHere')));
      ds.forEach((d) => body.appendChild(optRow(t('screen') + ' ' + d.index + (d.label ? ' · ' + d.label : '') + ' · ' + d.width + '×' + d.height + (d.internal ? '' : ' 📺'), d.current ? '✓' : '›', async () => { await window.fsapi.moveDisplay(d.id); }, d.current ? 'chosen' : '')));
    }
    // Handy als Fernbedienung
    body.appendChild(el('p', 'note', '📱 ' + t('phoneRemote')));
    const ri = await window.fsapi.remoteInfo();
    if (S.setCat !== 'tv') return;
    body.appendChild(toggleRow(t('phoneRemote'), ri.on, async () => { await window.fsapi.remoteToggle(!ri.on); renderSetBody(); refocus(); }));
    if (ri.on) {
      const box = el('div', 'remote-box');
      box.appendChild(el('p', '', t('remoteInfo')));
      (ri.urls.length ? ri.urls : ['http://<PC>:' + ri.port]).forEach((u) => box.appendChild(el('div', 'remote-url', u)));
      box.appendChild(el('div', 'code-big', ri.code.replace(/(\d{3})(\d{3})/, '$1 $2')));
      body.appendChild(box);
    }
    body.appendChild(optRow(guideTitle('tv'), '›', () => openGuide('tv')));
  }
  async function renderNetSettings(body) {
    const st = el('p', 'note', '…'); body.appendChild(st);
    const list = el('div'); list.style.cssText = 'display:flex;flex-direction:column;gap:8px';
    const scanBtn = optRow('📶 ' + t('scanWifi'), '↻', () => scanNets(), '');
    body.appendChild(scanBtn); body.appendChild(list);
    body.appendChild(el('p', 'note', '🔵 Bluetooth'));
    body.appendChild(optRow(t('pairController'), '↗', () => openGuide('pair')));
    body.appendChild(optRow('Windows · ' + t('wifi'), '↗', () => window.fsapi.openSettings('wifi')));
    async function scanNets() {
      list.textContent = ''; list.appendChild(el('p', 'note', '…'));
      const r = await window.fsapi.wifiList(); list.textContent = '';
      if (!r.ok) { list.appendChild(el('p', 'note', r.error === 'windows_only' ? 'Windows' : t('notFound'))); return; }
      r.networks.forEach((n) => list.appendChild(optRow((n.secure ? '🔒 ' : '') + n.ssid, n.signal + ' %', () => connectNet(n))));
    }
    const s = await window.fsapi.wifiStatus();
    st.textContent = (s && s.ssid ? '✓ ' + t('connected') + ': ' + s.ssid : (navigator.onLine ? '✓ ' + t('online') : '✕ ' + t('offline')));
    if (S.platform === 'win32') scanNets();
  }
  function connectNet(n) {
    const go = async (pw) => { notify(I.globe, n.ssid, '…'); const r = await window.fsapi.wifiConnect(n.ssid, pw); notify(I.globe, n.ssid, r.ok ? '✓ ' + t('connected') : '✕ ' + (r.error || '')); if (r.ok) { closeDialog(); S.storeGames = null; loadStore(); } return r.ok ? null : t('loginError'); };
    if (!n.secure) { go(''); return; }
    const d = $('dialog'); d.textContent = ''; d.hidden = false;
    const box = el('div', 'dlg'); box.appendChild(el('h2', '', '🔒 ' + n.ssid));
    const f = el('div', 'acc-form'); const pw = inputRow(f, 'wifiPw', t('password'), 'password', 'wifiGo'); pw.dataset.group = 'dlg'; pw.dataset.default = '1';
    const err = el('div', 'acc-err'); f.appendChild(err);
    const ok = btn('btn', t('connect'), async () => { err.textContent = '…'; const e = await go(pw.value); if (e) err.textContent = e; }, 'dlg'); ok.id = 'wifiGo';
    f.appendChild(ok); box.appendChild(f); d.appendChild(box); S.focus = null; ensureFocus();
  }
  async function renderAbout(body) {
    const kv = el('dl', 'kv');
    [['FreeStation', S.version], [t('impressum'), 'Lennard Pahl'], ['E-Mail', 'lenny.to.p@proton.me']].forEach(([k, v]) => { kv.appendChild(el('dt', '', k)); kv.appendChild(el('dd', '', v)); });
    body.appendChild(kv);
    // Lizenzen der Spiele
    body.appendChild(el('h3', 'legal-h', t('gamesLicenses')));
    const gl = el('div', 'legal'); 
    S.games.forEach((g) => gl.appendChild(el('p', 'legal-row', g.title + '  ·  ' + g.author + '  ·  ' + (g.license || '?') + '  ·  v' + g.version)));
    (S.storeGames || []).filter((sg) => !S.games.some((g) => g.id === sg.id)).forEach((sg) => gl.appendChild(el('p', 'legal-row', sg.title + '  ·  ' + sg.author + '  ·  ' + (sg.license || '?') + '  (' + t('store') + ')')));
    body.appendChild(gl);
    const md = await window.fsapi.legal();
    if (S.setCat !== 'about') return;
    const doc = el('div', 'legal');
    md.split(/\r?\n/).forEach((line) => {
      const clean = (x) => x.replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
      if (/^#\s/.test(line)) doc.appendChild(el('h3', '', clean(line.slice(2))));
      else if (/^\|[-| ]+\|$/.test(line)) return;
      else if (/^\|/.test(line)) doc.appendChild(el('p', 'legal-row', line.split('|').slice(1, -1).map((c) => clean(c.trim())).join('  ·  ')));
      else if (/^---/.test(line)) doc.appendChild(el('hr'));
      else if (/^- /.test(line)) doc.appendChild(el('p', 'legal-li', '• ' + clean(line.slice(2))));
      else if (line.trim()) doc.appendChild(el('p', '', clean(line)));
    });
    // Mit dem Controller durchblättern: jede Überschrift ist ein Halt.
    [...doc.querySelectorAll('h3')].forEach((h) => { h.classList.add('f'); h.dataset.group = 'setbody'; h.tabIndex = -1; });
    body.appendChild(doc);
  }

  /* ---------- Anleitungen (Controller, Tastatur, Touch, Koppeln, TV, Spiele veröffentlichen, FreeStation als Konsole) ---------- */
  const GUIDE_IDS = ['pad', 'touch', 'pair', 'tv', 'publish', 'os'];
  function gtext(id) { const G = S.guides || {}; const l = G[S.lang] || G[S.lang.split('-')[0]] || G.en || {}; return l[id] || (G.en || {})[id] || { title: id, steps: [] }; }
  function guideTitle(id) { return gtext(id).title; }
  function openGuide(id) {
    const g = gtext(id);
    const d = $('dialog'); d.textContent = ''; d.hidden = false;
    const box = el('div', 'dlg guide'); box.appendChild(el('h2', '', g.title));
    const ol = el('ol', 'guide-steps');
    g.steps.forEach((x) => { const li = el('li', 'f', padText(x)); li.dataset.group = 'dlg'; li.tabIndex = -1; ol.appendChild(li); });
    box.appendChild(ol);
    if (id === 'pair') box.appendChild(btn('btn', 'Bluetooth ↗', () => window.fsapi.openSettings('bluetooth'), 'dlg'));
    if (id === 'tv') box.appendChild(btn('btn', t('castOpen') + ' ↗', () => window.fsapi.openSettings('cast'), 'dlg'));
    const ok = btn('btn', 'OK', closeDialog, 'dlg'); ok.dataset.default = '1'; ok.style.alignSelf = 'flex-end'; box.appendChild(ok);
    d.appendChild(box); S.focus = null; ensureFocus();
  }

  /* ---------- Ton-Ausgabe: Lautsprecher wählen (z. B. Kopfhörer am PlayStation-Controller) ---------- */
  async function listOutputs() {
    try { return (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput' && d.deviceId !== 'default' && d.deviceId !== 'communications' && d.label); } catch (e) { return []; }
  }
  // "auto": Lautsprecher/Kopfhörer am PlayStation-Controller, wenn verbunden, sonst der normale Windows-Lautsprecher.
  const PAD_AUDIO = /wireless controller|dualsense|dualshock|ps5 controller|ps4 controller/i;
  S.autoSink = '';
  async function refreshAutoSink() { const devs = await listOutputs(); const d = devs.find((x) => PAD_AUDIO.test(x.label)); const nv = d ? d.label : ''; if (nv !== S.autoSink) { S.autoSink = nv; applySink(); if (nv) notify(I.pad, t('sound'), '🎮 ' + nv); } }
  function sinkLabel() { const v = S.settings.audioOut == null ? 'auto' : S.settings.audioOut; return v === 'auto' ? S.autoSink : v; }
  try { navigator.mediaDevices.addEventListener('devicechange', refreshAutoSink); } catch (e) { /* alt */ }
  setTimeout(refreshAutoSink, 1500);
  async function applySink() {
    if (!ac || !ac.setSinkId) return;
    const want = sinkLabel();
    try { if (!want) { await ac.setSinkId(''); return; } const d = (await listOutputs()).find((x) => x.label === want); if (d) await ac.setSinkId(d.deviceId); } catch (e) { /* Gerät weg: Standard bleibt */ }
  }



  /* ---------- Updates für FreeStation ---------- */
  function showUpdateButton(v) {
    S.update.ready = v;
    const b = $('btnUpdate'); b.hidden = false; $('btnUpdateText').textContent = t('restartNow');
    b._act = () => window.fsapi.updateRestart(); b.dataset.group = 'top';
    notify(I.full.replace('M4 4h6', 'M4 4h6'), t('updateReady'), 'FreeStation ' + v + ' · ' + t('restartNow'));
  }
  window.fsapi.onUpdateReady(showUpdateButton);

  /* ---------- 3D-Hintergrund (WebGPU): schwebende Würfel in FreeStation-Farben ---------- */
  async function start3D() {
    if (!window.FSGPU || !FSGPU.available()) return;
    let R; try { R = await FSGPU.create3D($('gl3d')); } catch (e) { return; }
    const cols = ['#ff8a1f', '#8b5cf6', '#3ddc84', '#2a2a36', '#3a3a48', '#f5f5f7'];
    const cubes = [];
    for (let i = 0; i < 46; i++) {
      const a = i * 2.399, r = 6 + (i % 7) * 2.2;
      cubes.push({ x: Math.cos(a) * r, y: -4 + ((i * 37) % 11), z: -10 - Math.sin(a) * r * 0.8 - (i % 5) * 3, s: 0.35 + ((i * 13) % 9) / 9 * 1.1,
        c: cols[i % 3 === 0 ? (i % 9 === 0 ? 0 : i % 6 === 0 ? 1 : 2) : 3 + (i % 3)], sp: 0.2 + (i % 5) * 0.07, ph: i * 1.3 });
    }
    let last = 0, fx = 0, fy = 0;
    function frame(ts) {
      requestAnimationFrame(frame);
      if (S.inGame || ts - last < (reduceMotion ? 1e9 : 33)) return; last = ts;
      const time = reduceMotion ? 0 : ts / 1000;
      const f = S.focus ? S.focus.getBoundingClientRect() : null;
      if (f) { fx += (((f.left + f.width / 2) / innerWidth - 0.5) - fx) * 0.05; fy += (((f.top + f.height / 2) / innerHeight - 0.5) - fy) * 0.05; }
      R.begin({ eye: [Math.sin(time * 0.05) * 3 + fx * 2.5, 1.5 - fy * 1.5, 12], target: [0, 0, -14], fov: 55, bg: '#0b0b0f', fog: [14, 46], light: [-0.3, 1, 0.6] });
      for (const c of cubes) R.cube(c.x, c.y + Math.sin(time * c.sp + c.ph) * 0.7, c.z, c.s, c.s, c.s, c.c, c.c === '#f5f5f7' ? 0.05 : 0.15, time * c.sp + c.ph);
      R.end();
    }
    requestAnimationFrame(frame);
  }


  /* ---------- Medien-Apps: YouTube (startet wie ein Spiel) und Browser (jede Website, mit Controller) ---------- */
  const YT_SVG = '<svg viewBox="0 0 28 20" aria-label="YouTube"><path d="M27.4 3.1A3.5 3.5 0 0 0 25 .6C22.8 0 14 0 14 0S5.2 0 3 .6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9A3.5 3.5 0 0 0 3 19.4C5.2 20 14 20 14 20s8.8 0 11-.6a3.5 3.5 0 0 0 2.4-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9z" fill="#f00"/><path d="M11.2 14.3 18.5 10l-7.3-4.3z" fill="#fff"/></svg>';
  const WEB_SVG = '<svg viewBox="0 0 24 24" aria-label="Browser"><circle cx="12" cy="12" r="10" fill="#1a73e8"/><path d="M2 12h20M12 2c3 3.2 3 16.8 0 20M12 2c-3 3.2-3 16.8 0 20M4.5 6.5h15M4.5 17.5h15" stroke="#fff" stroke-width="1.4" fill="none"/></svg>';
  const MEDIA = [
    { id: 'youtube', name: 'YouTube', svg: YT_SVG, bg: '#0f0f0f', tv: true, category: 'media' },
    { id: 'browser', name: null, svg: WEB_SVG, bg: 'linear-gradient(135deg,#16233a,#0d1420)', category: 'media' },
  ];
  function mediaName(m) { return m.name || t('browser'); }
  S.mediaState = {}; S.barMode = false;
  async function openMedia(m) {
    if (S.inApp) return;
    closeQuick(true); if (S.inGame) quitGame();
    // Startbild wie bei einem Spiel, dann die App im Vollbild.
    $('launchImg').src = 'data:image/svg+xml;utf8,' + encodeURIComponent(m.svg.replace(/^<svg /, '<svg xmlns="http://www.w3.org/2000/svg" ')); $('launch').hidden = false; sfx.open(); rumble(0.2, 0.4, 120);
    await new Promise((r) => setTimeout(r, 750));
    const r = await window.fsapi.mediaOpen(m.id);
    $('launch').hidden = true;
    if (!r || !r.ok) return;
    S.inApp = m; S.barMode = false; S.appStart = Date.now();
    const isWeb = m.id === 'browser';
    $('appbar').hidden = !isWeb; $('abName').textContent = mediaName(m); $('abUrl').hidden = !isWeb;
    $('abHint').textContent = isWeb ? 'Y ' + t('address') + ' · X ' + t('typeText') + ' · ' + glyph('b') + ' ' + t('back') : '';
    window.fsapi.gameOpen(true, null);
    const st = S.settings.stats || (S.settings.stats = {}); const k = 'media-' + m.id; st[k] = Object.assign({}, st[k], { last: Date.now() });
  }
  function cleanupMedia() {
    S.inApp = null; S.barMode = false; $('appbar').hidden = true; $('appbar').classList.remove('bar-mode');
    closeOsk(true); window.fsapi.gameOpen(false, null); window.focus(); closeQuick(true); S.focus = null; ensureFocus();
  }
  async function closeMedia() {
    if (!S.inApp) return;
    const m = S.inApp; cleanupMedia(); await window.fsapi.mediaClose(); sfx.back();
    if (S.page === 'home') { S.tab = 'media'; renderHome(); const i = items().findIndex((x) => x.kind === 'media' && x.m.id === m.id); if (i >= 0) { S.sel.media = i; select(i); setFocus($('shelf').children[i], true); } }
  }
  // Leiste oben (nur Browser): mit Controller erreichbar (Y), Pfeile wählen, A drückt, B zurück zur Seite.
  function enterBar() { if (!S.inApp || S.inApp.id !== 'browser') return; S.barMode = true; $('appbar').classList.add('bar-mode'); S.focus = null; setFocus($('abUrl'), true); }
  function exitBar() { S.barMode = false; $('appbar').classList.remove('bar-mode'); if (S.focus) S.focus.classList.remove('focused'); S.focus = null; window.fsapi.mediaVisible(true); window.fsapi.mediaNav('focus'); }
  document.querySelectorAll('#appbar [data-nav]').forEach((b) => { b.classList.add('f'); b.dataset.group = 'bar'; b._act = () => window.fsapi.mediaNav(b.dataset.nav); b.addEventListener('click', () => window.fsapi.mediaNav(b.dataset.nav)); });
  $('abClose').classList.add('f'); $('abClose').dataset.group = 'bar'; $('abClose')._act = closeMedia; $('abClose').addEventListener('click', closeMedia);
  $('abUrl').classList.add('f'); $('abUrl').dataset.group = 'bar';
  $('abUrl')._act = () => { window.fsapi.mediaVisible(false); $('abUrl').select(); openOsk($('abUrl')); };
  $('abUrl')._submit = () => { window.fsapi.mediaNav('go', $('abUrl').value); exitBar(); };
  $('abUrl').addEventListener('keydown', (e) => { if (e.key === 'Enter') { window.fsapi.mediaNav('go', $('abUrl').value); $('abUrl').blur(); exitBar(); } e.stopPropagation(); });
  // Unsichtbares Feld für Text, der in die Website geschrieben wird (X: Bildschirmtastatur).
  const pageType = el('input', 'inp'); pageType.id = 'pageType'; pageType.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
  pageType._submit = () => { window.fsapi.mediaText(pageType.value); pageType.value = ''; };
  document.body.appendChild(pageType);
  function typeIntoPage() { window.fsapi.mediaVisible(false); pageType.value = ''; openOsk(pageType); }
  window.fsapi.onMediaState((st) => {
    S.mediaState = st || {};
    // Die App hat sich selbst geschlossen (z. B. B auf der Startseite von YouTube): alles sauber aufräumen, keine Leiste bleibt stehen.
    if (!st.open) { if (S.inApp) { cleanupMedia(); sfx.back(); } return; }
    if (document.activeElement !== $('abUrl') && $('osk').hidden) $('abUrl').value = st.url || '';
    $('appbar').querySelector('[data-nav="back"]').disabled = !st.canBack;
    $('appbar').querySelector('[data-nav="forward"]').disabled = !st.canForward;
  });
  // Controller im Browser: linker Stick = Mauszeiger, A = Klick, rechter Stick = Scrollen, Steuerkreuz = Pfeiltasten,
  // B = zurück (auf der ersten Seite: Browser schließen), L1/R1 = zurück/vor, Y = Adressleiste, X = Text tippen.
  let lastPadT = 0;
  function browserPad(p, b, edge, now) {
    const dt = Math.min(0.05, (now - (lastPadT || now)) / 1000); lastPadT = now;
    const dz = (v) => (Math.abs(v) < 0.15 ? 0 : Math.sign(v) * Math.pow((Math.abs(v) - 0.15) / 0.85, 1.6));
    const lx = dz(p.axes[0] || 0), ly = dz(p.axes[1] || 0), rx = dz(p.axes[2] || 0), ry = dz(p.axes[3] || 0);
    if (lx || ly) window.fsapi.mediaPointer(lx * 1100 * dt, ly * 1100 * dt);
    if (rx || ry) window.fsapi.mediaScroll(rx * 1400 * dt, ry * 1400 * dt);
    const dirs = { Left: b(14), Right: b(15), Up: b(12), Down: b(13) };
    for (const d of Object.keys(dirs)) {
      if (!dirs[d]) { held['w' + d] = 0; continue; }
      if (!held['w' + d]) { held['w' + d] = now + 380; window.fsapi.mediaKey(d); } else if (now >= held['w' + d]) { held['w' + d] = now + 90; window.fsapi.mediaKey(d); }
    }
    edge(0, () => { window.fsapi.mediaClick('left'); rumble(0, 0.15, 25, true); });
    edge(1, () => { if (S.mediaState.canBack) window.fsapi.mediaNav('back'); else closeMedia(); });
    edge(2, typeIntoPage);
    edge(3, enterBar);
    edge(4, () => window.fsapi.mediaNav('back'));
    edge(5, () => window.fsapi.mediaNav('forward'));
  }

  /* ---------- Spieloptionen: Vibration, Online, Auto-Speichern ---------- */
  function gameOpt(id, k) { return ((S.settings.gameOpts || {})[id] || {})[k]; }
  function openGameOptions(g) {
    const d = $('dialog'); d.textContent = ''; d.hidden = false;
    const box = el('div', 'dlg'); box.appendChild(el('h2', '', g.title + ' · ' + t('gameOptions')));
    const opt = (k, label) => {
      const on = gameOpt(g.id, k) !== false;
      const r = btn('row-opt' + (on ? ' on' : ''), null, async () => {
        S.settings.gameOpts = await window.fsapi.gameOpts(g.id, { [k]: !on }); openGameOptions(g);
        const again = $('dialog').querySelector('[data-k="' + k + '"]'); if (again) setFocus(again, true);
        if (k === 'vibration' && !on) rumble(0.4, 0.6, 180);
      }, 'dlg');
      r.dataset.k = k; r.appendChild(el('span', '', label)); r.appendChild(el('i', 'sw')); return r;
    };
    box.appendChild(opt('vibration', t('vibration')));
    box.appendChild(opt('online', t('online') + ' · ' + t('leaderboard')));
    box.appendChild(opt('autosave', t('autosave') + (S.account ? ' · ' + t('cloudSave') : '')));
    const lib = btn('row-opt', null, () => { closeDialog(); showPage('library'); }, 'dlg'); lib.appendChild(el('span', '', t('library'))); lib.appendChild(el('span', 'val', '›')); box.appendChild(lib);
    const ok = btn('btn', 'OK', closeDialog, 'dlg'); ok.style.alignSelf = 'flex-end'; box.appendChild(ok);
    d.appendChild(box); S.focus = null; ensureFocus();
  }
  function closeDialog() { S.dialogLocked = false; $('dialog').hidden = true; $('dialog').textContent = ''; S.focus = null; ensureFocus(); }

  /* ---------- Rangliste ---------- */
  const lbCache = {};
  function leaderboardCard(g) {
    const box = el('div', 'lb');
    const profName = (S.settings.profile && S.settings.profile.name) || t('guest');
    box.appendChild(el('p', '', '…'));
    // Weltrangliste (selten vom Server geholt, 6 Stunden zwischengespeichert, ohne Konto) und die besten Punkte dieses PCs
    Promise.all([window.fsapi.lbTop(g.id).catch(() => ({ ok: false })), window.fsapi.localScores(g.id)]).then(([w, l]) => {
      box.textContent = '';
      if (w && w.ok && w.top && w.top.length) {
        box.appendChild(el('p', 'acc-note', '🌍 ' + t('worldTop')));
        w.top.slice(0, 5).forEach((row) => { const d = el('div', 'lb-row'); d.appendChild(el('b', '', String(row.rank))); d.appendChild(el('span', '', row.name)); d.appendChild(el('i', '', String(row.score))); box.appendChild(d); });
      }
      box.appendChild(el('p', 'acc-note', '🖥 ' + t('thisPc')));
      if (!l.length) box.appendChild(el('p', '', '–'));
      l.slice(0, 3).forEach((row, i) => { const d = el('div', 'lb-row'); d.appendChild(el('b', '', String(i + 1))); d.appendChild(el('span', '', profName)); d.appendChild(el('i', '', String(row.score))); box.appendChild(d); });
    });
    return box;
  }

  /* ---------- Konto: Benutzername, Name, Passwort (ohne E-Mail) ---------- */
  S.account = null; S.presence = null; S.accTab = 'login';
  async function refreshAccount() { const a = await window.fsapi.accountInfo(); S.account = a.account; S.presence = a.presence; S.cloudInfo = a; updateAvatar(); return a; }
  function updateAvatar() { $('btnQuick').title = S.account ? S.account.displayName : t('guest'); }
  function errText(code) { return code === 'wrong_login' ? t('loginError') : code === 'username_taken' ? t('taken') : /bad_/.test(code) ? t('usernameRule') : code === 'too_many_attempts' ? '⏳ ' + t('tooMany') : code === 'wrong_code' ? t('wrongCode') : code === 'bad_password' ? t('pwRule') : t('offline'); }
  function inputRow(form, id, label, type, submit) {
    const l = el('label'); l.appendChild(el('span', '', label));
    const i = el('input', 'inp f'); i.id = id; i.type = type; i.autocomplete = 'off'; i.spellcheck = false; i.dataset.group = 'acc'; if (submit) i.dataset.submit = submit;
    i._act = () => { i.focus(); if (wantsOsk()) openOsk(i); }; l.appendChild(i); form.appendChild(l); return i;
  }
  async function renderAccount() {
    $('accTitle').textContent = t('account');
    const b = $('accBody'); b.textContent = '';
    await refreshAccount();
    if (S.settings.ban || (S.settings.appeal && S.settings.appeal.status === 'pending')) { const st = await window.fsapi.banStatus().catch(() => null); if (st) { S.settings.ban = st.ban; S.settings.appeal = st.appeal; } }
    // Lokales Profil: alles läuft auf diesem PC (Name, Spielstände, Erfolge, beste Punkte). Ein Online-Konto ist freiwillig.
    const profName = (S.settings.profile && S.settings.profile.name) || '';
    const lp = el('div', 'acc-card'); lp.appendChild(el('div', 'acc-ava', (profName || t('guest')).charAt(0).toUpperCase()));
    const li = el('div'); li.appendChild(el('div', 'acc-name', profName || t('guest'))); li.appendChild(el('div', 'acc-sub', '🖥 ' + t('localProfile'))); lp.appendChild(li); b.appendChild(lp);
    const pf = el('div', 'acc-form'); const pn = inputRow(pf, 'profName', t('displayName'), 'text'); pn.value = profName; pn.maxLength = 24;
    const ps = btn('btn small', t('saveName'), async () => { await window.fsapi.profileSet(pn.value); const fresh = await window.fsapi.boot(); S.settings = fresh.settings; notify(I.home, t('localProfile'), pn.value || t('guest')); renderAccount(); }, 'acc'); ps.style.justifySelf = 'start'; pf.appendChild(ps);
    pf.appendChild(el('div', 'acc-note', t('localProfileInfo'))); b.appendChild(pf);
    // Gebannt? Hinweis, Einspruchstext an den Admin und Stand des Einspruchs
    const ban = S.settings.ban, appeal = S.settings.appeal;
    if (ban && ban.on) {
      const bx = el('div', 'result bad'); bx.appendChild(el('b', '', '⛔ ' + (ban.permanent ? t('banPerm') : t('banUntil').replace('{d}', new Date(ban.until).toLocaleString(S.lang)))));
      bx.appendChild(el('p', '', t('banText'))); b.appendChild(bx);
      if (appeal && appeal.status === 'pending') b.appendChild(el('p', 'note', '⏳ ' + t('appealPending')));
      else {
        if (appeal && appeal.status === 'declined') b.appendChild(el('p', 'note', '✕ ' + t('appealDeclined') + (appeal.note ? ': ' + appeal.note : '')));
        const af = el('div', 'acc-form'); const at = inputRow(af, 'appealText', t('appealLabel'), 'text'); at.maxLength = 600;
        const as = btn('btn small', t('appealSend'), async () => { const r = await window.fsapi.appealSend(at.value); if (r.ok) { notify(I.upload, t('appealSent'), ''); const st = await window.fsapi.banStatus(); S.settings.ban = st.ban; S.settings.appeal = st.appeal; renderAccount(); } else notify(I.upload, t('requestFailed'), r.error === 'too_short' ? t('appealShort') : r.error === 'wait' ? t('appealWait') : String(r.error || '')); }, 'acc'); as.style.justifySelf = 'start'; af.appendChild(as);
        af.appendChild(el('div', 'acc-note', t('appealInfo'))); b.appendChild(af);
      }
    }
    if (S.settings.integrity === 'modified') {
      const w = el('div', 'result bad'); w.appendChild(el('b', '', '⚠ ' + t('tamperTitle'))); w.appendChild(el('p', '', t('tamperText'))); b.appendChild(w);
      b.appendChild(optRow(t('tamperReset'), '↺', async () => { const r = await window.fsapi.integrityReset(); S.settings = r.settings; notify(I.power, t('tamperReset'), ''); renderAccount(); }));
    }
    // Cloud-Sync (freiwillig): derselbe Fortschritt auf jedem Gerät, ohne Datei und ohne Passwort. Der Server sieht nur verschlüsselte Daten.
    {
      const cs = await window.fsapi.csStatus();
      b.appendChild(el('h3', '', '☁ ' + t('csTitle')));
      b.appendChild(el('p', 'note', t('csInfo')));
      const errs = { bad_code: t('csBadCode'), not_found: t('csNotFound'), tampered: t('csTampered'), already: t('csAlready'), network: t('offline'), paused: t('offline') };
      if (cs.linked) {
        b.appendChild(el('p', 'note', '✓ ' + t('csOn') + (cs.at ? ' · ' + t('lastSync') + ': ' + new Date(cs.at).toLocaleString(S.lang) : '')));
        const now = btn('row-opt', null, async () => { now.lastChild.textContent = '…'; const r = await window.fsapi.csNow(); if (r.settings) S.settings = r.settings; notify(I.upload, t('csTitle'), r.ok ? t('csDone') : (errs[r.error] || String(r.error || ''))); renderAccount(); }, 'acc');
        now.appendChild(el('span', '', t('syncNow'))); now.appendChild(el('span', 'val', '↻')); b.appendChild(now);
        const sc = btn('row-opt', null, async () => { const r = await window.fsapi.csCode(); if (r.ok) showRecoveryCode('', r.code, renderAccount, { title: t('csCode'), text: t('csCodeText') }); }, 'acc');
        sc.appendChild(el('span', '', t('csShow'))); sc.appendChild(el('span', 'val', '👁')); b.appendChild(sc);
        const lo = btn('row-opt', null, async () => { await window.fsapi.csLogout(); notify(I.power, t('csTitle'), t('csOff')); renderAccount(); }, 'acc');
        lo.appendChild(el('span', '', t('csLogout'))); lo.appendChild(el('span', 'val', '⏻')); b.appendChild(lo);
        const dl = btn('row-opt', null, async () => { const r = await window.fsapi.csDelete(); notify(I.power, t('csTitle'), r.ok ? t('csDeleted') : (errs[r.error] || String(r.error || ''))); renderAccount(); }, 'acc');
        dl.appendChild(el('span', '', '🗑 ' + t('csDelete'))); dl.appendChild(el('span', 'val', t('csDeleteInfo'))); b.appendChild(dl);
      } else {
        const mk = btn('row-opt', null, async () => { const r = await window.fsapi.csCreate(); if (!r.ok) return notify(I.upload, t('csTitle'), errs[r.error] || String(r.error || '')); showRecoveryCode('', r.code, renderAccount, { title: t('csCode'), text: t('csCodeText') }); }, 'acc');
        mk.appendChild(el('span', '', t('csCreate'))); mk.appendChild(el('span', 'val', '＋')); b.appendChild(mk);
        const f = el('div', 'acc-form'); const ci = inputRow(f, 'csCodeIn', t('csEnter'), 'text'); ci.maxLength = 30; ci.autocomplete = 'off'; ci.placeholder = 'XXXXX-XXXXX-XXXXX-XXXXX';
        const go = btn('btn small', t('csLogin'), async () => { const r = await window.fsapi.csLogin(ci.value); if (!r.ok) return notify(I.upload, t('csTitle'), errs[r.error] || String(r.error || '')); S.settings = r.settings; notify(I.home, t('csTitle'), t('csLinked').replace('{n}', r.games)); renderAccount(); }, 'acc');
        go.style.justifySelf = 'start'; f.appendChild(go); b.appendChild(f);
      }
    }
    if (S.account) {
      const c = el('div', 'acc-card');
      c.appendChild(el('div', 'acc-ava', S.account.displayName.charAt(0).toUpperCase()));
      const info = el('div'); info.appendChild(el('div', 'acc-name', S.account.displayName));
      const sub = el('div', 'acc-sub'); sub.appendChild(el('span', '', '@' + S.account.username)); if (S.account.isAdmin) sub.appendChild(el('span', 'badge-admin', 'ADMIN'));
      info.appendChild(sub); c.appendChild(info); b.appendChild(c);
      const ci = S.cloudInfo || {};
      b.appendChild(toggleRowAcc(t('cloudSave') + ' · ' + t('autosave'), ci.cloud !== false, () => window.fsapi.setNet({ cloud: !(ci.cloud !== false) })));
      b.appendChild(toggleRowAcc(t('online') + ' · ' + t('leaderboard'), ci.online !== false, () => window.fsapi.setNet({ online: !(ci.online !== false) })));
      const sync = btn('row-opt', null, async () => { sync.lastChild.textContent = '…'; const r = await window.fsapi.sync(); S.settings = r.settings; notify(I.upload, t('cloudSave'), r.syncError ? t('offline') : t('lastSync') + ': ' + clockText(new Date())); renderAccount(); }, 'acc');
      sync.appendChild(el('span', '', t('syncNow'))); sync.appendChild(el('span', 'val', ci.lastSync ? t('lastSync') + ': ' + new Date(ci.lastSync).toLocaleString(S.lang) : '–')); sync.dataset.default = '1'; b.appendChild(sync);
      const rc = btn('row-opt', null, () => askPassword(t('newCode'), async (pwv) => { const r = await window.fsapi.recoveryNew(pwv); if (!r.ok) return errText(r.error); showRecoveryCode(S.account.username, r.recoveryCode, renderAccount); return null; }), 'acc');
      rc.appendChild(el('span', '', t('recoveryCode'))); const rcv = el('span', 'val', '…'); rc.appendChild(rcv); b.appendChild(rc);
      window.fsapi.recoveryStatus().then((st) => { rcv.textContent = st && st.ok ? (st.hasCode ? '✓ ' + (st.createdAt ? new Date(st.createdAt).toLocaleDateString(S.lang) : '') + ' · ' + t('newCode') + ' ›' : '⚠ ' + t('noCode') + ' · ' + t('newCode') + ' ›') : '–'; if (st && st.ok && !st.hasCode) rc.classList.add('warn'); });
      const del = btn('row-opt', null, () => askPassword(t('deleteAccount'), async (pwv) => { const r = await window.fsapi.deleteAccount(pwv); if (!r.ok) return errText(r.error); S.account = null; S.accTab = 'login'; closeDialog(); notify(I.power, t('deleteAccount'), t('deleteAccountDone')); renderAccount(); return null; }), 'acc');
      del.appendChild(el('span', '', '🗑 ' + t('deleteAccount'))); del.appendChild(el('span', 'val', t('deleteAccountInfo'))); b.appendChild(del);
      const lo = btn('row-opt', null, async () => { await window.fsapi.logout(); S.account = null; S.accTab = 'login'; notify(I.power, t('logout'), ''); renderAccount(); }, 'acc');
      lo.appendChild(el('span', '', t('logout'))); lo.appendChild(el('span', 'val', '⏻')); b.appendChild(lo);
    } else {
      S.accTab = 'login'; // Registrieren gibt es nicht mehr: das Profil ist lokal. Anmelden ist nur für Admins (Veröffentlichen, Prüfen).
      b.appendChild(toggleRow('🌍 ' + t('lbShare'), S.settings.lbShare !== false, async () => { const r = await window.fsapi.lbShare(S.settings.lbShare === false); S.settings.lbShare = r.lbShare; renderAccount(); }));
      b.appendChild(el('p', 'note', t('lbShareInfo')));
      b.appendChild(el('h3', '', t('adminSignIn')));
      const f = el('div', 'acc-form');
      const u = inputRow(f, 'accUser', t('username'), 'text');
      const dn = S.accTab === 'register' ? inputRow(f, 'accName', t('displayName'), 'text') : null;
      const pw = inputRow(f, 'accPw', t('password'), 'password', 'accGo');
      const err = el('div', 'acc-err'); f.appendChild(err);
      const go = btn('btn', S.accTab === 'register' ? t('register') : t('login'), async () => {
        err.textContent = '…';
        const r = S.accTab === 'register' ? await window.fsapi.register(u.value.trim(), (dn.value || u.value).trim(), pw.value) : await window.fsapi.login(u.value.trim(), pw.value);
        if (!r.ok) { err.textContent = errText(r.error); return; }
        pw.value = ''; notify(I.home, t('account'), r.account.displayName + (r.account.isAdmin ? ' · ADMIN' : '')); rumble(0.3, 0.5, 150);
        const fresh = await window.fsapi.boot(); S.settings = fresh.settings; S.focus = null;
        if (r.recoveryCode) showRecoveryCode(r.account.username, r.recoveryCode, renderAccount); else renderAccount();
      }, 'acc');
      go.id = 'accGo'; go.style.justifySelf = 'start'; f.appendChild(go);
      if (S.accTab === 'login') { const fg = btn('btn small ghost', t('forgotPw'), () => openForgot(u.value.trim()), 'acc'); fg.style.justifySelf = 'start'; f.appendChild(fg); }
      f.appendChild(el('div', 'acc-note', t('usernameRule')));
      b.appendChild(f); u.dataset.default = '1';
    }
    S.focus = null; ensureFocus();
  }
  /* Wiederherstellungscode: einmal anzeigen. Weiter geht es erst, wenn er gespeichert oder kopiert UND bestätigt ist. */
  function showRecoveryCode(username, code, done, opt) {
    opt = opt || {};
    const d = $('dialog'); d.textContent = ''; d.hidden = false; S.dialogLocked = true;
    const box = el('div', 'dlg code-dlg'); box.appendChild(el('h2', '', '🔑 ' + (opt.title || t('recoveryCode'))));
    box.appendChild(el('p', '', opt.text || t('recoveryText')));
    // Verdeckt anzeigen (Streamer, Bildschirmaufnahmen): erst "Anzeigen" zeigt den Code, erst danach geht Speichern/Kopieren.
    const c = el('div', 'code-big hidden-code', '•••• •••• •••• ••••'); box.appendChild(c);
    if (username) box.appendChild(el('p', 'acc-note', '@' + username));
    let kept = false, sure = false, shown = false;
    const row = el('div', 'dlg-row');
    const reveal = btn('btn', '👁 ' + t('showCode'), () => {
      shown = !shown; c.textContent = shown ? code : '•••• •••• •••• ••••'; c.classList.toggle('hidden-code', !shown);
      reveal.textContent = (shown ? '🙈 ' + t('hideCode') : '👁 ' + t('showCode')); upd();
    }, 'dlg');
    reveal.dataset.default = '1'; row.appendChild(reveal); box.appendChild(row);
    const row2 = el('div', 'dlg-row');
    const save = btn('btn', '💾 ' + t('saveFile'), async () => { if (!shown) return; const r = await window.fsapi.recoverySave(username || 'sync', code); if (r.ok) { kept = true; save.textContent = '✓ ' + t('saved'); upd(); } }, 'dlg');
    const copy = btn('btn ghost', '📋 ' + t('copy'), async () => { if (!shown) return; await window.fsapi.copyText(code); kept = true; copy.textContent = '✓ ' + t('copied'); upd(); }, 'dlg');
    row2.appendChild(save); row2.appendChild(copy); box.appendChild(row2);
    const conf = btn('row-opt', null, () => { sure = !sure; conf.classList.toggle('on', sure); upd(); }, 'dlg');
    conf.appendChild(el('span', '', t('savedConfirm'))); conf.appendChild(el('i', 'sw')); box.appendChild(conf);
    const go = btn('btn', t('continue'), () => { if (!(kept && sure)) return; closeDialog(); if (done) done(); }, 'dlg');
    go.style.alignSelf = 'flex-end'; box.appendChild(go);
    const upd = () => { go.classList.toggle('disabled', !(kept && sure)); save.classList.toggle('disabled', !shown); copy.classList.toggle('disabled', !shown); };
    upd(); d.appendChild(box); S.focus = null; ensureFocus();
  }
  function askPassword(title, fn) {
    const d = $('dialog'); d.textContent = ''; d.hidden = false;
    const box = el('div', 'dlg'); box.appendChild(el('h2', '', title));
    const f = el('div', 'acc-form'); const pw = inputRow(f, 'askPw', t('password'), 'password', 'askGo'); pw.dataset.group = 'dlg'; pw.dataset.default = '1';
    const err = el('div', 'acc-err'); f.appendChild(err);
    const go = btn('btn', 'OK', async () => { err.textContent = '…'; const e = await fn(pw.value); if (e) err.textContent = e; }, 'dlg'); go.id = 'askGo';
    f.appendChild(go); box.appendChild(f); d.appendChild(box); S.focus = null; ensureFocus();
  }
  // Passwort vergessen: Benutzername + Code (eintippen oder Datei laden) + neues Passwort.
  function openForgot(user) {
    const d = $('dialog'); d.textContent = ''; d.hidden = false;
    const box = el('div', 'dlg'); box.appendChild(el('h2', '', t('forgotPw')));
    box.appendChild(el('p', '', t('forgotText')));
    const f = el('div', 'acc-form');
    const u = inputRow(f, 'fgUser', t('username'), 'text'); u.value = user || ''; u.dataset.group = 'dlg';
    const c = inputRow(f, 'fgCode', t('recoveryCode'), 'password'); c.placeholder = 'XXXX-XXXX-XXXX-XXXX'; c.maxLength = 24; c.dataset.group = 'dlg'; c.classList.add('mono');
    const load = btn('btn small ghost', '📂 ' + t('loadFile'), async () => { const r = await window.fsapi.recoveryLoad(); if (r.ok) { c.value = r.code; if (r.username && !u.value) u.value = r.username; } else if (!r.canceled) err.textContent = t('wrongCode'); }, 'dlg');
    f.appendChild(load);
    const np = inputRow(f, 'fgPw', t('newPassword'), 'password', 'fgGo'); np.dataset.group = 'dlg';
    const err = el('div', 'acc-err'); f.appendChild(err);
    const go = btn('btn', t('resetPw'), async () => {
      err.textContent = '…';
      const r = await window.fsapi.resetPassword(u.value.trim().toLowerCase(), c.value.trim(), np.value);
      if (!r.ok) { err.textContent = errText(r.error); return; }
      np.value = ''; notify(I.home, t('account'), r.account.displayName);
      const fresh = await window.fsapi.boot(); S.settings = fresh.settings;
      showRecoveryCode(r.account.username, r.recoveryCode, renderAccount);
    }, 'dlg'); go.id = 'fgGo';
    f.appendChild(go); box.appendChild(f);
    const cancel = btn('btn small ghost', t('back'), closeDialog, 'dlg'); cancel.style.alignSelf = 'flex-end'; box.appendChild(cancel);
    d.appendChild(box); (user ? c : u).dataset.default = '1'; S.focus = null; ensureFocus();
  }
  function toggleRowAcc(label, on, fn) {
    const r = btn('row-opt' + (on ? ' on' : ''), null, async () => { await fn(); renderAccount(); }, 'acc');
    r.appendChild(el('span', '', label)); r.appendChild(el('i', 'sw')); return r;
  }
  window.fsapi.onSynced((d) => { S.settings = d.settings; if (S.page === 'home' && !S.inGame) renderHome(); });
  // Spiele wurden im Hintergrund aktualisiert / aus dem Konto geladen
  // Neue PC-Spiele wurden automatisch gefunden (nur lokal): kurz melden und die Liste aktualisieren
  window.fsapi.onPcNew && window.fsapi.onPcNew(async (d) => {
    await loadPc(); if (S.page === 'home' && S.tab === 'pc' && !S.inGame) { renderHome(); }
    notify(I.pad, d.first ? t('pcFoundFirst').replace('{n}', d.count) : t('pcFoundNew'), d.names.join(', '));
  });
  window.fsapi.onGames((d) => { S.games = d.games; if (S.page === 'home' && !S.inGame) renderHome(); else if (S.page === 'library') renderLibrary(); notify(I.bag, t('updateReady'), (d.done || []).join(', ')); });
  const PERM_NAMES = { microphone: 'permMic', camera: 'permCam', geolocation: 'permLoc', notifications: 'permNotify' };
  window.fsapi.onPermAsk((d) => {
    const dlg = $('dialog'); dlg.textContent = ''; dlg.hidden = false; S.dialogLocked = true;
    const box = el('div', 'dlg'); box.appendChild(el('h2', '', '🔐 ' + t('permAsk')));
    box.appendChild(el('p', '', (d.origin || '?') + ' → ' + (PERM_NAMES[d.perm] ? t(PERM_NAMES[d.perm]) : d.perm)));
    const row = el('div', 'dlg-row');
    const answer = (ok) => { window.fsapi.permAnswer(d.id, ok); closeDialog(); if (S.inApp) window.fsapi.mediaVisible(true); };
    const no = btn('btn', t('block'), () => answer(false), 'dlg'); no.dataset.default = '1';
    row.appendChild(no); row.appendChild(btn('btn ghost', t('allow'), () => answer(true), 'dlg'));
    box.appendChild(row); dlg.appendChild(box); S.focus = null; ensureFocus(); sfx.open();
  });
  // Handy-Fernbedienung: Tasten wie Controller, Text in Bildschirmtastatur oder Textfeld
  const REMOTE_KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', ok: 'Enter', back: 'Escape', x: 'x', y: 'y' };
  window.fsapi.onRemote((ev) => {
    S.lastInput = 'gamepad'; S.remoteAt = Date.now();
    if (ev.text) {
      if (!$('osk').hidden) { [...ev.text].forEach((ch) => oskType(ch)); return; }
      const a = document.activeElement; if (a && a.tagName === 'INPUT') { a.value += ev.text; a.dispatchEvent(new Event('input', { bubbles: true })); }
      return;
    }
    if (S.inGame && $('quick').hidden) { const k = REMOTE_KEYS[ev.key]; if (k) { toGame({ type: 'fs-key', key: k, down: true }); setTimeout(() => toGame({ type: 'fs-key', key: k, down: false }), 90); } return; }
    if (ev.key === 'up') move(0, -1); else if (ev.key === 'down') move(0, 1); else if (ev.key === 'left') move(-1, 0); else if (ev.key === 'right') move(1, 0);
    else if (ev.key === 'ok') activate(); else if (ev.key === 'back') back();
  });
  function toGame(msg) { try { $('frame').contentWindow.postMessage(msg, '*'); } catch (e) { /* lädt */ } }
  window.fsapi.onPresence((p) => { S.presence = p; });

  /* ---------- Start ---------- */
  // Update beim Start: Startbildschirm bleibt stehen, bis die neue Version geladen ist und FreeStation neu startet.
  window.fsapi.onUpdateInstalling((v) => {
    S.bootHold = !!v; clearTimeout(S.bootHoldT);
    if (v) S.bootHoldT = setTimeout(() => { S.bootHold = false; $('bootUpd').hidden = true; if (!S.started) finishBoot(); }, 150000); // nie ewig auf dem Startbild hängen bleiben
    if (v) { $('bootUpd').hidden = false; $('bootUpdText').textContent = t('updating') + ' ' + v; if (S.started) { $('boot').hidden = false; $('boot').classList.remove('out'); } }
    else { $('bootUpd').hidden = true; if (!S.started) finishBoot(); }
  });
  window.fsapi.onUpdateProgress((p) => { const bar = $('bootUpdBar'); if (bar && S.bootHold) { bar.style.animation = 'none'; bar.style.transform = 'none'; bar.style.width = Math.round(p * 100) + '%'; } });
  function finishBoot() {
    if (S.started || S.bootHold) return; S.started = true;
    $('app').hidden = false; $('boot').classList.add('out');
    setTimeout(() => { $('boot').hidden = true; }, 800);
    showPage('home');
    if (!S.settings.tutorialDone) openTutorial();
    else { const p0 = firstPad(); if (p0) setTimeout(() => onPadConnected(p0), 1500); } // Controller schon beim Start da: Controller-Einführung einmal anbieten
  }

  /* ---------- Nur Controller und Handy-Fernbedienung ----------
   * Maus und Tastatur werden in der installierten App nicht angenommen (Entwicklung/Tests ausgenommen). Ist weder ein Controller noch das Handy verbunden,
   * zeigt FreeStation einen Sperrbildschirm mit Adresse und Code der Handy-Fernbedienung (sie startet dafür automatisch). */
  S.devInput = false; S.remoteAt = 0; S.ptr = 'mouse';
  let hintAt = 0;
  const blockInput = (e) => { if (e.isTrusted && !S.devInput) { e.preventDefault(); e.stopImmediatePropagation(); if (S.started && Date.now() - hintAt > 6000) { hintAt = Date.now(); try { notify(I.pad, t('lockTitle'), t('lockShort')); updateLock(); } catch (x) { /* egal */ } } } };
  ['keydown', 'keyup', 'keypress'].forEach((t0) => window.addEventListener(t0, blockInput, true));
  window.addEventListener('pointerdown', (e) => { S.ptr = e.pointerType || 'mouse'; if (e.pointerType === 'mouse') blockInput(e); }, true);
  ['pointerup', 'click', 'dblclick', 'auxclick', 'contextmenu', 'mousedown', 'mouseup', 'wheel', 'dragstart'].forEach((t0) => window.addEventListener(t0, (e) => { if (S.ptr === 'mouse' && (e.pointerType === undefined || e.pointerType === 'mouse')) blockInput(e); }, true));
  function inputPresent() { return !!firstPad() || Date.now() - S.remoteAt < 120000 || S.settings.inputMode === 'touch' || S.ptr === 'touch' || S.ptr === 'pen' || S.platform === 'android'; }
  let lockInfoOn = false;
  async function updateLock() {
    if (S.devInput || S.inGame || S.inApp || !S.started) { $('lock').hidden = true; return; }
    const need = !inputPresent();
    if (need && !lockInfoOn) { lockInfoOn = true; try { await window.fsapi.remoteToggle(true); const ri = await window.fsapi.remoteInfo(); $('lockUrls').textContent = (ri.urls || []).slice(0, 2).join('   '); $('lockCode').textContent = ri.code ? t('remoteCode') + ' ' + ri.code : ''; } catch (e) { /* ohne Netzwerk bleibt nur der Hinweis */ } }
    $('lockTitle').textContent = t('lockTitle'); $('lockText').textContent = t('lockText'); $('lock').hidden = !need;
    if (!need) lockInfoOn = false;
  }
  setInterval(() => { try { updateLock(); } catch (e) { /* egal */ } }, 1500);
  window.fsapi.onExitGame(quitGame);
  window.fsapi.onHome(toggleQuick);
  window.fsapi.onFullscreen((on) => { S.fullscreen = on; });

  function renderInfoIfStore() { const it = items()[S.sel[S.tab] || 0]; if (it && it.kind === 'store' && document.activeElement) renderInfo(it); }
  async function detectWebGPU() {
    try {
      if (!navigator.gpu) return '';
      const ad = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (!ad) return '';
      const i = ad.info || {};
      return [i.vendor, i.architecture, i.description].filter(Boolean).join(' · ') || 'OK';
    } catch (e) { return ''; }
  }

  // Der Start darf nie hängen bleiben: Das Ende der Start-Animation wird zuerst eingeplant, jeder Schritt danach ist einzeln abgesichert,
  // und ein Wächter beendet das Startbild spätestens nach 10 Sekunden, auch wenn irgendwo ein Fehler passiert.
  const safe = (fn) => { try { const r = fn(); if (r && r.catch) r.catch((e) => console.error('FreeStation:', e)); return r; } catch (e) { console.error('FreeStation:', e); return null; } };
  setTimeout(() => { if (!S.started && !S.bootHold) safe(finishBoot); }, 10000);
  window.fsapi.boot().then(async (d) => {
    setTimeout(() => safe(finishBoot), matchMedia('(prefers-reduced-motion: reduce)').matches ? 500 : 2400);
    S.settings = d.settings; S.lang = d.lang; S.systemLang = d.systemLang; S.systemLocale = d.systemLocale; S.locales = d.locales; S.gameKeys = d.gameKeys;
    S.devInput = !!d.devInput; if (!S.devInput) document.documentElement.classList.add('noptr'); S.games = d.games; S.apps = d.apps; S.fullscreen = d.fullscreen; S.version = d.version; S.platform = d.platform; S.guides = d.guides || {};
    safe(applyTv); safe(() => window.fsapi.mods().then(applyMod)); if (!navigator.onLine) S.offline = true;
    safe(() => loadPc().then(() => { if (S.page === 'home' && S.tab === 'pc') renderHome(); }));
    safe(() => loadStream().then(() => { if (S.page === 'home' && S.tab === 'pc') renderHome(); }));
    safe(applyLang); safe(tickClock); setInterval(() => safe(syncSystem), 30000); safe(hints);
    requestAnimationFrame(padLoop);
    safe(() => sfx.boot());
    safe(() => loadStore().then(() => { if (S.page === 'home') renderInfoIfStore(); }));
    safe(refreshAccount);
    safe(start3D);
    S.webgpu = await detectWebGPU().catch(() => '');
    S.gpu = await window.fsapi.gpu().catch(() => null);
  });
})();
