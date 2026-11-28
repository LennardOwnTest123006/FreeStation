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
  var H = 0.5, stack, cur, debris, state = 'ready', best = FS.saved.best || 0, streak = 0, last = 0, camY = 0, flash = 0;
  var PAL = [[1, 0.54, 0.12], [0.55, 0.36, 0.96], [0.24, 0.86, 0.52]];
  function colorAt(i) {
    var t = (i * 0.12) % 3, a = PAL[Math.floor(t)], b = PAL[(Math.floor(t) + 1) % 3], f = t - Math.floor(t);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, 1];
  }
  function reset() {
    stack = [{ x: 0, z: 0, w: 3, d: 3, y: 0, c: colorAt(0) }]; debris = []; streak = 0; camY = 0; spawn();
  }
  function spawn() {
    var top = stack[stack.length - 1], axis = stack.length % 2 ? 'x' : 'z';
    cur = { x: top.x, z: top.z, w: top.w, d: top.d, y: top.y + H, c: colorAt(stack.length), axis: axis, t: 0, speed: 1.6 + Math.min(stack.length * 0.05, 2.2) };
    cur[axis] = -6;
  }
  function begin() { if (state !== 'play') { reset(); state = 'play'; hideMsg(); } }
  function drop() {
    if (state !== 'play' || FS.paused) { begin(); return; }
    var top = stack[stack.length - 1], ax = cur.axis, size = ax === 'x' ? 'w' : 'd';
    var delta = cur[ax] - top[ax], over = top[size] - Math.abs(delta);
    if (over <= 0) {
      debris.push({ x: cur.x, y: cur.y, z: cur.z, w: cur.w, d: cur.d, c: cur.c, vy: 0, r: 0 });
      state = 'over'; FS.rumble(1, 0.8, 380); FS.sound('lose');
      var score = stack.length - 1; if (score > best) { best = score; FS.save({ best: best }); }
      showMsg(FS.t('gameOver'), FS.t('score') + ': ' + score, [FS.keys('Enter')]); return;
    }
    if (Math.abs(delta) < 0.12) {
      cur[ax] = top[ax]; streak++; flash = 1; FS.rumble(0.3, 0.9, 120); FS.sound('win');
      if (streak >= 5) FS.award('perfect-5');
      if (streak >= 3) { cur[size] = Math.min(cur[size] + 0.15, 3); }
    } else {
      streak = 0; FS.rumble(0.15, 0.35, 60); FS.sound('step');
      var cut = Math.abs(delta) * (delta > 0 ? 1 : -1);
      var piece = { x: cur.x, z: cur.z, w: cur.w, d: cur.d, y: cur.y, c: cur.c, vy: 0, r: 0 };
      piece[size] = Math.abs(delta); piece[ax] = cur[ax] + (over / 2) * Math.sign(cut); // abgeschnittene Kante
      debris.push(piece);
      cur[size] = over; cur[ax] = top[ax] + delta / 2;
    }
    stack.push({ x: cur.x, z: cur.z, w: cur.w, d: cur.d, y: cur.y, c: cur.c });
    var h = stack.length - 1; if (h >= 10) FS.award('stack-10'); if (h >= 25) FS.award('stack-25');
    spawn();
  }
  addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') { drop(); e.preventDefault(); } });
  addEventListener('pointerdown', drop);
  function update(dt) {
    var p = FS.pad(); if (p.aPressed || p.startPressed) drop();
    if (FS.paused) return;
    if (state === 'play') {
      cur.t += dt * cur.speed; cur[cur.axis] = -6 * Math.cos(cur.t);
    }
    camY += ((stack.length - 1) * H - camY) * Math.min(1, dt * 4);
    debris.forEach(function (d) { d.vy -= 18 * dt; d.y += d.vy * dt; d.r += dt * 2; });
    debris = debris.filter(function (d) { return d.y > camY - 30; });
    flash = Math.max(0, flash - dt * 3);
  }
  function draw() {
    var time = performance.now() / 1000;
    R.begin({ eye: [9, camY + 9, 9], target: [0, camY - 1, 0], ortho: 6.2, bg: '#0b0b12', fog: [200, 400], light: [-0.4, 1, 0.3] });
    for (var i = Math.max(0, stack.length - 40); i < stack.length; i++) { var s = stack[i]; R.cube(s.x, s.y, s.z, s.w, H, s.d, s.c, i === stack.length - 1 ? flash * 0.6 : 0.05); }
    R.cube(cur.x, cur.y, cur.z, cur.w, H, cur.d, cur.c, 0.25);
    debris.forEach(function (d) { R.cube(d.x, d.y, d.z, d.w, H, d.d, d.c, 0.05, d.r); });
    R.cube(0, -H / 2 - 3, 0, 3.4, 6, 3.4, '#1c1a28');
    R.end();
  }
  function loop(t) { var dt = Math.min(0.033, (t - last) / 1000); last = t; update(dt); setHud(FS.t('score') + '  ' + (stack ? stack.length - 1 : 0) + (streak > 1 ? '   ×' + streak : ''), FS.t('best') + '  ' + best); draw(); requestAnimationFrame(loop); }
  FS.ready(function () {
    FSGPU.create3D(cv).then(function (r) {
      R = r; document.getElementById('gpu').textContent = r.backend; reset();
      showMsg('Prism Stack', FS.t('start'), ['␣ / ' + FS.glyph('a') + ' / 🖱  ' + FS.t('drop'), FS.keys('Enter')]);
      requestAnimationFrame(function (t) { last = t; loop(t); });
    }).catch(function (e) { showMsg('Prism Stack', 'WebGPU: ' + e.message, ['Vulkan / D3D12']); });
  });
})();
