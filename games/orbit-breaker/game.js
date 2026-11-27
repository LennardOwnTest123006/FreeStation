(function () {
  var cv = document.getElementById('c'), ctx = cv.getContext('2d');
  var W = 800, H = 600, W0 = 800, H0 = 600, scale = 1, offX = 0, offY = 0;
  var COLORS = ['#ff8a1f', '#8b5cf6', '#3ddc84'];
  var paddle, ball, bricks, score, lives, best = FS.saved.best || 0, state = 'ready', keys = {}, level = 1, last = 0;
  function resize() {
    var dpr = window.devicePixelRatio || 1, cw = cv.clientWidth, ch = cv.clientHeight;
    cv.width = cw * dpr; cv.height = ch * dpr;
    scale = Math.min(cw / W0, ch / H0); offX = (cw - W0 * scale) / 2; offY = (ch - H0 * scale) / 2;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offX, dpr * offY);
  }
  function build() {
    bricks = [];
    var rows = Math.min(5 + level, 9), cols = 10, bw = 68, bh = 24;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++)
      bricks.push({ x: 40 + c * (bw + 4), y: 70 + r * (bh + 6), w: bw, h: bh, col: COLORS[r % 3], alive: true });
  }
  function serve() { ball = { x: W0 / 2, y: 480, vx: 0, vy: 0, r: 9, stuck: true }; paddle = { x: W0 / 2 - 55, w: 110, h: 14, y: 540 }; }
  function newGame() { score = 0; lives = 3; level = 1; build(); serve(); state = 'play'; }
  function launch() { if (ball.stuck) { var sp = 360 + level * 20; ball.vx = (Math.random() - .5) * sp * .6; ball.vy = -Math.sqrt(sp * sp - ball.vx * ball.vx); ball.stuck = false; } }
  addEventListener('keydown', function (e) {
    keys[e.key] = true;
    if (e.key === 'Enter' || e.key === ' ') { if (state !== 'play') newGame(); else launch(); }
    if (e.key.indexOf('Arrow') === 0 || e.key === ' ') e.preventDefault();
  });
  addEventListener('keyup', function (e) { keys[e.key] = false; });
  function update(dt) {
    var p = FS.pad(), dir = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0) || p.x;
    if (p.aPressed) { if (state !== 'play') newGame(); else launch(); }
    if (state !== 'play') return;
    paddle.x = Math.max(0, Math.min(W0 - paddle.w, paddle.x + dir * 560 * dt));
    if (ball.stuck) { ball.x = paddle.x + paddle.w / 2; ball.y = paddle.y - ball.r - 2; return; }
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    if (ball.x < ball.r) { ball.x = ball.r; ball.vx *= -1; }
    if (ball.x > W0 - ball.r) { ball.x = W0 - ball.r; ball.vx *= -1; }
    if (ball.y < ball.r) { ball.y = ball.r; ball.vy *= -1; }
    if (ball.vy > 0 && ball.y + ball.r >= paddle.y && ball.y - ball.r <= paddle.y + paddle.h && ball.x >= paddle.x - 4 && ball.x <= paddle.x + paddle.w + 4) {
      var rel = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2), sp = Math.hypot(ball.vx, ball.vy) * 1.01;
      ball.vx = rel * sp * .75; ball.vy = -Math.sqrt(Math.max(sp * sp - ball.vx * ball.vx, 1)); ball.y = paddle.y - ball.r;
    }
    for (var i = 0; i < bricks.length; i++) {
      var b = bricks[i]; if (!b.alive) continue;
      if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w && ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
        b.alive = false; score += 10;
        var ox = Math.min(ball.x + ball.r - b.x, b.x + b.w - (ball.x - ball.r)), oy = Math.min(ball.y + ball.r - b.y, b.y + b.h - (ball.y - ball.r));
        if (ox < oy) ball.vx *= -1; else ball.vy *= -1; break;
      }
    }
    if (!bricks.some(function (b) { return b.alive; })) { level++; build(); serve(); }
    if (ball.y > H0 + 20) { lives--; if (lives <= 0) { state = 'over'; if (score > best) { best = score; FS.save({ best: best }); } } else serve(); }
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function draw() {
    var cw = cv.clientWidth, ch = cv.clientHeight;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0f0a1a'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.restore();
    var g = ctx.createLinearGradient(0, 0, 0, H0); g.addColorStop(0, '#2a1456'); g.addColorStop(1, '#0f0a1a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W0, H0); ctx.strokeStyle = '#8b5cf6'; ctx.lineWidth = 3; ctx.strokeRect(0, 0, W0, H0);
    bricks && bricks.forEach(function (b) { if (!b.alive) return; ctx.fillStyle = b.col; rr(b.x, b.y, b.w, b.h, 6); ctx.fill(); });
    if (paddle) { ctx.fillStyle = '#3ddc84'; ctx.shadowColor = '#3ddc84'; ctx.shadowBlur = 14; rr(paddle.x, paddle.y, paddle.w, paddle.h, 7); ctx.fill(); ctx.shadowBlur = 0; }
    if (ball) { ctx.fillStyle = '#fff'; ctx.shadowColor = '#ff8a1f'; ctx.shadowBlur = 20; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
    ctx.font = '600 20px system-ui, sans-serif'; ctx.fillStyle = '#f3eeff'; ctx.textAlign = 'left'; ctx.fillText(FS.t('score') + ': ' + (score || 0), 16, 34);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ff8a1f'; ctx.fillText(new Array((lives || 0) + 1).join('● '), W0 / 2, 34);
    ctx.textAlign = 'right'; ctx.fillStyle = '#b3a7d6'; ctx.fillText(FS.t('best') + ': ' + best, W0 - 16, 34);
    if (state !== 'play') {
      ctx.fillStyle = 'rgba(15,10,26,.8)'; ctx.fillRect(0, 0, W0, H0); ctx.textAlign = 'center';
      ctx.fillStyle = state === 'over' ? '#ff8a1f' : '#3ddc84'; ctx.font = '700 40px system-ui, sans-serif';
      ctx.fillText(state === 'over' ? FS.t('gameOver') : 'Orbit Breaker', W0 / 2, H0 / 2);
      ctx.fillStyle = '#f3eeff'; ctx.font = '500 22px system-ui, sans-serif'; ctx.fillText(FS.t('start') + '  (Enter / A)', W0 / 2, H0 / 2 + 44);
    } else if (ball && ball.stuck) {
      ctx.textAlign = 'center'; ctx.fillStyle = '#b3a7d6'; ctx.font = '500 18px system-ui, sans-serif'; ctx.fillText('Enter / A', W0 / 2, 440);
    }
  }
  function loop(t) { var dt = Math.min(.033, (t - last) / 1000); last = t; update(dt); draw(); requestAnimationFrame(loop); }
  addEventListener('resize', resize); resize(); build(); serve(); requestAnimationFrame(function (t) { last = t; loop(t); });
})();
