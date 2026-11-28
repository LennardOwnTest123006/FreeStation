(function () {
  'use strict';
  var hud = document.getElementById('hud'), msg = document.getElementById('msg');
  function setHud(l, r) { hud.textContent = ''; var a = document.createElement('span'), b = document.createElement('span'); a.textContent = l; b.textContent = r || ''; hud.appendChild(a); hud.appendChild(b); }
  function showMsg(title, line, keys) {
    msg.textContent = ''; msg.hidden = false;
    var h = document.createElement('h1'); h.textContent = title; msg.appendChild(h);
    if (line) { var p = document.createElement('p'); p.textContent = line; msg.appendChild(p); }
    if (keys) { var k = document.createElement('div'); k.className = 'keys'; keys.forEach(function (x) { var b = document.createElement('b'); b.textContent = x; k.appendChild(b); }); msg.appendChild(k); }
  }
  function hideMsg() { msg.hidden = true; }
  var cv = document.getElementById('c'), R = null;
  var COLS = ['#ff8a1f', '#a78bfa', '#3ddc84', '#ffd23f', '#38bdf8', '#f472b6', '#f87171', '#f5f5f7'];
  var KINDS = ['circle', 'triangle', 'box', 'diamond', 'ring', 'plus', 'star', 'hex'];
  var best = FS.saved.best || 0, cards = [], open = [], moves = 0, found = 0, cursor = 0, lock = false, state = 'ready', last = 0;
  var geo = { x: 0, y: 0, s: 100, g: 14 };
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function setup() {
    var ids = []; for (var i = 0; i < 8; i++) ids.push(i, i);
    cards = shuffle(ids).map(function (v) { return { v: v, open: false, done: false, flip: 0, pop: 0 }; });
    open = []; moves = 0; found = 0; cursor = 0; lock = false;
  }
  function newGame() { setup(); state = 'play'; hideMsg(); }
  function title() { showMsg(state === 'win' ? FS.t('win') : 'Pair Pop', state === 'win' ? FS.t('moves') + ': ' + moves : FS.t('start'), ['← ↑ → ↓', FS.keys('Enter')]); }
  function flip(i) {
    if (state !== 'play' || lock || FS.paused) return; var c = cards[i]; if (c.open || c.done) return;
    c.open = true; open.push(i); FS.rumble(0, 0.12, 25); FS.sound('click');
    if (open.length === 2) {
      moves++; lock = true; var a = cards[open[0]], b = cards[open[1]];
      setTimeout(function () {
        if (a.v === b.v) { a.done = b.done = true; a.pop = b.pop = 1; found++; FS.rumble(0.25, 0.5, 80); FS.sound('coin'); FS.award('first-pair'); }
        a.open = b.open = false; open = []; lock = false;
        if (found === 8) { state = 'win'; FS.rumble(0.6, 0.6, 320); FS.sound('win'); FS.award('win'); if (moves <= 14) FS.award('sharp-memory'); if (!best || moves < best) { best = moves; FS.save({ best: best }); } title(); }
      }, 620);
    }
  }
  function moveCursor(dx, dy) { var x = (cursor % 4 + dx + 4) % 4, y = (Math.floor(cursor / 4) + dy + 4) % 4; cursor = y * 4 + x; }
  addEventListener('keydown', function (e) {
    var k = e.key;
    if (state !== 'play') { if (k === 'Enter' || k === ' ') newGame(); return; }
    if (k === 'ArrowLeft') moveCursor(-1, 0); else if (k === 'ArrowRight') moveCursor(1, 0); else if (k === 'ArrowUp') moveCursor(0, -1); else if (k === 'ArrowDown') moveCursor(0, 1);
    else if (k === 'Enter' || k === ' ') flip(cursor); else return;
    e.preventDefault();
  });
  function hit(e) {
    var x = Math.floor((e.clientX - geo.x) / (geo.s + geo.g)), y = Math.floor((e.clientY - geo.y) / (geo.s + geo.g));
    return x >= 0 && x < 4 && y >= 0 && y < 4 ? y * 4 + x : -1;
  }
  addEventListener('pointermove', function (e) { var i = hit(e); if (i >= 0) cursor = i; });
  addEventListener('pointerdown', function (e) { if (state !== 'play') { newGame(); return; } var i = hit(e); if (i >= 0) { cursor = i; flip(i); } });
  function draw(dt) {
    var size = Math.min(R.width, R.height - 100); geo.g = Math.max(8, size * 0.025); geo.s = (size - geo.g * 3) / 4 * 0.92;
    var total = geo.s * 4 + geo.g * 3; geo.x = (R.width - total) / 2; geo.y = (R.height - total) / 2 + 24;
    R.begin('#0b0b10');
    R.circle(R.width / 2, R.height / 2, Math.max(R.width, R.height) * 0.45, [0.55, 0.36, 0.96, 0.05], Math.max(R.width, R.height) * 0.4);
    cards.forEach(function (c, i) {
      var target = c.open || c.done ? 1 : 0; c.flip += (target - c.flip) * Math.min(1, dt * 14); c.pop = Math.max(0, c.pop - dt * 2);
      var x = geo.x + (i % 4) * (geo.s + geo.g), y = geo.y + Math.floor(i / 4) * (geo.s + geo.g), s = geo.s;
      var w = s * Math.abs(Math.cos(c.flip * Math.PI)), cx = x + s / 2, cy = y + s / 2, face = c.flip > 0.5, grow = 1 + c.pop * 0.08;
      if (i === cursor && state === 'play') R.rect(x - 5, y - 5, s + 10, s + 10, '#ffffff', 20);
      R.rect(cx - w / 2 * grow, cy - s / 2 * grow, w * grow, s * grow, face ? (c.done ? '#1d2b22' : '#24242f') : '#2b2b36', 16, c.done && c.pop ? 18 : 0);
      if (face && w > 4) R.shape(KINDS[c.v], cx, cy, s * 0.3 * (w / s), COLS[c.v], 0, c.done ? 10 : 4);
      else if (w > 4) R.circle(cx, cy, s * 0.08 * (w / s), '#3a3a48');
    });
    R.end();
  }
  function loop(t) {
    var dt = Math.min(0.05, (t - last) / 1000); last = t; var p = FS.pad();
    if (state !== 'play') { if (p.aPressed || p.startPressed) newGame(); }
    else { if (p.xPressed) moveCursor(p.xPressed, 0); if (p.yPressed) moveCursor(0, p.yPressed); if (p.aPressed) flip(cursor); }
    setHud(FS.t('moves') + '  ' + moves, FS.t('best') + '  ' + (best || '–'));
    draw(dt); requestAnimationFrame(loop);
  }
  FS.ready(function () {
    FSGPU.create2D(cv).then(function (r) { R = r; document.getElementById('gpu').textContent = r.backend; setup(); title(); requestAnimationFrame(function (t) { last = t; loop(t); }); });
  });
})();
