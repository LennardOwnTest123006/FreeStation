(function () {
  var cv = document.getElementById('c'), ctx = cv.getContext('2d');
  var N = 20, cell = 20, ox = 0, oy = 0, W = 0, H = 0;
  var snake, dir, next, food, score, best = FS.saved.best || 0, state = 'ready', last = 0, step = 130, acc = 0, flash = 0;
  function resize() {
    var dpr = window.devicePixelRatio || 1;
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cell = Math.floor(Math.min(W - 40, H - 100) / N);
    ox = Math.floor((W - cell * N) / 2); oy = Math.floor((H - cell * N) / 2) + 24;
  }
  function reset() {
    snake = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }];
    dir = { x: 1, y: 0 }; next = [dir]; score = 0; step = 130; place();
  }
  function place() {
    do { food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; }
    while (snake.some(function (s) { return s.x === food.x && s.y === food.y; }));
  }
  function turn(x, y) {
    var d = next.length ? next[next.length - 1] : dir;
    if ((x && d.x === -x) || (y && d.y === -y) || (x === d.x && y === d.y)) return;
    if (next.length < 3) next.push({ x: x, y: y });
  }
  function begin() { if (state !== 'play') { reset(); state = 'play'; } }
  addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a') turn(-1, 0);
    else if (k === 'ArrowRight' || k === 'd') turn(1, 0);
    else if (k === 'ArrowUp' || k === 'w') turn(0, -1);
    else if (k === 'ArrowDown' || k === 's') turn(0, 1);
    else if (k === 'Enter' || k === ' ') begin();
    if (k.indexOf('Arrow') === 0 || k === ' ') e.preventDefault();
  });
  var pad = { x: 0, y: 0 };
  function tick() {
    if (state !== 'play') return;
    if (next.length > 1) next.shift();
    dir = next[0] || dir;
    var h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || snake.some(function (s) { return s.x === h.x && s.y === h.y; })) {
      state = 'over'; flash = 1;
      if (score > best) { best = score; FS.save({ best: best }); }
      return;
    }
    snake.unshift(h);
    if (h.x === food.x && h.y === food.y) { score++; step = Math.max(60, step - 3); place(); } else snake.pop();
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function draw() {
    ctx.fillStyle = '#0f0a1a'; ctx.fillRect(0, 0, W, H);
    var g = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, Math.max(W, H) / 1.2);
    g.addColorStop(0, '#2a1456'); g.addColorStop(1, '#0f0a1a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#150d2b'; rr(ox - 6, oy - 6, cell * N + 12, cell * N + 12, 14); ctx.fill();
    ctx.strokeStyle = '#8b5cf6'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(139,92,246,.12)'; ctx.lineWidth = 1;
    for (var i = 1; i < N; i++) { ctx.beginPath(); ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + N * cell); ctx.moveTo(ox, oy + i * cell); ctx.lineTo(ox + N * cell, oy + i * cell); ctx.stroke(); }
    if (snake) {
      ctx.shadowColor = '#ff8a1f'; ctx.shadowBlur = 18; ctx.fillStyle = '#ff8a1f';
      ctx.beginPath(); ctx.arc(ox + (food.x + .5) * cell, oy + (food.y + .5) * cell, cell * .34, 0, 7); ctx.fill();
      ctx.shadowColor = '#3ddc84';
      snake.forEach(function (s, i) {
        ctx.fillStyle = i === 0 ? '#9cf7c4' : '#3ddc84'; ctx.shadowBlur = i === 0 ? 20 : 8;
        rr(ox + s.x * cell + 2, oy + s.y * cell + 2, cell - 4, cell - 4, 6); ctx.fill();
      });
      ctx.shadowBlur = 0;
    }
    ctx.fillStyle = '#f3eeff'; ctx.font = '600 20px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(FS.t('score') + ': ' + (score || 0), ox, oy - 22);
    ctx.textAlign = 'right'; ctx.fillStyle = '#b3a7d6'; ctx.fillText(FS.t('best') + ': ' + best, ox + cell * N, oy - 22);
    if (state !== 'play') {
      ctx.fillStyle = 'rgba(15,10,26,.78)'; ctx.fillRect(ox - 6, oy - 6, cell * N + 12, cell * N + 12);
      ctx.textAlign = 'center'; ctx.fillStyle = state === 'over' ? '#ff8a1f' : '#3ddc84';
      ctx.font = '700 34px system-ui, sans-serif';
      ctx.fillText(state === 'over' ? FS.t('gameOver') : 'Neon Snake', W / 2, H / 2 + 10);
      ctx.fillStyle = '#f3eeff'; ctx.font = '500 20px system-ui, sans-serif';
      ctx.fillText(FS.t('start') + '  (Enter / A)', W / 2, H / 2 + 48);
    }
  }
  function loop(t) {
    var p = FS.pad();
    if (p.aPressed) begin();
    if (p.x !== pad.x && p.x) turn(p.x, 0); else if (p.y !== pad.y && p.y) turn(0, p.y);
    pad = p;
    acc += t - last; last = t;
    while (acc >= step) { acc -= step; tick(); }
    draw(); requestAnimationFrame(loop);
  }
  addEventListener('resize', resize); resize(); reset(); requestAnimationFrame(function (t) { last = t; loop(t); });
})();
