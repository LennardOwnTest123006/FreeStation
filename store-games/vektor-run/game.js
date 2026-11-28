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
  var LANES = [-2.2, 0, 2.2], BG = '#0a0a12';
  var lane, px, py, vy, speed, dist, orbs, objs, state = 'ready', best = FS.saved.best || 0, last = 0, spawnZ, t0 = 0, flash = 0;
  function reset() { lane = 1; px = 0; py = 0; vy = 0; speed = 18; dist = 0; orbs = 0; objs = []; spawnZ = -30; }
  function begin() { if (state !== 'play') { reset(); state = 'play'; hideMsg(); } }
  function score() { return Math.floor(dist) + orbs * 50; }
  function title() {
    showMsg(state === 'over' ? FS.t('gameOver') : 'Vektor Run', state === 'over' ? FS.t('score') + ': ' + score() : FS.t('start'),
      ['← →  ' + FS.t('lane'), '↑ / ␣ / ' + FS.glyph('a') + '  ' + FS.t('jump'), FS.keys('Enter')]);
  }
  function left() { if (state === 'play' && lane > 0) lane--; }
  function right() { if (state === 'play' && lane < 2) lane++; }
  function jump() { if (state === 'play' && py <= 0.001) { vy = 9.5; FS.rumble(0, 0.2, 40); FS.sound('jump'); } }
  addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a') left(); else if (k === 'ArrowRight' || k === 'd') right();
    else if (k === 'ArrowUp' || k === 'w' || k === ' ') { if (state === 'play') jump(); else begin(); }
    else if (k === 'Enter') begin();
    if (k.indexOf('Arrow') === 0 || k === ' ') e.preventDefault();
  });
  addEventListener('pointerdown', function (e) { if (state !== 'play') { begin(); return; } if (e.clientX < innerWidth / 3) left(); else if (e.clientX > innerWidth * 2 / 3) right(); else jump(); });
  function spawn() {
    var free = Math.floor(Math.random() * 3);
    for (var i = 0; i < 3; i++) {
      if (i === free) { if (Math.random() < 0.6) objs.push({ t: 'orb', lane: i, z: spawnZ, y: 0.7 }); continue; }
      var r = Math.random();
      if (r < 0.45) objs.push({ t: 'wall', lane: i, z: spawnZ, h: 1.6 });
      else if (r < 0.8) objs.push({ t: 'bar', lane: i, z: spawnZ, h: 0.55 });
    }
    spawnZ -= 14 + Math.random() * 8;
  }
  function update(dt) {
    var p = FS.pad();
    if (p.aPressed || p.startPressed) { if (state === 'play') jump(); else begin(); }
    if (p.xPressed < 0) left(); if (p.xPressed > 0) right(); if (p.yPressed < 0) jump();
    if (state !== 'play' || FS.paused) return;
    speed = Math.min(46, speed + dt * 0.55); dist += speed * dt;
    var sc = score(); if (sc >= 500) FS.award('score-500'); if (sc >= 2000) FS.award('score-2000');
    px += (LANES[lane] - px) * Math.min(1, dt * 14);
    vy -= 26 * dt; py = Math.max(0, py + vy * dt); if (py === 0) vy = Math.max(vy, 0);
    objs.forEach(function (o) { o.z += speed * dt; });
    spawnZ += speed * dt; while (spawnZ > -120) spawn();
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i]; if (o.hit || Math.abs(o.z) > 0.75 || Math.abs(LANES[o.lane] - px) > 1.0) continue;
      if (o.t === 'orb') { o.hit = true; orbs++; flash = 0.4; FS.rumble(0.1, 0.4, 50); FS.sound('coin'); if (orbs === 10) FS.award('orbs-10'); }
      else if (py < o.h - 0.05) { state = 'over'; FS.rumble(1, 1, 420); FS.sound('hit'); var s = score(); if (s > best) { best = s; FS.save({ best: best }); } title(); return; }
    }
    objs = objs.filter(function (o) { return o.z < 8 && !(o.t === 'orb' && o.hit); });
  }
  function draw(dt) {
    var time = performance.now() / 1000;
    R.begin({ eye: [px * 0.6, 3.4 + py * 0.3, 7.5], target: [px * 0.35, 0.9, -8], fov: 62, bg: BG, fog: [25, 110], light: [-0.4, 1, 0.5] });
    var off = (dist % 4);
    R.cube(0, -0.6, -60, 8.2, 1, 140, '#15151d');
    for (var z = 0; z < 32; z++) {
      var zz = -z * 4 + off;
      R.cube(-3.3, -0.08, zz, 0.08, 0.04, 2.2, '#a78bfa', 1.0);
      R.cube(3.3, -0.08, zz, 0.08, 0.04, 2.2, '#a78bfa', 1.0);
      R.cube(-1.1, -0.09, zz, 0.04, 0.02, 1.2, '#3a3a4a', 0.5);
      R.cube(1.1, -0.09, zz, 0.04, 0.02, 1.2, '#3a3a4a', 0.5);
      if (z % 2 === 0) { var hgt = 3 + ((z * 37) % 5); R.cube(-7, hgt / 2 - 0.5, zz, 1.2, hgt, 1.2, '#1c1c28'); R.cube(7, hgt / 2 - 0.5, zz, 1.2, hgt, 1.2, '#1c1c28'); R.cube(-7, hgt - 0.45, zz, 1.25, 0.08, 1.25, '#ff8a1f', 0.9); R.cube(7, hgt - 0.45, zz, 1.25, 0.08, 1.25, '#3ddc84', 0.9); }
    }
    objs.forEach(function (o) {
      var x = LANES[o.lane];
      if (o.t === 'wall') { R.cube(x, o.h / 2 - 0.1, o.z, 1.8, o.h, 0.6, '#ff8a1f', 0.35); R.cube(x, o.h - 0.05, o.z, 1.82, 0.08, 0.62, '#ffd2a8', 1.2); }
      else if (o.t === 'bar') R.cube(x, o.h / 2 - 0.1, o.z, 1.9, o.h, 0.35, '#a78bfa', 0.5);
      else R.cube(x, o.y + Math.sin(time * 4 + o.z) * 0.15, o.z, 0.42, 0.42, 0.42, '#3ddc84', 0.8, time * 3);
    });
    var tilt = (LANES[lane] - px) * 0.25;
    R.cube(px, py + 0.25, 0, 1.0, 0.36, 1.5, '#f5f5f7', flash > 0 ? 0.8 : 0.1, tilt);
    R.cube(px, py + 0.5, 0.2, 0.6, 0.2, 0.7, '#3ddc84', 0.9, tilt);
    R.cube(px, py + 0.22, 0.8, 0.8, 0.12, 0.1, '#ff8a1f', 2.5, tilt);
    flash = Math.max(0, flash - dt);
    R.end();
  }
  function loop(t) { var dt = Math.min(0.033, (t - last) / 1000); last = t; update(dt); setHud(FS.t('score') + '  ' + (state === 'ready' ? 0 : score()), FS.t('best') + '  ' + best); draw(dt); requestAnimationFrame(loop); }
  FS.ready(function () {
    FSGPU.create3D(cv).then(function (r) {
      R = r; document.getElementById('gpu').textContent = r.backend; reset(); title(); requestAnimationFrame(function (t) { last = t; loop(t); });
    }).catch(function (e) { showMsg('Vektor Run', 'WebGPU: ' + e.message, ['Vulkan / D3D12']); });
  });
})();
