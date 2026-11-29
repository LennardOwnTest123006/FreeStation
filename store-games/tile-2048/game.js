/* 2048 für FreeStation – eigener Code von Lennard Pahl (CC BY-NC 4.0), Aussehen wie Banner und Logo. */
(function () {
  'use strict';
  var N = 4, GAP = 0.018, SZ = 0.2275; // Anteile der Brettbreite
  var COLORS = { 2: '#3a3550', 4: '#4a3f6b', 8: '#ff8a1f', 16: '#ff6a3d', 32: '#8b5cf6', 64: '#6d28d9', 128: '#3ddc84', 256: '#2bb56a', 512: '#ffd23f', 1024: '#f472b6', 2048: '#ffffff' };
  var $ = function (id) { return document.getElementById(id); };
  var board = $('board'), msg = $('msg'), grid, tiles, score = 0, best = 0, won = false, over = false, busy = 0, uid = 0, started = false;

  function pos(i) { return (GAP + i * (SZ + GAP)); }
  function place(el, r, c) { var s = board.clientWidth; el.style.transform = 'translate(' + pos(c) * s + 'px,' + pos(r) * s + 'px)'; }
  function paint(t) {
    var v = t.v, el = t.el; el.style.background = COLORS[v] || '#ffffff'; el.style.color = v >= 2048 ? '#111' : '#fff';
    var d = String(v).length, s = board.clientWidth; el.firstChild.textContent = v;
    el.style.fontSize = (d <= 2 ? 0.095 : d === 3 ? 0.075 : 0.058) * s + 'px';
    el.style.boxShadow = v >= 2048 ? '0 0 ' + 0.05 * s + 'px rgba(255,255,255,.55)' : 'none';
  }
  function mk(r, c, v, cls) {
    var el = document.createElement('div'); el.className = 'tile ' + (cls || ''); el.appendChild(document.createElement('span'));
    var t = { id: ++uid, v: v, r: r, c: c, el: el }; paint(t); place(el, r, c); board.insertBefore(el, msg); return t;
  }
  function build() {
    for (var i = 0; i < N * N; i++) { var d = document.createElement('div'); d.className = 'cell'; place(d, Math.floor(i / N), i % N); board.insertBefore(d, msg); }
  }
  function clear() { var all = board.querySelectorAll('.tile'); for (var i = 0; i < all.length; i++) all[i].remove(); }
  function emptyCells() { var e = []; for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!grid[r][c]) e.push([r, c]); return e; }
  function spawn() {
    var e = emptyCells(); if (!e.length) return; var p = e[Math.floor(Math.random() * e.length)];
    var t = mk(p[0], p[1], Math.random() < 0.9 ? 2 : 4, 'new'); grid[p[0]][p[1]] = t;
  }
  function hud() { $('score').textContent = score; $('best').textContent = best || 0; }
  function show(title, text, btn) {
    msg.hidden = false; msg.innerHTML = '';
    var h = document.createElement('h1'); h.textContent = title; var p = document.createElement('p'); p.textContent = text; var b = document.createElement('button'); b.className = 'btn'; b.textContent = btn;
    b.onclick = function () { if (over) newGame(); else { msg.hidden = true; } }; msg.appendChild(h); msg.appendChild(p); msg.appendChild(b);
  }
  function save() { FS.save({ best: best }); }
  function newGame() {
    clear(); grid = []; for (var r = 0; r < N; r++) grid.push([null, null, null, null]);
    score = 0; won = false; over = false; busy = 0; msg.hidden = true; spawn(); spawn(); hud();
  }
  function canMove() {
    if (emptyCells().length) return true;
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) { var v = grid[r][c].v; if ((c + 1 < N && grid[r][c + 1].v === v) || (r + 1 < N && grid[r + 1][c].v === v)) return true; }
    return false;
  }
  // dir: 0 links, 1 hoch, 2 rechts, 3 runter
  function move(dir) {
    if (over || busy || !msg.hidden) return; started = true;
    var dr = [0, -1, 0, 1][dir], dc = [-1, 0, 1, 0][dir], moved = false, gained = 0, absorbed = [], merged = [];
    var lock = []; for (var r0 = 0; r0 < N; r0++) lock.push([false, false, false, false]);
    var cells = []; for (var r1 = 0; r1 < N; r1++) for (var c1 = 0; c1 < N; c1++) cells.push([r1, c1]);
    cells.sort(function (x, y) { return dir === 0 ? x[1] - y[1] : dir === 1 ? x[0] - y[0] : dir === 2 ? y[1] - x[1] : y[0] - x[0]; });
    cells.forEach(function (rc) {
      var rr = rc[0], cc = rc[1];
      var t = grid[rr][cc]; if (!t) return;
      var nr = rr, nc = cc;
      while (true) {
        var tr = nr + dr, tc = nc + dc; if (tr < 0 || tc < 0 || tr >= N || tc >= N) break;
        var o = grid[tr][tc];
        if (!o) { nr = tr; nc = tc; continue; }
        if (o.v === t.v && !lock[tr][tc]) { nr = tr; nc = tc; } break;
      }
      if (nr === rr && nc === cc) return;
      var target = grid[nr][nc]; grid[rr][cc] = null; moved = true;
      if (target) { lock[nr][nc] = true; absorbed.push(t); merged.push(target); target.v *= 2; gained += target.v; t.r = nr; t.c = nc; place(t.el, nr, nc); }
      else { grid[nr][nc] = t; t.r = nr; t.c = nc; place(t.el, nr, nc); }
    });
    if (!moved) return;
    busy = 1; FS.sound(merged.length ? 'coin' : 'click'); if (merged.length) FS.rumble(0.15, 0.35, 45 + 20 * merged.length);
    score += gained; if (score > best) { best = score; } hud();
    setTimeout(function () {
      absorbed.forEach(function (t) { t.el.remove(); });
      merged.forEach(function (t) { paint(t); t.el.classList.remove('new'); t.el.classList.remove('bump'); void t.el.offsetWidth; t.el.classList.add('bump'); if (t.v === 2048) { FS.award('tile-2048'); } });
      spawn(); busy = 0; save();
      if (score >= 1000) FS.award('score-1000'); FS.award('first-game');
      var big = 0; for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (grid[r][c] && grid[r][c].v > big) big = grid[r][c].v;
      if (big >= 2048 && !won) { won = true; FS.sound('win'); FS.rumble(0.6, 0.6, 300); show('2048!', FS.t('win'), 'Keep going'); }
      else if (!canMove()) { over = true; FS.sound('lose'); FS.rumble(0.8, 0.4, 350); show(FS.t('gameOver'), FS.t('score') + ' ' + score, 'New game'); }
    }, 125);
  }
  var KEYS = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3, a: 0, w: 1, d: 2, s: 3, A: 0, W: 1, D: 2, S: 3 };
  addEventListener('keydown', function (e) {
    if (e.key in KEYS) { e.preventDefault(); move(KEYS[e.key]); }
    else if ((e.key === 'Enter' || e.key === ' ') && !msg.hidden) { e.preventDefault(); if (over) newGame(); else msg.hidden = true; }
    else if (e.key === 'r' || e.key === 'R') newGame();
  });
  var sx = 0, sy = 0, sd = false;
  addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; sd = true; });
  addEventListener('pointerup', function (e) {
    if (!sd) return; sd = false; var dx = e.clientX - sx, dy = e.clientY - sy, ax = Math.abs(dx), ay = Math.abs(dy);
    if (Math.max(ax, ay) < 28) return; move(ax > ay ? (dx > 0 ? 2 : 0) : (dy > 0 ? 3 : 1));
  });
  function loop() {
    if (!FS.paused) {
      var p = FS.pad();
      if (p.xPressed) move(p.xPressed < 0 ? 0 : 2); else if (p.yPressed) move(p.yPressed < 0 ? 1 : 3);
      if (p.startPressed) newGame();
      if (p.aPressed && !msg.hidden) { if (over) newGame(); else msg.hidden = true; }
    }
    requestAnimationFrame(loop);
  }
  function relayout() { if (!grid) return; var all = board.querySelectorAll('.cell'); for (var i = 0; i < all.length; i++) place(all[i], Math.floor(i / N), i % N); for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) { var t = grid[r][c]; if (t) { paint(t); place(t.el, r, c); } } }
  FS.ready(function () {
    best = FS.saved.best || 0; $('lScore').textContent = FS.t('score'); $('lBest').textContent = FS.t('best');
    $('hMove').innerHTML = '<b>←</b><b>↑</b><b>→</b><b>↓</b>'; $('hNew').innerHTML = '<b>' + FS.keys('Start') + '</b> New game';
    build(); newGame(); hud(); addEventListener('resize', relayout); requestAnimationFrame(loop);
    FS.autosave(function () { return null; });
  });
})();
