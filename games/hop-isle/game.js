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
  var N, tiles, pl, enemies, level = 1, lives = 3, score = 0, best = FS.saved.best || 0, state = 'ready', last = 0, enemyTimer = 0, hurt = 0;
  function makeLevel() {
    N = Math.min(5 + level - 1, 8); tiles = [];
    for (var z = 0; z < N; z++) for (var x = 0; x < N; x++) tiles.push({ on: false, h: 2 + ((x * 7 + z * 13) % 4) * 0.35 });
    pl = { x: 0, z: 0, fx: 0, fz: 0, t: 1 };
    enemies = [{ x: N - 1, z: N - 1, fx: N - 1, fz: N - 1, t: 1 }];
    if (level >= 3) enemies.push({ x: N - 1, z: 0, fx: N - 1, fz: 0, t: 1 });
    tiles[0].on = true; enemyTimer = 1.2;
  }
  function newGame() {
    var sv = FS.saved.state; // Weiterspielen, wo man aufgehört hat
    if (sv && sv.level) { level = sv.level; lives = sv.lives || 3; score = sv.score || 0; } else { level = 1; lives = 3; score = 0; }
    makeLevel(); state = 'play'; hideMsg();
  }
  FS.autosave(function () { return state === 'play' ? { level: level, score: score, lives: lives } : null; });
  function title() { var sv = FS.saved.state; showMsg(state === 'over' ? FS.t('gameOver') : 'Hop Isle', state === 'over' ? FS.t('score') + ': ' + score : FS.t('start') + (sv && sv.level ? '  ·  ' + FS.t('level') + ' ' + sv.level : ''), ['↖ ↗ ↘ ↙  = ← ↑ → ↓', FS.keys('Enter')]); }
  function tile(x, z) { return tiles[z * N + x]; }
  function hop(dx, dz) {
    if (state !== 'play' || FS.paused || pl.t < 1) return;
    var nx = pl.x + dx, nz = pl.z + dz; if (nx < 0 || nz < 0 || nx >= N || nz >= N) return;
    pl.fx = pl.x; pl.fz = pl.z; pl.x = nx; pl.z = nz; pl.t = 0; FS.rumble(0, 0.15, 25); FS.sound('step');
    var tl = tile(nx, nz); if (!tl.on) { tl.on = true; score += 10; }
    if (tiles.every(function (t) { return t.on; })) { score += 100 * level; level++; FS.rumble(0.4, 0.7, 260); FS.sound('win'); if (level >= 2) FS.award('level-2'); if (level >= 4) FS.award('level-4'); if (score >= 1000) FS.award('score-1000'); setTimeout(makeLevel, 350); }
  }
  addEventListener('keydown', function (e) {
    var k = e.key;
    if (state !== 'play') { if (k === 'Enter' || k === ' ') newGame(); return; }
    if (k === 'ArrowUp' || k === 'w') hop(0, -1); else if (k === 'ArrowDown' || k === 's') hop(0, 1);
    else if (k === 'ArrowLeft' || k === 'a') hop(-1, 0); else if (k === 'ArrowRight' || k === 'd') hop(1, 0); else return;
    e.preventDefault();
  });
  addEventListener('pointerdown', function (e) {
    if (state !== 'play') { newGame(); return; }
    var dx = e.clientX - innerWidth / 2, dy = e.clientY - innerHeight / 2;
    if (dy < 0) { if (dx < 0) hop(-1, 0); else hop(0, -1); } else { if (dx < 0) hop(0, 1); else hop(1, 0); }
  });
  function update(dt) {
    var p = FS.pad();
    if (state !== 'play') { if (p.aPressed || p.startPressed) newGame(); return; }
    if (p.yPressed < 0) hop(0, -1); else if (p.yPressed > 0) hop(0, 1); else if (p.xPressed < 0) hop(-1, 0); else if (p.xPressed > 0) hop(1, 0);
    if (FS.paused) return;
    pl.t = Math.min(1, pl.t + dt / 0.16);
    enemies.forEach(function (en) { en.t = Math.min(1, en.t + dt / 0.22); });
    enemyTimer -= dt; hurt = Math.max(0, hurt - dt);
    if (enemyTimer <= 0) {
      enemyTimer = Math.max(0.38, 1.0 - level * 0.08);
      enemies.forEach(function (en) {
        var dx = Math.sign(pl.x - en.x), dz = Math.sign(pl.z - en.z);
        en.fx = en.x; en.fz = en.z; en.t = 0;
        if (dx && (Math.random() < 0.5 || !dz)) en.x += dx; else if (dz) en.z += dz;
      });
    }
    if (hurt <= 0 && enemies.some(function (en) { return en.x === pl.x && en.z === pl.z; })) {
      lives--; hurt = 1.2; FS.rumble(0.9, 0.7, 300); FS.sound('hit');
      if (lives <= 0) { state = 'over'; FS.saved.state = null; FS.save({ state: null }); if (score > best) { best = score; FS.save({ best: best }); } title(); }
      else { pl.x = pl.z = pl.fx = pl.fz = 0; pl.t = 1; enemies.forEach(function (en) { en.x = en.fx = N - 1; en.t = 1; }); }
    }
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function draw() {
    var time = performance.now() / 1000, c = (N - 1) / 2;
    R.begin({ eye: [c + 14, 14, c + 14], target: [c, 0, c], ortho: N * 0.62 + 1.4, bg: '#0b0b12', fog: [200, 400], light: [-0.5, 1, 0.25] });
    for (var i = 0; i < 18; i++) { var a = i * 2.4 + time * 0.05, r = N + 3 + (i % 4); R.cube(c + Math.cos(a) * r, -3 - (i % 5) + Math.sin(time + i) * 0.3, c + Math.sin(a) * r, 0.6, 0.6, 0.6, i % 3 ? '#24203a' : '#3a2a63', 0.2, a); }
    for (var z = 0; z < N; z++) for (var x = 0; x < N; x++) {
      var tl = tile(x, z);
      R.cube(x, -tl.h / 2 - 0.15, z, 0.96, tl.h, 0.96, '#24212f');
      R.cube(x, -0.08, z, 0.96, 0.16, 0.96, tl.on ? '#3ddc84' : '#8b5cf6', tl.on ? 0.35 : 0.15);
    }
    var t = pl.t, hx = lerp(pl.fx, pl.x, t), hz = lerp(pl.fz, pl.z, t), hy = Math.sin(t * Math.PI) * 0.7;
    var blink = hurt > 0 && Math.floor(time * 12) % 2;
    if (!blink) { R.cube(hx, 0.35 + hy, hz, 0.56, 0.56, 0.56, '#f5f5f7', 0.1); R.cube(hx + 0.2, 0.42 + hy, hz + 0.2, 0.3, 0.16, 0.3, '#ff8a1f', 0.6); }
    enemies.forEach(function (en) {
      var ex = lerp(en.fx, en.x, en.t), ez = lerp(en.fz, en.z, en.t), ey = Math.sin(en.t * Math.PI) * 0.5;
      R.cube(ex, 0.33 + ey, ez, 0.5, 0.5, 0.5, '#ff8a1f', 0.35, time * 2);
    });
    R.end();
  }
  function loop(ts) { var dt = Math.min(0.05, (ts - last) / 1000); last = ts; update(dt); setHud(FS.t('score') + '  ' + score + '   ' + FS.t('lives') + '  ' + Math.max(0, lives) + '   ' + FS.t('level') + '  ' + level, FS.t('best') + '  ' + best); draw(); requestAnimationFrame(loop); }
  FS.ready(function () {
    FSGPU.create3D(cv).then(function (r) { R = r; document.getElementById('gpu').textContent = r.backend; makeLevel(); title(); requestAnimationFrame(function (ts) { last = ts; loop(ts); }); })
      .catch(function (e) { showMsg('Hop Isle', 'WebGPU: ' + e.message, ['Vulkan / D3D12']); });
  });
})();
