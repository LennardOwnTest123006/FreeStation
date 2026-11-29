/* Hextris für FreeStation – eigener Code von Lennard Pahl (CC BY-NC 4.0). Aussehen wie Banner und Logo. */
(function () {
  'use strict';
  var hud = document.getElementById('hud'), msg = document.getElementById('msg'), cv = document.getElementById('c'), ctx = cv.getContext('2d');
  document.getElementById('gpu').textContent = 'canvas2d';
  var COLS = ['#ff8a1f', '#8b5cf6', '#3ddc84', '#ffd23f'];
  function setHud(l, r) { hud.textContent = ''; var a = document.createElement('span'), b = document.createElement('span'); a.textContent = l; b.textContent = r || ''; hud.appendChild(a); hud.appendChild(b); }
  function showMsg(title, line, keys) {
    msg.textContent = ''; msg.hidden = false; var h = document.createElement('h1'); h.textContent = title; msg.appendChild(h);
    if (line) { var p = document.createElement('p'); p.textContent = line; msg.appendChild(p); }
    if (keys) { var k = document.createElement('div'); k.className = 'keys'; keys.forEach(function (x) { var b = document.createElement('b'); b.textContent = x; k.appendChild(b); }); msg.appendChild(k); }
  }
  var W = 0, H = 0, S = 0, dpr = 1;
  function resize() { dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; S = Math.min(W, H); }
  addEventListener('resize', resize); resize();
  var best = 0, score = 0, stacks, falling, rotIdx, rotVis, state = 'ready', spawnT, last = 0, combo = 0, comboT = 0, elapsed = 0, shake = 0, pops = [];
  var A = 0.105, BH = 0.04, MAXH = 8; // Anteile von S
  function newGame() {
    stacks = [[], [], [], [], [], []]; falling = []; rotIdx = 0; rotVis = 0; score = 0; spawnT = 0.6; combo = 0; comboT = 0; elapsed = 0; pops = []; state = 'play'; msg.hidden = true;
  }
  function title() { showMsg(state === 'over' ? FS.t('gameOver') : 'Hextris', state === 'over' ? FS.t('score') + ': ' + score : FS.t('start'), ['← →', FS.keys('Enter')]); }
  function rotate(d) { if (state !== 'play' || FS.paused) return; rotIdx += d; FS.sound('step'); }
  function mod(n, m) { return ((n % m) + m) % m; }
  function clearRuns(side) {
    var st = stacks[side], i = 0, removed = 0;
    while (i < st.length) {
      var j = i; while (j + 1 < st.length && st[j + 1] === st[i]) j++;
      if (j - i + 1 >= 3) { for (var k = i; k <= j; k++) pops.push({ side: side, h: k, c: st[k], t: 0 }); st.splice(i, j - i + 1); removed += j - i + 1; i = 0; continue; }
      i = j + 1;
    }
    return removed;
  }
  function land(b) {
    var side = mod(b.w - rotIdx, 6), st = stacks[side];
    if (st.length >= MAXH) { state = 'over'; FS.sound('lose'); FS.rumble(0.8, 0.5, 400); if (score > best) { best = score; FS.save({ best: best }); } title(); return; }
    st.push(b.c); FS.rumble(0, 0.15, 25); FS.sound('click');
    var n = clearRuns(side);
    if (n) {
      combo = comboT > 0 ? combo + 1 : 1; comboT = 2.2; var gain = n * 10 * combo; score += gain; shake = 0.25; FS.sound('coin'); FS.rumble(0.3, 0.5, 90);
      FS.award('first-clear'); if (score >= 500) FS.award('score-500'); if (score >= 2000) FS.award('score-2000'); if (score > best) { best = score; FS.save({ best: best }); }
    }
  }
  function spawn() { falling.push({ w: Math.floor(Math.random() * 6), c: COLS[Math.floor(Math.random() * 4)], d: 0.62 }); }
  function update(dt) {
    elapsed += dt; var lvl = Math.min(1, elapsed / 150), v = 0.11 + 0.2 * lvl, gap = 1.35 - 0.7 * lvl;
    spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = gap * (0.8 + Math.random() * 0.5); }
    comboT = Math.max(0, comboT - dt); shake = Math.max(0, shake - dt);
    for (var i = falling.length - 1; i >= 0; i--) {
      var b = falling[i]; b.d -= v * dt; var side = mod(b.w - rotIdx, 6), stop = A + (stacks[side].length + 0.5) * BH;
      if (b.d <= stop) { falling.splice(i, 1); land(b); if (state !== 'play') return; }
    }
    pops.forEach(function (p) { p.t += dt; }); pops = pops.filter(function (p) { return p.t < 0.35; });
  }
  function seg(normal, dist, color, alpha, thick) {
    var half = dist * Math.tan(Math.PI / 6) - 0.006, nx = Math.cos(normal), ny = Math.sin(normal), tx = -ny, ty = nx, cx = W / 2, cy = H / 2;
    var x0 = cx + (nx * dist - tx * half) * S, y0 = cy + (ny * dist - ty * half) * S, x1 = cx + (nx * dist + tx * half) * S, y1 = cy + (ny * dist + ty * half) * S;
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = (thick || BH * 0.92) * S; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.globalAlpha = 1;
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1d1430'); g.addColorStop(1, '#09090e'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); if (shake > 0) ctx.translate((Math.random() - 0.5) * 8 * shake * 4, (Math.random() - 0.5) * 8 * shake * 4);
    var cx = W / 2, cy = H / 2;
    // Sechseck
    ctx.beginPath(); for (var i = 0; i < 6; i++) { var a = rotVis + i * Math.PI / 3 + Math.PI / 6, r = A / Math.cos(Math.PI / 6) * S; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } ctx.closePath();
    ctx.fillStyle = '#2a2340'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 0.006 * S; ctx.lineJoin = 'round'; ctx.stroke();
    if (stacks) {
      for (var s = 0; s < 6; s++) stacks[s].forEach(function (c, h) { seg(rotVis + s * Math.PI / 3, A + (h + 0.5) * BH, c, 1); });
      pops.forEach(function (p) { var k = p.t / 0.35; seg(rotVis + p.side * Math.PI / 3, A + (p.h + 0.5) * BH + k * 0.05, '#ffffff', 1 - k, BH * 0.92 * (1 - k * 0.4)); });
      falling.forEach(function (b) { seg(b.w * Math.PI / 3, b.d, b.c, 1); });
    }
    ctx.restore();
    if (comboT > 0 && combo > 1) { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = '800 ' + 0.05 * S + 'px "Segoe UI Black", Segoe UI, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('x' + combo, cx, cy + 0.04 * S * 0.35); }
  }
  addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); rotate(-1); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); rotate(1); }
    else if ((k === 'Enter' || k === ' ') && state !== 'play') { e.preventDefault(); newGame(); }
  });
  var px = 0; addEventListener('pointerdown', function (e) { if (state !== 'play') { newGame(); return; } rotate(e.clientX < innerWidth / 2 ? -1 : 1); });
  function loop(t) {
    var dt = Math.min(0.05, (t - last) / 1000); last = t; var p = FS.pad();
    if (state !== 'play') { if (p.aPressed || p.startPressed) newGame(); }
    else if (!FS.paused) { if (p.xPressed) rotate(p.xPressed); update(dt); }
    var target = rotIdx * Math.PI / 3; rotVis += (target - rotVis) * Math.min(1, dt * 16);
    setHud(FS.t('score') + '  ' + score, FS.t('best') + '  ' + (best || '–'));
    draw(); requestAnimationFrame(loop);
  }
  FS.ready(function () { best = FS.saved.best || 0; title(); requestAnimationFrame(function (t) { last = t; loop(t); }); });
})();
