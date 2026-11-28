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
  var W0 = 960, H0 = 600, S = 1, OX = 0, OY = 0;
  var COLORS = ['#ff8a1f', '#a78bfa', '#3ddc84', '#f5f5f7'];
  var paddle, balls, bricks, parts = [], score = 0, lives = 3, level = 1, best = FS.saved.best || 0, state = 'ready', keys = {}, last = 0, shake = 0;
  function build() {
    bricks = []; var rows = Math.min(4 + level, 9), cols = 12, bw = 70, bh = 24, gx = (W0 - cols * (bw + 6) + 6) / 2;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var hp = r < level - 1 ? 2 : 1;
      bricks.push({ x: gx + c * (bw + 6), y: 70 + r * (bh + 8), w: bw, h: bh, c: COLORS[r % 3], hp: hp, alive: true });
    }
  }
  function serve() { paddle = { x: W0 / 2 - 70, w: 140, h: 16, y: 548 }; balls = [{ x: W0 / 2, y: 520, vx: 0, vy: 0, r: 9, stuck: true }]; }
  function newGame() { score = 0; lives = 3; level = 1; build(); serve(); state = 'play'; hideMsg(); }
  function launch() { balls.forEach(function (b) { if (b.stuck) { var sp = 430 + level * 25; b.vx = (Math.random() - .5) * sp * .6; b.vy = -Math.sqrt(sp * sp - b.vx * b.vx); b.stuck = false; } }); }
  function action() { if (state !== 'play') newGame(); else launch(); }
  function title() { showMsg(state === 'over' ? FS.t('gameOver') : 'Orbit Breaker', FS.t('start'), ['← →', FS.keys('Enter')]); }
  addEventListener('keydown', function (e) { keys[e.key] = true; if (e.key === 'Enter' || e.key === ' ') action(); if (e.key.indexOf('Arrow') === 0 || e.key === ' ') e.preventDefault(); });
  addEventListener('keyup', function (e) { keys[e.key] = false; });
  var mouseX = null;
  addEventListener('pointermove', function (e) { mouseX = (e.clientX - OX) / S; });
  addEventListener('pointerdown', action);
  function burst(x, y, c) { for (var i = 0; i < 10; i++) parts.push({ x: x, y: y, vx: (Math.random() - .5) * 380, vy: (Math.random() - .5) * 380, life: 1, c: c }); }
  function update(dt) {
    var p = FS.pad();
    if (p.aPressed || p.startPressed) action();
    if (state !== 'play' || FS.paused) return;
    var dir = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0) || p.x;
    if (dir) { paddle.x += dir * 720 * dt; mouseX = null; } else if (mouseX !== null) paddle.x += (mouseX - paddle.w / 2 - paddle.x) * Math.min(1, dt * 18);
    paddle.x = Math.max(0, Math.min(W0 - paddle.w, paddle.x));
    balls.forEach(function (b) {
      if (b.stuck) { b.x = paddle.x + paddle.w / 2; b.y = paddle.y - b.r - 2; return; }
      var steps = 3;
      for (var s = 0; s < steps; s++) {
        b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); } if (b.x > W0 - b.r) { b.x = W0 - b.r; b.vx = -Math.abs(b.vx); }
        if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); }
        if (b.vy > 0 && b.y + b.r >= paddle.y && b.y - b.r <= paddle.y + paddle.h && b.x >= paddle.x - 6 && b.x <= paddle.x + paddle.w + 6) {
          var rel = (b.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2), sp = Math.min(Math.hypot(b.vx, b.vy) * 1.015, 900);
          b.vx = rel * sp * .78; b.vy = -Math.sqrt(Math.max(sp * sp - b.vx * b.vx, 1)); b.y = paddle.y - b.r;
        }
        for (var i = 0; i < bricks.length; i++) {
          var k = bricks[i]; if (!k.alive) continue;
          if (b.x + b.r > k.x && b.x - b.r < k.x + k.w && b.y + b.r > k.y && b.y - b.r < k.y + k.h) {
            var ox = Math.min(b.x + b.r - k.x, k.x + k.w - (b.x - b.r)), oy = Math.min(b.y + b.r - k.y, k.y + k.h - (b.y - b.r));
            if (ox < oy) b.vx *= -1; else b.vy *= -1;
            k.hp--; FS.rumble(0, 0.3, 35); FS.sound('click'); if (k.hp <= 0) { k.alive = false; score += 10 * level; FS.award('first-brick'); burst(k.x + k.w / 2, k.y + k.h / 2, k.c); shake = 0.15; if (Math.random() < 0.08) { balls.push({ x: b.x, y: b.y, vx: -b.vx, vy: b.vy, r: 9 }); FS.award('multiball'); FS.rumble(0.3, 0.6, 120); } }
            break;
          }
        }
      }
    });
    balls = balls.filter(function (b) { return b.y < H0 + 30; });
    if (!balls.length) { lives--; FS.rumble(0.9, 0.6, 260); FS.sound('lose'); if (lives <= 0) { state = 'over'; if (score > best) { best = score; FS.save({ best: best }); } title(); } else serve(); }
    if (!bricks.some(function (k) { return k.alive; })) { level++; FS.award('level-2'); FS.rumble(0.5, 0.8, 300); FS.sound('win'); build(); serve(); }
  }
  function draw(dt) {
    S = Math.min(R.width / W0, R.height / H0); OX = (R.width - W0 * S) / 2; OY = (R.height - H0 * S) / 2;
    var sx = shake > 0 ? (Math.random() - .5) * 8 : 0; shake -= dt;
    R.begin('#0b0b10'); R.view(S, OX + sx, OY);
    R.rect(0, 0, W0, H0, '#14141c', 16);
    for (var i = 0; i < 12; i++) R.rect(0, i * 50, W0, 1, [1, 1, 1, 0.03]);
    bricks.forEach(function (k) { if (!k.alive) return; R.rect(k.x, k.y, k.w, k.h, k.hp > 1 ? '#f5f5f7' : k.c, 7, k.hp > 1 ? 6 : 0); R.rect(k.x + 4, k.y + 3, k.w - 8, 4, [1, 1, 1, 0.22], 2); });
    R.rect(paddle.x, paddle.y, paddle.w, paddle.h, '#3ddc84', 8, 16);
    balls.forEach(function (b) { R.circle(b.x, b.y, b.r, '#ffffff', 16); });
    parts.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; p.life -= dt * 1.6; if (p.life > 0) R.rect(p.x, p.y, 6, 6, p.c, 2); });
    parts = parts.filter(function (p) { return p.life > 0; });
    R.end();
  }
  function loop(t) { var dt = Math.min(0.033, (t - last) / 1000); last = t; update(dt); setHud(FS.t('score') + '  ' + score + '   ' + FS.t('lives') + '  ' + Math.max(lives, 0) + '   ' + FS.t('level') + '  ' + level, FS.t('best') + '  ' + best); draw(dt); requestAnimationFrame(loop); }
  FS.ready(function () {
    FSGPU.create2D(cv).then(function (r) { R = r; document.getElementById('gpu').textContent = r.backend; build(); serve(); title(); requestAnimationFrame(function (t) { last = t; loop(t); }); });
  });
})();
