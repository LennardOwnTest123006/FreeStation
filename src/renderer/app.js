'use strict';
(function () {
  var TABS = ['library', 'publish', 'settings'];
  var RTL = { ar: 1, he: 1, fa: 1, ur: 1 };
  var $ = function (id) { return document.getElementById(id); };
  var S = {
    lang: 'en', sound: true, fullscreen: true, saves: {}, games: [], locales: {}, version: '',
    tab: 'library', rows: [], r: 1, cols: [0, 0, 0, 0, 0, 0], inGame: null, rtl: false, started: false,
  };

  /* ---------- Texte ---------- */
  function t(key) {
    var l = S.locales[S.lang], en = S.locales.en || {};
    return (l && l[key]) || en[key] || key;
  }
  function pick(v) {
    if (typeof v === 'string') return v;
    if (!v) return '';
    var base = S.lang.split('-')[0];
    return v[S.lang] || v[base] || v.en || Object.keys(v).map(function (k) { return v[k]; })[0] || '';
  }
  function langName(code) {
    try { return new Intl.DisplayNames([code], { type: 'language' }).of(code); } catch (e) { return code; }
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  /* ---------- Ton (synthetisch, keine Dateien nötig) ---------- */
  var ac = null;
  function tone(freq, when, dur, type, vol) {
    if (!S.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + (when || 0);
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.05);
    } catch (e) { /* ohne Ton weiterlaufen */ }
  }
  var sfx = {
    chime: function () { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, i * 0.16, 0.9, 'triangle', 0.06); }); },
    tick: function () { tone(1200, 0, 0.05, 'square', 0.015); },
    ok: function () { tone(660, 0, 0.09, 'triangle', 0.05); tone(990, 0.08, 0.14, 'triangle', 0.05); },
    back: function () { tone(520, 0, 0.08, 'triangle', 0.04); tone(390, 0.07, 0.12, 'triangle', 0.04); },
  };

  /* ---------- Fokus und Navigation ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function currentEl() { var row = S.rows[S.r]; return row ? row[clamp(S.cols[S.r] || 0, 0, row.length - 1)] : null; }
  function applyFocus(silent) {
    var old = document.querySelectorAll('.focused');
    for (var i = 0; i < old.length; i++) old[i].classList.remove('focused');
    var e = currentEl();
    if (!e) return;
    e.classList.add('focused');
    try { e.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (x) {}
    if (e.onFocusEl) e.onFocusEl();
    if (!silent) sfx.tick();
  }
  function focusEl(target) {
    for (var r = 0; r < S.rows.length; r++) {
      var c = S.rows[r].indexOf(target);
      if (c >= 0) { if (S.r === r && S.cols[r] === c) return; S.r = r; S.cols[r] = c; applyFocus(); return; }
    }
  }
  function move(dx, dy) {
    if (S.inGame || !S.started) return;
    if (S.rtl) dx = -dx;
    if (dy) {
      var r = S.r + dy;
      while (r > 0 && r < S.rows.length && !S.rows[r].length) r += dy;
      r = clamp(r, 0, S.rows.length - 1);
      if (!S.rows[r].length) return;
      S.r = r; S.cols[r] = clamp(S.cols[r] || 0, 0, S.rows[r].length - 1);
      applyFocus();
    } else if (dx) {
      var row = S.rows[S.r]; if (!row.length) return;
      var c = clamp((S.cols[S.r] || 0) + dx, 0, row.length - 1);
      if (c === S.cols[S.r]) return;
      S.cols[S.r] = c;
      if (S.r === 0) { switchTab(TABS[c], true); return; }
      applyFocus();
    }
  }
  function activate() {
    var e = currentEl();
    if (!e) return;
    if (S.r === 0) { move(0, 1); return; }
    if (e.onActivate) { sfx.ok(); e.onActivate(); }
  }
  function back() {
    if (S.inGame) { closeGame(); return; }
    if (S.r !== 0) { S.r = 0; S.cols[0] = TABS.indexOf(S.tab); applyFocus(); sfx.back(); }
  }

  /* ---------- Reiter und Ansichten ---------- */
  function buildTabs() {
    var nav = $('tabs'); nav.textContent = '';
    var els = TABS.map(function (id, i) {
      var b = el('button', 'tab' + (id === S.tab ? ' active' : ''), t(id)); b.type = 'button'; b.setAttribute('role', 'tab');
      b.onclick = function () { S.cols[0] = i; switchTab(id, false); S.r = 1; S.cols[1] = 0; applyFocus(true); sfx.ok(); };
      b.addEventListener('mousemove', function (e) { if ((e.movementX || e.movementY) && S.r === 0) focusEl(b); });
      nav.appendChild(b); return b;
    });
    S.rows[0] = els;
  }
  function switchTab(id, keepOnTabs) {
    S.tab = id; S.cols[0] = TABS.indexOf(id);
    if (keepOnTabs) S.r = 0;
    buildTabs(); buildView(); applyFocus(true); sfx.tick();
  }
  function buildView() {
    var stage = $('stage'); stage.textContent = '';
    var v = el('div', 'view'); stage.appendChild(v);
    var rows = S.tab === 'library' ? viewLibrary(v) : S.tab === 'publish' ? viewPublish(v) : viewSettings(v);
    S.rows = [S.rows[0]].concat(rows);
    S.r = clamp(S.r, 0, S.rows.length - 1);
    for (var i = 1; i < 6; i++) if (!S.rows[i]) S.rows[i] = [];
    S.cols[S.r] = clamp(S.cols[S.r] || 0, 0, Math.max(0, S.rows[S.r].length - 1));
  }
  function hook(node, rowFocus) {
    node.addEventListener('mousemove', function (e) { if (e.movementX || e.movementY) focusEl(node); });
    node.addEventListener('click', function () { focusEl(node); activate(); });
    return node;
  }

  function viewLibrary(v) {
    var row = el('div', 'row'); v.appendChild(row);
    var details = el('div', 'details'); v.appendChild(details);
    if (!S.games.length) { row.appendChild(el('div', 'empty', t('addGameInfo'))); return [[]]; }
    var tiles = S.games.map(function (g) {
      var tile = el('div', 'tile'); tile.setAttribute('role', 'button'); tile.tabIndex = -1;
      var art = el('div', 'art');
      var letter = pick(g.title).charAt(0).toUpperCase(); art.appendChild(el('span', '', letter));
      if (g.icon) { var im = el('img'); im.src = g.icon; im.alt = ''; im.draggable = false; art.appendChild(im); }
      art.appendChild(el('span', 'badge', t('free')));
      tile.appendChild(art); tile.appendChild(el('div', 'name', pick(g.title)));
      tile.onFocusEl = function () { showDetails(details, g); };
      tile.onActivate = function () { launch(g); };
      row.appendChild(hook(tile)); return tile;
    });
    return [tiles];
  }
  function showDetails(box, g) {
    box.textContent = '';
    var left = el('div'); left.appendChild(el('h2', '', pick(g.title))); left.appendChild(el('p', '', pick(g.description)));
    var meta = el('div', 'meta');
    [t('by') + ' ' + g.author, g.license, (g.ageRating === 0 ? '0+' : g.ageRating + '+'), 'v' + g.version].forEach(function (x) { meta.appendChild(el('span', 'chip', x)); });
    left.appendChild(meta); box.appendChild(left);
    box.appendChild(el('div', 'playhint', '▶ ' + t('play')));
  }

  function viewPublish(v) {
    var p = el('div', 'panel'); v.appendChild(p);
    p.appendChild(el('h2', '', t('publish')));
    p.appendChild(el('p', '', t('addGameInfo')));
    var chips = el('div', 'meta');
    ['price = 0', 'free license', 'offline only', 'no ads', 'no purchases'].forEach(function (x) { chips.appendChild(el('span', 'chip', '✓ ' + x)); });
    p.appendChild(chips);
    var out = el('div'); out.id = 'addResult';
    var btn = el('button', 'btn', '+ ' + t('addGame')); btn.type = 'button';
    btn.onActivate = function () {
      window.fsapi.addGame().then(function (res) {
        out.textContent = '';
        if (!res || res.canceled) return;
        var box = el('div', 'result ' + (res.ok ? 'ok' : 'bad'));
        box.appendChild(el('b', '', res.ok ? t('added') : t('rejected')));
        var list = (res.ok ? res.warnings : res.errors) || [];
        if (list.length) { var ul = el('ul'); list.forEach(function (x) { ul.appendChild(el('li', '', x)); }); box.appendChild(ul); }
        out.appendChild(box);
        if (res.ok) { S.games = res.games; sfx.chime(); toast(t('added') + ': ' + pick(res.game.title)); }
      });
    };
    p.appendChild(hook(btn)); p.appendChild(out);
    return [[btn]];
  }

  function viewSettings(v) {
    var p = el('div', 'panel'); v.appendChild(p);
    p.appendChild(el('h2', '', t('settings')));
    var s1 = el('div', 'setting'); s1.appendChild(el('label', '', t('language')));
    var strip = el('div', 'langs'); s1.appendChild(strip); p.appendChild(s1);
    var codes = Object.keys(S.locales);
    var chips = codes.map(function (code) {
      var b = el('button', 'lang' + (code === S.lang ? ' sel' : ''), langName(code)); b.type = 'button'; b.lang = code;
      b.onActivate = function () { setLang(code); };
      strip.appendChild(hook(b)); return b;
    });
    function toggle(label, on, fn) {
      var b = el('button', 'toggle' + (on ? ' on' : '')); b.type = 'button';
      b.appendChild(el('span', '', label)); b.appendChild(el('i'));
      b.onActivate = function () { fn(); }; return hook(b);
    }
    var fsT = toggle(t('fullscreen') + '  (F11)', S.fullscreen, function () {
      window.fsapi.setFullscreen(!S.fullscreen).then(function (on) { S.fullscreen = on; window.fsapi.setSettings({ fullscreen: on }); fsT.classList.toggle('on', on); });
    });
    var sdT = toggle(t('sound'), S.sound, function () { S.sound = !S.sound; window.fsapi.setSettings({ sound: S.sound }); sdT.classList.toggle('on', S.sound); if (S.sound) sfx.ok(); });
    var q = el('button', 'btn', t('quit')); q.type = 'button'; q.onActivate = function () { window.fsapi.quit(); }; hook(q);
    p.appendChild(fsT); p.appendChild(sdT); p.appendChild(q);
    var cur = codes.indexOf(S.lang); S.cols[1] = cur < 0 ? 0 : cur;
    return [chips, [fsT], [sdT], [q]];
  }

  function setLang(code) {
    S.lang = code; S.rtl = !!RTL[code.split('-')[0]];
    document.documentElement.lang = code; document.documentElement.dir = S.rtl ? 'rtl' : 'ltr';
    window.fsapi.setSettings({ lang: code });
    rebuildAll();
  }
  function rebuildAll() {
    buildTabs(); buildView(); hints(); tickClock(); applyFocus(true);
  }
  function hints() {
    var h = $('hints'); h.textContent = t('hintNav') + '  ·  F11: ' + t('fullscreen');
    h.appendChild(el('span', 'ver', '   ·   FreeStation v' + S.version));
    $('gameBack').textContent = '✕ ' + t('back'); $('gameHint').textContent = t('hintExit');
    $('bootTag').textContent = t('tagline');
  }

  /* ---------- Spiel starten und beenden ---------- */
  var barTimer = null;
  function showBar() { var b = $('gameBar'); b.classList.add('show'); clearTimeout(barTimer); barTimer = setTimeout(function () { b.classList.remove('show'); }, 3500); }
  function launch(g) {
    var strings = {};
    ['score', 'best', 'start', 'gameOver', 'win'].forEach(function (k) { strings[k] = t(k); });
    var entry = g.entry.split('/').map(encodeURIComponent).join('/');
    var url = 'fsgame://' + g.id + '/' + entry + '?lang=' + encodeURIComponent(S.lang) +
      '&t=' + encodeURIComponent(JSON.stringify(strings)) + '&s=' + encodeURIComponent(JSON.stringify(S.saves[g.id] || {}));
    S.inGame = g; $('game').hidden = false; $('frame').src = url; window.fsapi.gameOpen(true); showBar();
  }
  function closeGame() {
    if (!S.inGame) return;
    S.inGame = null; $('frame').src = 'about:blank'; $('game').hidden = true; window.fsapi.gameOpen(false);
    window.focus(); sfx.back();
  }
  window.addEventListener('message', function (ev) {
    if (!S.inGame || ev.source !== $('frame').contentWindow || !ev.data || ev.data.type !== 'fs-save') return;
    var d = ev.data.data; if (!d || typeof d !== 'object') return;
    var id = S.inGame.id; S.saves[id] = Object.assign({}, S.saves[id], d);
    window.fsapi.saveGame(id, d);
  });
  $('frame').addEventListener('load', function () { if (S.inGame) $('frame').focus(); });
  $('gameBack').addEventListener('click', closeGame);
  var strip = el('div'); strip.style.cssText = 'position:absolute;top:0;left:0;right:0;height:44px;z-index:1';
  strip.addEventListener('mousemove', showBar); $('game').appendChild(strip);

  var toastTimer = null;
  function toast(msg) { var n = $('toast'); n.textContent = msg; n.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { n.hidden = true; }, 2800); }

  /* ---------- Tastatur ---------- */
  window.addEventListener('keydown', function (e) {
    if (!S.started) { skipBoot(); return; }
    if (S.inGame) return; // Esc lang drücken beendet das Spiel (macht der Hauptprozess)
    var k = e.key, used = true;
    if (k === 'ArrowLeft') move(-1, 0); else if (k === 'ArrowRight') move(1, 0);
    else if (k === 'ArrowUp') move(0, -1); else if (k === 'ArrowDown') move(0, 1);
    else if (k === 'Enter' || k === ' ') activate();
    else if (k === 'Escape' || k === 'Backspace') back();
    else if (k === 'PageUp') { var i = TABS.indexOf(S.tab); if (i > 0) switchTab(TABS[i - 1], false); }
    else if (k === 'PageDown') { var j = TABS.indexOf(S.tab); if (j < TABS.length - 1) switchTab(TABS[j + 1], false); }
    else used = false;
    if (used) e.preventDefault();
  });

  /* ---------- Gamepad ---------- */
  var prev = {}, held = {}, comboStart = 0;
  function padLoop(now) {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [], p = null;
    for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { p = pads[i]; break; }
    $('pad').classList.toggle('on', !!p);
    if (p) {
      var b = function (n) { return !!(p.buttons[n] && p.buttons[n].pressed); };
      if (S.inGame) {
        if (b(8) && b(9)) { comboStart = comboStart || now; if (now - comboStart > 700) { comboStart = 0; closeGame(); } } else comboStart = 0;
      } else if (S.started) {
        var ax = p.axes[0] || 0, ay = p.axes[1] || 0;
        var dirs = { l: b(14) || ax < -0.55, r: b(15) || ax > 0.55, u: b(12) || ay < -0.55, d: b(13) || ay > 0.55 };
        Object.keys(dirs).forEach(function (d) {
          if (!dirs[d]) { held[d] = 0; return; }
          if (!held[d]) { held[d] = now + 380; fire(d); } else if (now >= held[d]) { held[d] = now + 110; fire(d); }
        });
        var edge = function (n, fn) { var cur = b(n); if (cur && !prev[n]) fn(); prev[n] = cur; };
        edge(0, activate); edge(1, back);
        edge(4, function () { var i2 = TABS.indexOf(S.tab); if (i2 > 0) switchTab(TABS[i2 - 1], false); });
        edge(5, function () { var i3 = TABS.indexOf(S.tab); if (i3 < TABS.length - 1) switchTab(TABS[i3 + 1], false); });
      } else if (b(0) || b(9)) skipBoot();
    }
    requestAnimationFrame(padLoop);
  }
  function fire(d) { if (d === 'l') move(-1, 0); else if (d === 'r') move(1, 0); else if (d === 'u') move(0, -1); else move(0, 1); }

  /* ---------- Uhr ---------- */
  function tickClock() {
    var d = new Date(), s;
    try { s = d.toLocaleTimeString(S.lang, { hour: '2-digit', minute: '2-digit' }); } catch (e) { s = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
    $('clock').textContent = s;
  }

  /* ---------- Hintergrund: weiche Farbwolken ---------- */
  var bg = $('bg'), g2 = bg.getContext('2d'), blobs = [
    { c: '255,138,31', x: .15, y: .25, r: .42, sx: .13, sy: .17, a: .0 },
    { c: '139,92,246', x: .75, y: .2, r: .5, sx: .1, sy: .12, a: 1.7 },
    { c: '61,220,132', x: .5, y: .9, r: .38, sx: .15, sy: .09, a: 3.1 },
    { c: '139,92,246', x: .1, y: .85, r: .36, sx: .08, sy: .14, a: 4.4 },
    { c: '255,138,31', x: .9, y: .75, r: .34, sx: .12, sy: .1, a: 5.2 },
  ], reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sizeBg() { var dpr = Math.min(window.devicePixelRatio || 1, 1.5); bg.width = innerWidth * dpr; bg.height = innerHeight * dpr; g2.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function drawBg(ts) {
    if (!S.inGame) {
      var w = innerWidth, h = innerHeight, t0 = ts / 1000;
      g2.globalCompositeOperation = 'source-over'; g2.fillStyle = '#0f0a1a'; g2.fillRect(0, 0, w, h);
      g2.globalCompositeOperation = 'lighter';
      blobs.forEach(function (b) {
        var x = (b.x + Math.sin(t0 * b.sx + b.a) * .12) * w, y = (b.y + Math.cos(t0 * b.sy + b.a) * .1) * h, r = b.r * Math.max(w, h);
        var g = g2.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(' + b.c + ',.20)'); g.addColorStop(1, 'rgba(' + b.c + ',0)');
        g2.fillStyle = g; g2.fillRect(0, 0, w, h);
      });
    }
    if (!reduce) requestAnimationFrame(drawBg);
  }

  /* ---------- Start ---------- */
  function skipBoot() {
    if (S.started) return; S.started = true;
    $('app').hidden = false; $('boot').classList.add('out');
    setTimeout(function () { $('boot').hidden = true; }, 700);
    S.r = 1; applyFocus(true);
  }
  window.addEventListener('resize', function () { sizeBg(); if (reduce) drawBg(0); });
  window.fsapi.onExitGame(closeGame);
  window.fsapi.onFullscreen(function (on) { S.fullscreen = on; });
  window.addEventListener('click', function () { if (!S.started) skipBoot(); });

  window.fsapi.boot().then(function (d) {
    S.locales = d.locales; S.games = d.games; S.saves = d.settings.saves || {}; S.sound = d.settings.sound !== false;
    S.fullscreen = d.fullscreen; S.version = d.version; S.lang = S.locales[d.settings.lang] ? d.settings.lang : 'en';
    S.rtl = !!RTL[S.lang.split('-')[0]];
    document.documentElement.lang = S.lang; document.documentElement.dir = S.rtl ? 'rtl' : 'ltr';
    sizeBg(); requestAnimationFrame(drawBg);
    buildTabs(); buildView(); hints(); tickClock(); setInterval(tickClock, 15000);
    requestAnimationFrame(padLoop);
    sfx.chime();
    setTimeout(skipBoot, reduce ? 600 : 2600);
  });
})();
