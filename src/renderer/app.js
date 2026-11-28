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
    if (S.inGame) return null;
    return $(S.page);
  }
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  function focusables() { const root = layerRoot(); return root ? [...root.querySelectorAll('.f')].filter(visible) : []; }
  function setFocus(e, silent) {
    if (!e) return;
    if (S.focus && S.focus !== e) S.focus.classList.remove('focused');
    S.focus = e; e.classList.add('focused');
    if (e.dataset.group) S.groupMem[e.dataset.group] = e;
    try { e.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); } catch (x) {}
    if (e._onFocus) e._onFocus();
    if (!silent) sfx.move();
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
    if (S.inGame) return;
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
    if (S.tab === 'media') return S.apps.map((a) => ({ kind: 'app', a }));
    return [{ kind: 'add' }].concat(S.games.map((g) => ({ kind: 'game', g })), [{ kind: 'library' }]);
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
    else art.appendChild(svgEl(item.kind === 'add' ? I.plus : item.kind === 'library' ? I.grid : I.remote));
    return art;
  }
  function itemName(item) {
    return item.kind === 'game' ? item.g.title : item.kind === 'add' ? t('publish') : item.kind === 'library' ? t('library') : item.a.name;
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
    else if (item.kind === 'add') showPage('publish');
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
      actions.appendChild(btn('btn round', '…', () => showPage('library'), 'actions'));
    } else if (item.kind === 'add') {
      box.appendChild(el('div', 'name', t('publish'))); box.appendChild(el('p', 'desc', t('addGameInfo')));
      actions.appendChild(btn('btn', '+ ' + t('addGame'), () => showPage('publish'), 'actions'));
    } else if (item.kind === 'library') {
      box.appendChild(el('div', 'name', t('library')));
      meta.appendChild(el('span', 'pill free', t('free'))); meta.appendChild(el('span', '', S.games.length + ' ' + t('games'))); box.appendChild(meta);
      actions.appendChild(btn('btn', t('library'), () => showPage('library'), 'actions'));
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
    ['← ↑ → ↓', 'Enter / A', 'Esc / B'].forEach((x) => wrap.appendChild(el('span', 'key', x)));
    if (has('mouse')) { const k = el('span', 'key'); k.appendChild(svgEl(I.mouse)); k.querySelector('svg').style.cssText = 'width:16px;height:16px;vertical-align:-3px'; wrap.appendChild(k); }
    const box = el('div'); box.style.cssText = 'display:flex;flex-direction:column;gap:10px';
    box.appendChild(wrap); box.appendChild(el('p', '', t('hintExit'))); return box;
  }
  function renderCards(item) {
    const c = $('cards'); c.textContent = '';
    if (item.kind === 'game') {
      const g = item.g;
      c.appendChild(card(g.title, pick(g.description)));
      c.appendChild(card(t('tutorial'), controlsCard(g)));
      const own = gameLangOwn(g);
      const langs = (g.locales || []).map((x) => langName(x, S.lang)).join(', ');
      c.appendChild(card(t('language'), (own ? t('gameLangOwn') : t('gameLangFs')) + (langs ? ' · ' + langs : '')));
    } else if (item.kind === 'app') {
      c.appendChild(card(t('remotePlay'), 'chiaki-ng · PS4 / PS5 Remote Play · ' + item.a.license));
      c.appendChild(card(t('tutorial'), controlsCard(null)));
    }
  }

  /* ---------- Seiten ---------- */
  function showPage(p) {
    ['home', 'library', 'settings', 'publish'].forEach((id) => { $(id).hidden = id !== p; });
    S.page = p; S.focus = null;
    if (p === 'home') { renderHome(); setFocus($('shelf').querySelector('.tile.sel'), true); }
    else if (p === 'library') renderLibrary();
    else if (p === 'settings') renderSettings();
    else if (p === 'publish') renderPublish();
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
      const bar = el('div', 'bar', g.title); bar.appendChild(el('small', '', [t('free'), dimLabel(g), g.graphics && g.graphics.api === 'webgpu' ? 'WebGPU' : ''].filter(Boolean).join(' · ')));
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
        if (res.ok) { S.games = res.games; sfx.open(); toast(t('added') + ': ' + res.game.title); }
      });
    }, 'pub');
    add.dataset.default = '1'; add.style.alignSelf = 'flex-start';
    b.appendChild(add); b.appendChild(out);
  }

  /* ---------- Einstellungen ---------- */
  const CATS = ['language', 'display', 'sound', 'remote', 'tutorial', 'system'];
  function catName(c) { return c === 'language' ? t('language') : c === 'display' ? t('display') : c === 'sound' ? t('sound') : c === 'remote' ? t('remotePlay') : c === 'tutorial' ? t('tutorial') : 'FreeStation'; }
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
    } else if (c === 'display') {
      body.appendChild(toggleRow(t('fullscreen') + '  (F11)', S.fullscreen, async () => {
        S.fullscreen = await window.fsapi.setFullscreen(!S.fullscreen); await saveSettings({ fullscreen: S.fullscreen }); renderSetBody(); refocus();
      }));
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
      '&t=' + encodeURIComponent(JSON.stringify(strings)) + '&s=' + encodeURIComponent(JSON.stringify((S.settings.saves || {})[g.id] || {}));
    closeQuick(true);
    S.inGame = g; $('game').hidden = false; $('game').classList.remove('dim');
    $('frame').src = url; window.fsapi.gameOpen(true); sfx.open();
    $('gameHint').textContent = t('tutHome') + '  ·  ' + t('hintExit');
    $('gameBar').classList.add('show'); clearTimeout(barTimer); barTimer = setTimeout(() => $('gameBar').classList.remove('show'), 4200);
  }
  function quitGame() {
    if (!S.inGame) return;
    S.inGame = null; $('frame').src = 'about:blank'; $('game').hidden = true; window.fsapi.gameOpen(false);
    closeQuick(true); window.focus(); sfx.back(); S.focus = null; ensureFocus();
  }
  function postGame(type) { try { $('frame').contentWindow.postMessage({ type }, '*'); } catch (e) {} }
  window.addEventListener('message', (ev) => {
    if (!S.inGame || ev.source !== $('frame').contentWindow || !ev.data || ev.data.type !== 'fs-save') return;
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
    if (S.inGame) {
      const g = S.inGame;
      q.appendChild(el('div', 'q-title', g.title));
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
    q.focus(); S.focus = null; ensureFocus(); sfx.open();
  }
  function closeQuick(silent) {
    const q = $('quick'); if (q.hidden) return;
    q.hidden = true; q.textContent = ''; S.focus = null;
    if (S.inGame) { $('game').classList.remove('dim'); postGame('fs-resume'); $('frame').focus(); }
    else ensureFocus();
    if (!silent) sfx.back();
  }
  function toggleQuick() { if (!$('tutorial').hidden || !S.started) return; if ($('quick').hidden) openQuick(); else closeQuick(); }
  $('btnQuick')._act = toggleQuick; $('btnQuick').dataset.group = 'top';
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
    [['A', 'OK'], ['B', t('back')], ['F1', t('home')]].forEach(([k, l]) => { const s = el('span'); s.appendChild(el('b', '', k)); s.appendChild(document.createTextNode(l)); h.appendChild(s); });
  }
  function tickClock() {
    let s; try { s = new Date().toLocaleTimeString(S.lang, { hour: '2-digit', minute: '2-digit' }); } catch (e) { s = new Date().toLocaleTimeString(); }
    $('clock').textContent = s;
  }
  let toastTimer = null;
  function toast(msg) { const n = $('toast'); n.textContent = msg; n.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { n.hidden = true; }, 2800); }

  /* ---------- Eingabe: Tastatur ---------- */
  window.addEventListener('keydown', (e) => {
    if (!S.started) { finishBoot(); return; }
    if (S.inGame && $('quick').hidden) return; // im Spiel bekommt das Spiel die Tasten
    const k = e.key; let used = true;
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
    if (p) {
      const b = (n) => !!(p.buttons[n] && p.buttons[n].pressed);
      const edge = (n, fn) => { const c = b(n); if (c && !prev[n]) fn(); prev[n] = c; };
      edge(16, toggleQuick);
      if (S.inGame && $('quick').hidden) {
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

  /* ---------- Start ---------- */
  function finishBoot() {
    if (S.started) return; S.started = true;
    $('app').hidden = false; $('boot').classList.add('out');
    setTimeout(() => { $('boot').hidden = true; }, 800);
    showPage('home');
    if (!S.settings.tutorialDone) openTutorial();
  }
  window.fsapi.onExitGame(quitGame);
  window.fsapi.onHome(toggleQuick);
  window.fsapi.onFullscreen((on) => { S.fullscreen = on; });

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
    S.settings = d.settings; S.lang = d.lang; S.systemLang = d.systemLang; S.locales = d.locales; S.gameKeys = d.gameKeys;
    S.games = d.games; S.apps = d.apps; S.fullscreen = d.fullscreen; S.version = d.version; S.platform = d.platform;
    applyLang(); tickClock(); setInterval(tickClock, 10000); hints();
    requestAnimationFrame(padLoop);
    sfx.boot();
    setTimeout(finishBoot, matchMedia('(prefers-reduced-motion: reduce)').matches ? 500 : 2400);
    S.webgpu = await detectWebGPU();
    S.gpu = await window.fsapi.gpu();
  });
})();
