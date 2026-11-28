'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const RTL = { ar: 1, he: 1, fa: 1, ur: 1 };
  const S = {
    settings: {}, lang: 'en', systemLang: 'en', locales: {}, gameKeys: [], games: [], apps: [], version: '', platform: '',
    page: 'home', tab: 'games', sel: { games: 1, media: 0 }, focus: null, groupMem: {}, inGame: null, started: false,
    setCat: 'language', gpu: null, webgpu: '', tutStep: 0,
  };

  /* ---------- Symbole (eigene, einfache Zeichnungen) ---------- */
  const I = {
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
      ac = ac || new AudioContext();
      const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + (when || 0);
      o.type = type || 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.04, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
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
    if (!$('tutorial').hidden) return $('tutorial');
    if (!$('quick').hidden) return $('quick');
    if (!$('dialog').hidden) return $('dialog');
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
    if (e.tagName === 'INPUT') e.focus(); else if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur();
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
    if (!$('tutorial').hidden) { closeTutorial(); return; }
    if (!$('quick').hidden) { closeQuick(); return; }
    if (!$('dialog').hidden) { closeDialog(); return; }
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
    if (S.tab === 'media') return MEDIA.map((m) => ({ kind: 'media', m })).concat(S.apps.map((a) => ({ kind: 'app', a })));
    const st = S.settings.stats || {};
    const sorted = S.games.slice().sort((a, b) => ((st[b.id] || {}).last || 0) - ((st[a.id] || {}).last || 0) || a.title.localeCompare(b.title));
    return [{ kind: 'store' }].concat(sorted.map((g) => ({ kind: 'game', g })), [{ kind: 'library' }]);
  }
  function buildTabs() {
    const nav = $('tabs'); nav.textContent = '';
    ['games', 'media'].forEach((id) => {
      const b = btn('tab' + (S.tab === id ? ' active' : ''), t(id), () => { const s = $('shelf').querySelector('.tile.sel'); if (s) setFocus(s); }, 'tabs');
      b.dataset.tab = id;
      b._onFocus = () => { if (S.tab !== id) { S.tab = id; renderHome(true); } };
      nav.appendChild(b);
    });
  }
  function tileArt(item) {
    const art = el('div', 'art');
    if (item.kind === 'game' && item.g.icon) { const im = el('img'); im.src = item.g.icon; im.alt = ''; art.appendChild(im); }
    else if (item.kind === 'game') art.appendChild(el('b', '', item.g.title.charAt(0)));
    else if (item.kind === 'media') { art.appendChild(el('span', 'media-art', item.m.mark)); art.style.background = item.m.bg; }
    else art.appendChild(svgEl(item.kind === 'store' ? I.bag : item.kind === 'library' ? I.grid : I.remote));
    return art;
  }
  function itemName(item) {
    return item.kind === 'game' ? item.g.title : item.kind === 'store' ? t('store') : item.kind === 'media' ? mediaName(item.m) : item.kind === 'library' ? t('library') : item.a.name;
  }
  function renderHome(keepTabFocus) {
    buildTabs();
    const shelf = $('shelf'); shelf.textContent = '';
    const list = items();
    let sel = Math.min(S.sel[S.tab] || 0, list.length - 1);
    list.forEach((item, i) => {
      const tile = btn('tile' + (item.kind !== 'game' ? ' special' : ''), null, () => primary(item), 'shelf');
      tile.appendChild(tileArt(item)); tile.appendChild(el('span', 'label', itemName(item)));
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
    setBg(item.kind === 'game' ? item.g.banner : null);
    renderInfo(item); renderCards(item);
  }
  function primary(item) {
    if (item.kind === 'game') launch(item.g);
    else if (item.kind === 'store') showPage('store');
    else if (item.kind === 'media') openMedia(item.m);
    else if (item.kind === 'library') showPage('library');
    else if (item.kind === 'app') appAction(item.a);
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
    } else if (item.kind === 'media') {
      const m = item.m;
      box.appendChild(el('div', 'name', mediaName(m)));
      meta.appendChild(el('span', 'pill', m.inside ? 'FreeStation' : '↗ ' + t('openExternal'))); if (m.tv) meta.appendChild(el('span', 'pill gpu', 'TV'));
      box.appendChild(meta);
      if (!m.inside) box.appendChild(el('p', 'desc', t('drmNote')));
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
    ['← ↑ → ↓', 'Enter / ' + glyph('a'), 'Esc / ' + glyph('b')].forEach((x) => wrap.appendChild(el('span', 'key', x)));
    if (has('mouse')) { const k = el('span', 'key'); k.appendChild(svgEl(I.mouse)); k.querySelector('svg').style.cssText = 'width:16px;height:16px;vertical-align:-3px'; wrap.appendChild(k); }
    const box = el('div'); box.style.cssText = 'display:flex;flex-direction:column;gap:10px';
    box.appendChild(wrap); box.appendChild(el('p', '', t('hintExit'))); return box;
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
    ['home', 'library', 'settings', 'publish', 'store', 'account'].forEach((id) => { $(id).hidden = id !== p; });
    S.page = p; S.focus = null;
    if (p === 'home') { renderHome(); setFocus($('shelf').querySelector('.tile.sel'), true); }
    else if (p === 'library') renderLibrary();
    else if (p === 'settings') renderSettings();
    else if (p === 'publish') renderPublish();
    else if (p === 'store') renderStore();
    else if (p === 'account') renderAccount();
    if (p !== 'home') { setBg(null); ensureFocus(); }
    hints();
  }
  document.querySelectorAll('[data-back]').forEach((b) => { b._act = back; b.dataset.group = 'head'; });

  function renderLibrary() {
    $('libTitle').textContent = t('library');
    const grid = $('libGrid'); grid.textContent = '';
    S.games.forEach((g, i) => {
      const c = btn('lib-card', null, () => launch(g), 'lib');
      if (i === 0) c.dataset.default = '1';
      const cover = el('div', 'cover');
      if (g.icon) { const im = el('img'); im.src = g.icon; im.alt = ''; cover.appendChild(im); }
      cover.appendChild(el('span', 'ok', '✓'));
      const ctl = el('span', 'ctl'); ctl.appendChild(svgEl(I.pad)); if (!g.controls || g.controls.includes('mouse')) ctl.appendChild(svgEl(I.mouse)); cover.appendChild(ctl);
      c.appendChild(cover);
      const got = ((S.settings.achievements || {})[g.id] || []).length;
      const bar = el('div', 'bar', g.title); bar.appendChild(el('small', '', [t('free'), dimLabel(g), g.graphics && g.graphics.api === 'webgpu' ? 'WebGPU' : '', g.achievements.length ? '🏆 ' + got + '/' + g.achievements.length : ''].filter(Boolean).join(' · ')));
      c.appendChild(bar);
      c._onFocus = () => setBg(g.banner);
      grid.appendChild(c);
    });
  }

  function renderPublish() {
    $('pubTitle').textContent = t('publish');
    const b = $('pubBody'); b.textContent = '';
    b.appendChild(el('p', '', t('addGameInfo')));
    const rules = el('div', 'rules');
    ['price = 0', 'free license', 'offline', 'no ads', 'no purchases', 'WebGPU / 2D · 2.5D · 3D', 'locales/*.json (optional)'].forEach((x) => rules.appendChild(el('span', 'key', '✓ ' + x)));
    b.appendChild(rules);
    const out = el('div');
    const add = btn('btn', '+ ' + t('addGame'), () => {
      window.fsapi.addGame().then((res) => {
        out.textContent = '';
        if (!res || res.canceled) return;
        const box = el('div', 'result ' + (res.ok ? 'ok' : 'bad'));
        box.appendChild(el('b', '', res.ok ? t('added') : t('rejected')));
        const list = (res.ok ? res.warnings : res.errors) || [];
        if (list.length) { const ul = el('ul'); list.forEach((x) => ul.appendChild(el('li', '', x))); box.appendChild(ul); }
        out.appendChild(box);
        if (res.ok) { S.games = res.games; sfx.open(); notify(res.game.icon || I.plus, t('added'), res.game.title); }
      });
    }, 'pub');
    add.dataset.default = '1'; add.style.alignSelf = 'flex-start';
    b.appendChild(add); b.appendChild(out);
  }

  /* ---------- Einstellungen ---------- */
  const CATS = ['language', 'controller', 'display', 'sound', 'remote', 'tutorial', 'system'];
  function catName(c) { return c === 'controller' ? t('controller') : c === 'language' ? t('language') : c === 'display' ? t('display') : c === 'sound' ? t('sound') : c === 'remote' ? t('remotePlay') : c === 'tutorial' ? t('tutorial') : 'FreeStation'; }
  function renderSettings() {
    $('setTitle').textContent = t('settings');
    const nav = $('setNav'); nav.textContent = '';
    CATS.forEach((c) => {
      const b = btn('set-item' + (S.setCat === c ? ' active' : ''), null, () => { const first = $('setBody').querySelector('.f'); if (first) setFocus(first); }, 'setnav');
      b.appendChild(el('i')); b.appendChild(el('span', '', catName(c)));
      if (S.setCat === c) b.dataset.default = '1';
      b._onFocus = () => { if (S.setCat !== c) { S.setCat = c; [...nav.children].forEach((x, k) => x.classList.toggle('active', CATS[k] === c)); renderSetBody(); } };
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
    const body = $('setBody'); body.textContent = '';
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
    } else if (c === 'remote') {
      const a = S.apps[0];
      body.appendChild(el('p', 'note', 'chiaki-ng · PS4 / PS5 Remote Play · ' + a.license));
      body.appendChild(optRow('chiaki-ng', a.installed ? a.path : t('notFound'), () => appAction(a)));
      body.appendChild(optRow(t('locate'), '…', () => locateApp()));
      body.appendChild(optRow('github.com/chiaki-ng/chiaki-ng', '↗', () => window.fsapi.openWebsite(a.id)));
    } else if (c === 'tutorial') {
      body.appendChild(optRow(t('tutorial'), '▶', () => openTutorial()));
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
    const url = 'fsgame://' + g.id + '/' + entry + '?lang=' + encodeURIComponent(S.lang) + '&gl=' + own + '&gf=' + fallback +
      '&pad=' + padKind(firstPad()) + '&t=' + encodeURIComponent(JSON.stringify(strings)) + '&s=' + encodeURIComponent(JSON.stringify((S.settings.saves || {})[g.id] || {}));
    closeQuick(true);
    S.inGame = g; S.gameStart = Date.now(); $('game').classList.remove('dim');
    $('frame').src = url; window.fsapi.gameOpen(true, g.id); sfx.open(); rumble(0.2, 0.4, 120);
    if (g.icon) { $('launchImg').src = g.icon; $('launch').hidden = false; }
    setTimeout(() => { if (S.inGame === g) { $('game').hidden = false; $('launch').hidden = true; $('frame').focus(); } }, g.icon ? 850 : 0);
    $('gameHint').textContent = t('tutHome') + '  ·  ' + t('hintExit');
    $('gameBar').classList.add('show'); clearTimeout(barTimer); barTimer = setTimeout(() => $('gameBar').classList.remove('show'), 4200);
  }
  function quitGame() {
    if (!S.inGame) return;
    const g = S.inGame; S.inGame = null; $('frame').src = 'about:blank'; $('game').hidden = true; $('launch').hidden = true; window.fsapi.gameOpen(false);
    window.fsapi.played(g.id, Date.now() - (S.gameStart || Date.now())).then((st) => { if (st) S.settings.stats = st; if (S.page === 'home' && !S.inGame) { S.sel.games = 1; renderHome(); S.focus = null; ensureFocus(); } });
    closeQuick(true); window.focus(); sfx.back(); S.focus = null; ensureFocus();
  }
  function postGame(type) { try { $('frame').contentWindow.postMessage({ type }, '*'); } catch (e) {} }
  window.addEventListener('message', (ev) => {
    if (!S.inGame || ev.source !== $('frame').contentWindow || !ev.data) return;
    if (ev.data.type === 'fs-rumble') { if (gameOpt(S.inGame.id, 'vibration') !== false) rumble(+ev.data.strong, +ev.data.weak, +ev.data.ms); return; }
    if (ev.data.type === 'fs-award') { award(S.inGame, String(ev.data.id)); return; }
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
      (S.presence.people || []).slice(0, 8).forEach((pp) => { const g = S.games.find((x) => x.id === pp.game); ol.appendChild(el('span', 'q-person', pp.name + (g ? ' · ' + g.title : ''))); });
      q.appendChild(ol);
    }
    const tt = el('div', 'q-title', t('games')); tt.appendChild(el('small', '', String(S.games.length))); q.appendChild(tt);
    const games = el('div', 'q-games');
    S.games.slice(0, 4).forEach((g) => {
      const b = btn('q-game', null, () => { if (S.inGame) quitGame(); launch(g); }, 'qgames');
      if (g.icon) { const im = el('img'); im.src = g.icon; im.alt = g.title; b.appendChild(im); }
      b.title = g.title; games.appendChild(b);
    });
    q.appendChild(games);
    const bottom = el('div', 'q-bottom');
    bottom.appendChild(qIcon(I.sound, t('sound'), async () => { await saveSettings({ sound: !S.settings.sound }); S.focus.classList.toggle('on', S.settings.sound); }, S.settings.sound ? 'on' : ''));
    bottom.appendChild(qIcon(I.full, t('fullscreen'), async () => { S.fullscreen = await window.fsapi.setFullscreen(!S.fullscreen); S.focus.classList.toggle('on', S.fullscreen); }, S.fullscreen ? 'on' : ''));
    bottom.appendChild(qIcon(I.globe, t('language'), () => { quitGame(); closeQuick(); S.setCat = 'language'; showPage('settings'); }));
    bottom.appendChild(qIcon(I.remote, t('remotePlay'), () => { quitGame(); closeQuick(); S.tab = 'media'; showPage('home'); }));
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

  /* ---------- Einführung ---------- */
  const PIC_KEYS = '<svg viewBox="0 0 230 110"><g fill="none" stroke="currentColor" stroke-width="2"><rect x="80" y="10" width="34" height="30" rx="6"/><rect x="40" y="46" width="34" height="30" rx="6"/><rect x="80" y="46" width="34" height="30" rx="6"/><rect x="120" y="46" width="34" height="30" rx="6"/><rect x="164" y="10" width="56" height="66" rx="6"/><rect x="4" y="10" width="30" height="30" rx="6"/></g><g fill="#fff" font-size="13" font-family="Segoe UI,sans-serif" text-anchor="middle"><text x="97" y="30">↑</text><text x="57" y="66">←</text><text x="97" y="66">↓</text><text x="137" y="66">→</text><text x="192" y="48">Enter</text><text x="19" y="30">Esc</text></g><rect x="40" y="86" width="40" height="18" rx="4" fill="none" stroke="#3ddc84" stroke-width="2"/><text x="60" y="99" fill="#3ddc84" font-size="11" text-anchor="middle" font-family="Segoe UI,sans-serif">F1</text></svg>';
  const PIC_PAD = '<svg viewBox="0 0 230 110"><path d="M60 22h110a38 38 0 0 1 36 49l-7 22a16 16 0 0 1-27 6l-17-19H75L58 99a16 16 0 0 1-27-6l-7-22a38 38 0 0 1 36-49z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M56 44h10v10h10v10H66v10H56V64H46V54h10z" fill="#fff"/><circle cx="170" cy="48" r="7" fill="none" stroke="#fff" stroke-width="2"/><circle cx="184" cy="62" r="7" fill="none" stroke="#fff" stroke-width="2"/><circle cx="156" cy="62" r="7" fill="none" stroke="#fff" stroke-width="2"/><circle cx="170" cy="76" r="7" fill="#fff"/><text x="170" y="80" font-size="9" text-anchor="middle" font-family="Segoe UI,sans-serif">A</text><text x="184" y="66" font-size="9" fill="#fff" text-anchor="middle" font-family="Segoe UI,sans-serif">B</text><circle cx="115" cy="52" r="8" fill="none" stroke="#3ddc84" stroke-width="2.5"/><rect x="98" y="34" width="10" height="6" rx="3" fill="#ff8a1f"/><rect x="122" y="34" width="10" height="6" rx="3" fill="#ff8a1f"/></svg>';
  function openTutorial() { S.tutStep = 0; $('tutorial').hidden = false; renderTutorial(); }
  function renderTutorial() {
    const steps = [[t('tutorial'), t('hintNav')], [t('play'), t('tutPlay')], [t('home'), t('tutHome') + ' ' + t('hintExit')]];
    const box = $('tutorial'); box.textContent = '';
    const card = el('div', 'tut');
    card.appendChild(el('div', 'step', (S.tutStep + 1) + ' / ' + steps.length));
    card.appendChild(el('h2', '', steps[S.tutStep][0])); card.appendChild(el('p', '', steps[S.tutStep][1]));
    const pics = el('div', 'pics');
    [[PIC_KEYS, 'Keyboard + Mouse'], [PIC_PAD, 'Controller']].forEach(([svg, label]) => { const p = el('div', 'pic'); p.appendChild(svgEl(svg)); p.appendChild(el('span', '', label)); pics.appendChild(p); });
    card.appendChild(pics);
    const foot = el('div', 'foot'); const dots = el('div', 'dots');
    steps.forEach((_, i) => dots.appendChild(el('i', i === S.tutStep ? 'on' : '')));
    foot.appendChild(dots);
    const last = S.tutStep === steps.length - 1;
    const nx = btn('btn', last ? t('play') : t('next'), () => { if (last) closeTutorial(); else { S.tutStep++; renderTutorial(); } }, 'tut');
    nx.dataset.default = '1'; foot.appendChild(nx); card.appendChild(foot); box.appendChild(card);
    S.focus = null; ensureFocus();
  }
  function closeTutorial() {
    $('tutorial').hidden = true; $('tutorial').textContent = ''; S.focus = null;
    saveSettings({ tutorialDone: true }); ensureFocus(); sfx.ok();
  }

  /* ---------- Hinweise, Uhr, Meldungen ---------- */
  function hints() {
    const h = $('hints'); h.textContent = '';
    [[glyph('a'), 'OK'], [glyph('b'), t('back')], ['F1', t('home')]].forEach(([k, l]) => { const s = el('span'); s.appendChild(el('b', '', k)); s.appendChild(document.createTextNode(l)); h.appendChild(s); });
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
    if ((S.inGame || S.inApp) && $('quick').hidden) return; // im Spiel / in der App bekommt das Spiel die Tasten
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
      edge(16, toggleQuick);
      if (S.inApp && $('quick').hidden) {
        const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
        const dirs = { Left: b(14) || ax < -0.55, Right: b(15) || ax > 0.55, Up: b(12) || ay < -0.55, Down: b(13) || ay > 0.55 };
        for (const d of Object.keys(dirs)) {
          if (!dirs[d]) { held[d] = 0; continue; }
          if (!held[d]) { held[d] = now + 380; window.fsapi.mediaKey(d); } else if (now >= held[d]) { held[d] = now + 120; window.fsapi.mediaKey(d); }
        }
        edge(0, () => window.fsapi.mediaKey('Enter')); edge(1, () => window.fsapi.mediaKey('Escape'));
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
      if (!p || !p.connected || !p.vibrationActuator) continue;
      try {
        p.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration: Math.max(10, Math.min(ms || 100, 2000)),
          strongMagnitude: Math.max(0, Math.min(1, (strong || 0) * k)), weakMagnitude: Math.max(0, Math.min(1, (weak || 0) * k)) }).catch(() => {});
      } catch (e) { /* Controller ohne Vibration */ }
    }
  }

  /* ---------- Controller erkennen ---------- */
  let knownPads = {};
  function padName(p) { return (p.id || 'Controller').replace(/\s*\(.*?Vendor:.*?\)\s*/i, '').replace(/\s+/g, ' ').trim() || 'Controller'; }
  function padKind(p) { const id = (p && p.id || '').toLowerCase(); return /054c|sony|dualsense|dualshock|wireless controller/.test(id) ? 'ps' : /057e|nintendo|pro controller/.test(id) ? 'nin' : 'xbox'; }
  function firstPad() { const ps = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of ps) if (p && p.connected) return p; return null; }
  function glyph(b) { const k = padKind(firstPad()); if (k === 'ps') return b === 'a' ? '✕' : '○'; if (k === 'nin') return b === 'a' ? 'B' : 'A'; return b === 'a' ? 'A' : 'B'; }
  function trackPads(pads) {
    const now = {};
    for (const p of pads) if (p && p.connected) now[p.index] = padName(p);
    for (const i in now) if (!knownPads[i]) { if (S.started) notify(I.pad, t('connected'), now[i]); setTimeout(() => rumble(0.3, 0.6, 180), 50); hints(); }
    for (const i in knownPads) if (!now[i] && S.started) { notify(I.pad, t('disconnected'), knownPads[i]); hints(); }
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
    return r.ok;
  }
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
  async function renderStore() {
    $('storeTitle').textContent = t('store');
    const pub = $('storePublish'); pub.textContent = '+ ' + t('publish'); pub._act = () => showPage('publish'); pub.dataset.group = 'head';
    const grid = $('storeGrid');
    if (!S.storeGames) { grid.textContent = ''; grid.appendChild(el('div', 'store-empty', '…')); await loadStore(); if (S.page !== 'store') return; }
    grid.textContent = '';
    $('storeSub').textContent = S.storeGames ? S.storeGames.length + ' ' + t('games') + ' · ' + t('free') : '';
    if (!S.storeGames) { grid.appendChild(el('div', 'store-empty', t('offline'))); const rb = btn('btn', '↻', async () => { S.storeGames = null; renderStore(); }, 'store'); rb.dataset.default = '1'; grid.appendChild(rb); S.focus = null; ensureFocus(); return; }
    S.storeGames.forEach((sg, i) => {
      const state = storeState(sg);
      const c = btn('lib-card', null, () => storeAction(sg), 'store');
      if (i === 0) c.dataset.default = '1';
      c.dataset.id = sg.id;
      const cover = el('div', 'cover');
      if (sg.icon) { const im = el('img'); im.src = sg.icon; im.alt = ''; im.loading = 'lazy'; cover.appendChild(im); }
      const prog = el('div', 'st-prog'); prog.appendChild(el('i')); prog.hidden = !S.installing[sg.id]; cover.appendChild(prog);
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
  async function storeAction(sg) {
    const state = storeState(sg);
    if (state === 'installed') { const g = S.games.find((x) => x.id === sg.id); if (g) launch(g); return; }
    if (S.installing[sg.id]) return;
    S.installing[sg.id] = true; renderStore();
    const r = await window.fsapi.storeInstall(sg.id);
    delete S.installing[sg.id];
    if (r.ok) {
      S.games = r.games; rumble(0.3, 0.6, 200); sfx.open();
      notify(sg.icon || I.bag, state === 'update' ? t('updateReady') : t('installed'), sg.title + ' · v' + r.version);
    } else notify(I.bag, t('rejected'), r.error || '');
    if (S.page === 'store') { const id = sg.id; renderStore(); const card = $('storeGrid').querySelector('[data-id="' + id + '"]'); if (card) setFocus(card, true); }
  }
  window.fsapi.onStoreProgress(({ id, p }) => {
    const card = document.querySelector('#storeGrid [data-id="' + id + '"]'); if (!card) return;
    const pr = card.querySelector('.st-prog'); pr.hidden = false; pr.firstChild.style.width = Math.round(p * 100) + '%';
  });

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


  /* ---------- Medien-Apps: Browser, YouTube, Twitch, Netflix … ---------- */
  const MEDIA = [
    { id: 'youtube', name: 'YouTube', mark: '▶', bg: 'linear-gradient(135deg,#3a1d1d,#1a1214)', inside: true, tv: true },
    { id: 'twitch', name: 'Twitch', mark: 'Tw', bg: 'linear-gradient(135deg,#2a1d45,#15121f)', inside: true },
    { id: 'browser', name: null, mark: '◎', bg: 'linear-gradient(135deg,#1d2a3a,#11151c)', inside: true },
    { id: 'netflix', name: 'Netflix', mark: 'N', bg: 'linear-gradient(135deg,#2a1212,#140b0b)', inside: false },
    { id: 'disney', name: 'Disney+', mark: 'D+', bg: 'linear-gradient(135deg,#14213d,#0b1020)', inside: false },
    { id: 'prime', name: 'Prime Video', mark: 'pv', bg: 'linear-gradient(135deg,#10283a,#0a141c)', inside: false },
    { id: 'spotify', name: 'Spotify', mark: '♪', bg: 'linear-gradient(135deg,#123222,#0a1510)', inside: false },
  ];
  function mediaName(m) { return m.name || t('browser'); }
  async function openMedia(m) {
    const r = await window.fsapi.mediaOpen(m.id);
    if (!r || !r.ok) return;
    if (r.external) { notify(I.globe, mediaName(m), t('openExternal')); return; }
    S.inApp = m; $('appbar').hidden = false; $('abName').textContent = mediaName(m);
    $('abUrl').hidden = m.id !== 'browser'; $('abHint').textContent = 'F1 / ' + glyph('a') + ' ' + glyph('b') + ' · ' + t('home');
    sfx.open(); window.fsapi.gameOpen(true, null);
  }
  async function closeMedia() {
    if (!S.inApp) return;
    S.inApp = null; $('appbar').hidden = true; await window.fsapi.mediaClose(); window.fsapi.gameOpen(false, null);
    window.focus(); S.focus = null; ensureFocus(); sfx.back();
  }
  document.querySelectorAll('#appbar [data-nav]').forEach((b) => b.addEventListener('click', () => window.fsapi.mediaNav(b.dataset.nav)));
  $('abClose').addEventListener('click', closeMedia);
  $('abUrl').addEventListener('keydown', (e) => { if (e.key === 'Enter') { window.fsapi.mediaNav('go', $('abUrl').value); $('abUrl').blur(); window.fsapi.mediaNav('focus'); } e.stopPropagation(); });
  window.fsapi.onMediaState((st) => {
    if (!st.open) return;
    if (document.activeElement !== $('abUrl')) $('abUrl').value = st.url || '';
    $('appbar').querySelector('[data-nav="back"]').disabled = !st.canBack;
    $('appbar').querySelector('[data-nav="forward"]').disabled = !st.canForward;
  });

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
  function closeDialog() { $('dialog').hidden = true; $('dialog').textContent = ''; S.focus = null; ensureFocus(); }

  /* ---------- Rangliste ---------- */
  const lbCache = {};
  function leaderboardCard(g) {
    const box = el('div', 'lb');
    const fill = (r) => {
      box.textContent = '';
      if (!r || !r.ok) { box.appendChild(el('p', '', t('offline'))); return; }
      if (!r.top.length) box.appendChild(el('p', '', S.account ? '–' : t('guest')));
      r.top.slice(0, 5).forEach((row) => { const d = el('div', 'lb-row'); d.appendChild(el('b', '', String(row.rank))); d.appendChild(el('span', '', row.name)); d.appendChild(el('i', '', String(row.score))); box.appendChild(d); });
      if (r.me && r.me.rank > 5) { const d = el('div', 'lb-row me'); d.appendChild(el('b', '', String(r.me.rank))); d.appendChild(el('span', '', S.account.displayName)); d.appendChild(el('i', '', String(r.me.score))); box.appendChild(d); }
      if (!S.account) box.appendChild(el('p', 'acc-note', t('login') + ' → ' + t('online')));
    };
    const c = lbCache[g.id];
    if (c && Date.now() - c.at < 60000) fill(c.r); else { box.appendChild(el('p', '', '…')); window.fsapi.scores(g.id).then((r) => { lbCache[g.id] = { r, at: Date.now() }; fill(r); }); }
    return box;
  }

  /* ---------- Konto: Benutzername, Name, Passwort (ohne E-Mail) ---------- */
  S.account = null; S.presence = null; S.accTab = 'login';
  async function refreshAccount() { const a = await window.fsapi.accountInfo(); S.account = a.account; S.presence = a.presence; S.cloudInfo = a; updateAvatar(); return a; }
  function updateAvatar() { $('btnQuick').title = S.account ? S.account.displayName : t('guest'); }
  function errText(code) { return code === 'wrong_login' ? t('loginError') : code === 'username_taken' ? t('taken') : /bad_/.test(code) ? t('usernameRule') : code === 'too_many_attempts' ? '⏳ ' + code : t('offline'); }
  function inputRow(form, id, label, type, submit) {
    const l = el('label'); l.appendChild(el('span', '', label));
    const i = el('input', 'inp f'); i.id = id; i.type = type; i.autocomplete = 'off'; i.spellcheck = false; i.dataset.group = 'acc'; if (submit) i.dataset.submit = submit;
    i._act = () => i.focus(); l.appendChild(i); form.appendChild(l); return i;
  }
  async function renderAccount() {
    $('accTitle').textContent = t('account');
    const b = $('accBody'); b.textContent = '';
    await refreshAccount();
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
      const lo = btn('row-opt', null, async () => { await window.fsapi.logout(); S.account = null; notify(I.power, t('logout'), ''); renderAccount(); }, 'acc');
      lo.appendChild(el('span', '', t('logout'))); lo.appendChild(el('span', 'val', '⏻')); b.appendChild(lo);
    } else {
      const tabs = el('div', 'acc-tabs');
      [['login', t('login')], ['register', t('register')]].forEach(([id, label]) => { const tb = btn('btn small' + (S.accTab === id ? ' active-tab' : ''), label, () => { S.accTab = id; renderAccount(); }, 'acctabs'); if (S.accTab === id) { tb.style.background = 'rgba(255,255,255,.28)'; } tabs.appendChild(tb); });
      b.appendChild(tabs);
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
        const fresh = await window.fsapi.boot(); S.settings = fresh.settings; S.focus = null; renderAccount();
      }, 'acc');
      go.id = 'accGo'; go.style.justifySelf = 'start'; f.appendChild(go);
      f.appendChild(el('div', 'acc-note', t('usernameRule')));
      b.appendChild(f); u.dataset.default = '1';
    }
    S.focus = null; ensureFocus();
  }
  function toggleRowAcc(label, on, fn) {
    const r = btn('row-opt' + (on ? ' on' : ''), null, async () => { await fn(); renderAccount(); }, 'acc');
    r.appendChild(el('span', '', label)); r.appendChild(el('i', 'sw')); return r;
  }
  window.fsapi.onSynced((d) => { S.settings = d.settings; if (S.page === 'home' && !S.inGame) renderHome(); });
  window.fsapi.onPresence((p) => { S.presence = p; });

  /* ---------- Start ---------- */
  // Update beim Start: Startbildschirm bleibt stehen, bis die neue Version geladen ist und FreeStation neu startet.
  window.fsapi.onUpdateInstalling((v) => {
    S.bootHold = !!v;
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
  }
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

  window.fsapi.boot().then(async (d) => {
    S.settings = d.settings; S.lang = d.lang; S.systemLang = d.systemLang; S.systemLocale = d.systemLocale; S.locales = d.locales; S.gameKeys = d.gameKeys;
    S.games = d.games; S.apps = d.apps; S.fullscreen = d.fullscreen; S.version = d.version; S.platform = d.platform;
    applyLang(); tickClock(); setInterval(syncSystem, 30000); hints();
    requestAnimationFrame(padLoop);
    sfx.boot();
    setTimeout(finishBoot, matchMedia('(prefers-reduced-motion: reduce)').matches ? 500 : 2400);
    loadStore().then(() => { if (S.page === 'home') renderInfoIfStore(); });
    refreshAccount();
    start3D();
    S.webgpu = await detectWebGPU();
    S.gpu = await window.fsapi.gpu();
  });
})();
