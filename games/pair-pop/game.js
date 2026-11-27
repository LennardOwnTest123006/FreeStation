(function () {
  var root = document.getElementById('root');
  var COLS = ['#ff8a1f', '#8b5cf6', '#3ddc84', '#ffd23f', '#38bdf8', '#f472b6', '#f87171', '#a3e635'];
  var SHAPES = ['circle', 'triangle', 'square', 'diamond', 'ring', 'plus', 'star', 'bolt'];
  var best = FS.saved.best || 0, cards, open, moves, found, cursor, lock, state = 'ready';
  var css = document.createElement('style');
  css.textContent = 'body{font-family:system-ui,sans-serif;color:#f3eeff;background:radial-gradient(circle at 50% 30%,#2a1456,#0f0a1a)}' +
    '#root{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px}' +
    '.hud{display:flex;gap:24px;font-weight:600;font-size:20px}.hud span:last-child{color:#b3a7d6}' +
    '.grid{display:grid;grid-template-columns:repeat(4,min(18vh,22vw));gap:12px}' +
    '.card{position:relative;aspect-ratio:1;border-radius:16px;border:3px solid #3a2a63;background:#1a1230;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;transition:transform .2s,background .2s}' +
    '.card.sel{border-color:#ff8a1f;box-shadow:0 0 0 3px rgba(255,138,31,.35)}.card.open,.card.done{background:#241845;transform:rotateY(0)}' +
    '.card svg{width:62%;height:62%;opacity:0;transform:scale(.6);transition:all .2s}.card.open svg,.card.done svg{opacity:1;transform:scale(1)}.card.done{border-color:#3ddc84}' +
    '.back{position:absolute;left:35%;top:35%;width:30%;height:30%;border-radius:50%;background:#2a1f4d}.card.open .back,.card.done .back{display:none}' +
    '.msg{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(15,10,26,.82);font-size:22px}' +
    '.msg b{font-size:38px;color:#3ddc84}@media (prefers-reduced-motion:reduce){.card,.card svg{transition:none}}';
  document.head.appendChild(css);
  function shape(i) {
    var c = COLS[i], s = SHAPES[i], b = '<svg viewBox="0 0 100 100" fill="' + c + '" stroke="' + c + '" stroke-width="0">';
    var p = {
      circle: '<circle cx="50" cy="50" r="38"/>', triangle: '<path d="M50 10 L92 86 H8 Z"/>', square: '<rect x="14" y="14" width="72" height="72" rx="10"/>',
      diamond: '<path d="M50 6 L94 50 L50 94 L6 50 Z"/>', ring: '<circle cx="50" cy="50" r="30" fill="none" stroke="' + c + '" stroke-width="18"/>',
      plus: '<path d="M38 8h24v30h30v24H62v30H38V62H8V38h30z"/>', star: '<path d="M50 6l13 29 31 3-23 21 7 31-28-16-28 16 7-31L6 38l31-3z"/>', bolt: '<path d="M58 4L18 56h26l-8 40 46-56H54z"/>'
    };
    return b + p[s] + '</svg>';
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function setup() {
    var ids = []; for (var i = 0; i < 8; i++) ids.push(i, i);
    cards = shuffle(ids).map(function (v) { return { v: v, open: false, done: false }; });
    open = []; moves = 0; found = 0; cursor = 0; lock = false;
  }
  function newGame() { setup(); state = 'play'; render(); }
  function render() {
    var h = '<div class="hud"><span>' + FS.t('score') + ': ' + moves + '</span><span>' + FS.t('best') + ': ' + (best || '-') + '</span></div><div class="grid">';
    cards.forEach(function (c, i) {
      h += '<button class="card' + (c.open ? ' open' : '') + (c.done ? ' done' : '') + (i === cursor ? ' sel' : '') + '" data-i="' + i + '"><span class="back"></span>' + shape(c.v) + '</button>';
    });
    h += '</div>';
    if (state !== 'play') h += '<div class="msg">' + (state === 'win' ? '<b>' + FS.t('win') + '</b><span>' + FS.t('score') + ': ' + moves + '</span>' : '<b>Pair Pop</b>') + '<span>' + FS.t('start') + '  (Enter / A)</span></div>';
    root.innerHTML = h;
  }
  function flip(i) {
    if (state !== 'play' || lock) return; var c = cards[i]; if (c.open || c.done) return;
    c.open = true; open.push(i);
    if (open.length === 2) {
      moves++; lock = true;
      var a = cards[open[0]], b = cards[open[1]];
      setTimeout(function () {
        if (a.v === b.v) { a.done = b.done = true; found++; } 
        a.open = b.open = false; open = []; lock = false;
        if (found === 8) { state = 'win'; if (!best || moves < best) { best = moves; FS.save({ best: best }); } }
        render();
      }, 650);
    }
    render();
  }
  root.addEventListener('click', function (e) { var b = e.target.closest('.card'); if (b) { cursor = +b.dataset.i; flip(cursor); } else if (state !== 'play') newGame(); });
  addEventListener('keydown', function (e) {
    var k = e.key;
    if (state !== 'play') { if (k === 'Enter' || k === ' ') newGame(); return; }
    var x = cursor % 4, y = Math.floor(cursor / 4);
    if (k === 'ArrowLeft') x = (x + 3) % 4; else if (k === 'ArrowRight') x = (x + 1) % 4; else if (k === 'ArrowUp') y = (y + 3) % 4; else if (k === 'ArrowDown') y = (y + 1) % 4;
    else if (k === 'Enter' || k === ' ') { flip(cursor); return; } else return;
    cursor = y * 4 + x; e.preventDefault(); render();
  });
  var pad = { x: 0, y: 0 };
  (function poll() {
    var p = FS.pad();
    if (p.aPressed) { if (state !== 'play') newGame(); else flip(cursor); }
    else if (state === 'play' && (p.x !== pad.x || p.y !== pad.y) && (p.x || p.y)) {
      var x = (cursor % 4 + p.x + 4) % 4, y = (Math.floor(cursor / 4) + p.y + 4) % 4; cursor = y * 4 + x; render();
    }
    pad = p; requestAnimationFrame(poll);
  })();
  setup(); render();
})();
