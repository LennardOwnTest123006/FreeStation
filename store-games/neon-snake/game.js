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
  var N = 20, cell = 20, ox = 0, oy = 0;
  var snake, dir, next, food, score = 0, best = FS.saved.best || 0, state = 'ready', last = 0, step = 120, acc = 0, pulse = 0, parts = [];
  function layout() { cell = Math.floor(Math.min(R.width - 60, R.height - 120) / N); ox = Math.floor((R.width - cell * N) / 2); oy = Math.floor((R.height - cell * N) / 2) + 20; }
  function reset() { snake = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }]; dir = { x: 1, y: 0 }; next = []; score = 0; step = 120; place(); }
  function place() { do { food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; } while (snake.some(function (s) { return s.x === food.x && s.y === food.y; })); }
  function turn(x, y) {
    var d = next.length ? next[next.length - 1] : dir;
    if ((x && d.x === -x) || (y && d.y === -y) || (x === d.x && y === d.y)) return;
    if (next.length < 3) next.push({ x: x, y: y });
  }
  function begin() { if (state !== 'play') { reset(); state = 'play'; hideMsg(); } }
  function title() { showMsg(state === 'over' ? FS.t('gameOver') : 'Neon Snake', FS.t('start'), ['← ↑ → ↓', FS.keys('Enter')]); }
  addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a') turn(-1, 0); else if (k === 'ArrowRight' || k === 'd') turn(1, 0);
    else if (k === 'ArrowUp' || k === 'w') turn(0, -1); else if (k === 'ArrowDown' || k === 's') turn(0, 1);
    else if (k === 'Enter' || k === ' ') begin();
    if (k.indexOf('Arrow') === 0 || k === ' ') e.preventDefault();
  });
  addEventListener('pointerdown', function () { if (state !== 'play') begin(); });
  function tick() {
    if (next.length) dir = next.shift();
    var h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || snake.some(function (s) { return s.x === h.x && s.y === h.y; })) {
      state = 'over'; FS.rumble(1, 0.7, 320); FS.sound('lose'); if (score > best) { best = score; FS.save({ best: best }); } title(); return;
    }
    snake.unshift(h);
    if (h.x === food.x && h.y === food.y) {
      score++; step = Math.max(55, step - 3); pulse = 1; FS.rumble(0.15, 0.45, 60); FS.sound('coin');
      if (score === 1) FS.award('first-orb'); if (score === 10) FS.award('score-10'); if (score === 25) FS.award('score-25');
      for (var i = 0; i < 14; i++) parts.push({ x: food.x, y: food.y, vx: (Math.random() - .5) * 8, vy: (Math.random() - .5) * 8, life: 1 });
      place();
    } else snake.pop();
  }
  function draw(dt) {
    layout();
    R.begin('#0b0b10');
    R.rect(ox - 10, oy - 10, cell * N + 20, cell * N + 20, '#16161e', 18);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if ((x + y) % 2) R.rect(ox + x * cell, oy + y * cell, cell, cell, '#1b1b25', 2);
    if (snake) {
      var fr = cell * (0.32 + 0.06 * Math.sin(performance.now() / 160));
      R.circle(ox + (food.x + .5) * cell, oy + (food.y + .5) * cell, fr, '#ff8a1f', cell * 0.9);
      for (var i = snake.length - 1; i >= 0; i--) {
        var s = snake[i], t = i / Math.max(1, snake.length - 1), pad = 2 + t * 2;
        R.rect(ox + s.x * cell + pad, oy + s.y * cell + pad, cell - pad * 2, cell - pad * 2, i ? [0.24 - t * 0.1, 0.86 - t * 0.3, 0.52 - t * 0.15, 1] : '#b6ffd6', 6, i ? 0 : cell * 0.6);
      }
      parts.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.8; if (p.life > 0) R.circle(ox + (p.x + .5) * cell, oy + (p.y + .5) * cell, cell * 0.12 * p.life, [1, 0.54, 0.12, p.life], cell * 0.3); });
      parts = parts.filter(function (p) { return p.life > 0; });
    }
    if (pulse > 0) { R.rect(ox - 10, oy - 10, cell * N + 20, cell * N + 20, [0.55, 0.36, 0.96, pulse * 0.12], 18); pulse -= dt * 3; }
    R.end();
  }
  function loop(t) {
    var dt = Math.min(0.05, (t - last) / 1000); last = t;
    var p = FS.pad();
    if (p.aPressed || p.startPressed) begin();
    if (p.xPressed) turn(p.xPressed, 0); else if (p.yPressed) turn(0, p.yPressed);
    if (state === 'play' && !FS.paused) { acc += dt * 1000; while (acc >= step) { acc -= step; if (state === 'play') tick(); } }
    setHud(FS.t('score') + '  ' + score, FS.t('best') + '  ' + best);
    draw(dt); requestAnimationFrame(loop);
  }
  FS.ready(function () {
    FSGPU.create2D(cv).then(function (r) { R = r; document.getElementById('gpu').textContent = r.backend; reset(); title(); requestAnimationFrame(function (t) { last = t; loop(t); }); });
  });
})();
