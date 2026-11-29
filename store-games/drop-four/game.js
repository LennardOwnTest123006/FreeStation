/* Drop Four für FreeStation – eigener Code von Lennard Pahl (CC BY-NC 4.0).
 * Modi: Online (direkt zwischen zwei Spielern, FreeStation vermittelt und prüft die signierten Züge), gegen den Computer, zu zweit an einem PC. */
(function () {
  'use strict';
  var W = 7, H = 6, COL = ['', '#ff8a1f', '#8b5cf6'];
  var $ = function (id) { return document.getElementById(id); };
  var cellsEl = $('cells'), boardEl = $('board'), msg = $('msg'), ghost = $('ghost'), statusEl = $('status'), subEl = $('sub');
  var b, heights, turn, over, winCells, moves, cursor = 0, mode = 'menu', me = 1, aiLevel = 2, busy = false, onlineLive = false, wins = { ai: 0, online: 0 }, sel = 0, menuItems = [], saved = {};

  /* ---------- Regeln ---------- */
  function reset() { b = []; for (var i = 0; i < W * H; i++) b.push(0); heights = [0, 0, 0, 0, 0, 0, 0]; turn = 1; over = false; winCells = null; moves = 0; busy = false; }
  var idx = function (c, r) { return c + W * r; };
  function legal(c) { return !over && c >= 0 && c < W && heights[c] < H; }
  function winLine(bd, c, r, who) {
    var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (var d = 0; d < 4; d++) {
      var line = [[c, r]];
      for (var s = 1; s < 4; s++) { var x = c + dirs[d][0] * s, y = r + dirs[d][1] * s; if (x < 0 || x >= W || y < 0 || y >= H || bd[idx(x, y)] !== who) break; line.push([x, y]); }
      for (s = 1; s < 4; s++) { x = c - dirs[d][0] * s; y = r - dirs[d][1] * s; if (x < 0 || x >= W || y < 0 || y >= H || bd[idx(x, y)] !== who) break; line.push([x, y]); }
      if (line.length >= 4) return line;
    }
    return null;
  }
  function place(c, who) { var r = heights[c]; b[idx(c, r)] = who; heights[c]++; moves++; var line = winLine(b, c, r, who); if (line) { over = true; winCells = line; } else if (moves === W * H) over = true; return r; }

  /* ---------- Computer (Minimax mit Alpha-Beta; Stufe 1 leicht, 2 normal, 3 schwer) ---------- */
  function score(bd, hs, who) {
    var opp = 3 - who, s = 0, i, j, k;
    for (j = 0; j < H; j++) if (bd[idx(3, j)] === who) s += 3; else if (bd[idx(3, j)] === opp) s -= 3;
    var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (var c = 0; c < W; c++) for (var r = 0; r < H; r++) for (var d = 0; d < 4; d++) {
      var e = c + 3 * dirs[d][0], f = r + 3 * dirs[d][1]; if (e < 0 || e >= W || f < 0 || f >= H) continue;
      var m = 0, o = 0; for (k = 0; k < 4; k++) { var v = bd[idx(c + k * dirs[d][0], r + k * dirs[d][1])]; if (v === who) m++; else if (v === opp) o++; }
      if (m && o) continue; if (m === 3) s += 5; else if (m === 2) s += 2; if (o === 3) s -= 6; else if (o === 2) s -= 2;
    }
    return s;
  }
  function search(bd, hs, depth, alpha, beta, turnWho, root) {
    var order = [3, 2, 4, 1, 5, 0, 6], best = -1e9, bc = -1, any = false;
    for (var oi = 0; oi < 7; oi++) {
      var c = order[oi]; if (hs[c] >= H) continue; any = true;
      var r = hs[c]; bd[idx(c, r)] = turnWho; hs[c]++;
      var val;
      if (winLine(bd, c, r, turnWho)) val = 100000 + depth;
      else if (depth <= 1) val = score(bd, hs, turnWho);
      else { var inner = search(bd, hs, depth - 1, -beta, -alpha, 3 - turnWho, false); val = -inner.v; }
      hs[c]--; bd[idx(c, r)] = 0;
      if (val > best) { best = val; bc = c; }
      if (best > alpha) alpha = best; if (alpha >= beta) break;
    }
    if (!any) return { v: 0, c: -1 };
    return { v: best, c: bc };
  }
  function aiMove(who) {
    var depth = aiLevel === 1 ? 2 : aiLevel === 2 ? 4 : 6;
    var legalCols = []; for (var c = 0; c < W; c++) if (legal(c)) legalCols.push(c);
    if (aiLevel === 1 && Math.random() < 0.25) return legalCols[Math.floor(Math.random() * legalCols.length)];
    return search(b.slice(), heights.slice(), depth, -1e9, 1e9, who, true).c;
  }

  /* ---------- Darstellung ---------- */
  function build() {
    cellsEl.textContent = '';
    for (var i = 0; i < W * H; i++) cellsEl.appendChild(document.createElement('div')).className = 'cell';
    for (var c = 0; c < W; c++) {
      (function (c) {
        var col = document.createElement('div'); col.className = 'col'; col.dataset.c = c; col.style.left = (c / W * 100) + '%'; col.style.width = (100 / W) + '%';
        col.addEventListener('pointerenter', function () { cursor = c; paintCursor(); });
        col.addEventListener('click', function () { cursor = c; paintCursor(); tryDrop(c); });
        cellsEl.appendChild(col);
      })(c);
    }
  }
  function discSize() { return cellsEl.clientWidth / W * 0.84; }
  function discPos(c, r) { var cw = cellsEl.clientWidth / W, ch = cellsEl.clientHeight / H, d = discSize(); return { x: c * cw + (cw - d) / 2, y: (H - 1 - r) * ch + (ch - d) / 2, d: d }; }
  function drawDisc(c, r, who, animate) {
    var p = discPos(c, r), el = document.createElement('div'); el.className = 'disc'; el.dataset.k = c + ',' + r;
    el.style.cssText = 'left:' + p.x + 'px;width:' + p.d + 'px;height:' + p.d + 'px;background:' + COL[who] + ';box-shadow:inset 0 -' + p.d * 0.08 + 'px ' + p.d * 0.12 + 'px rgba(0,0,0,.25)';
    if (animate) {
      el.style.top = -p.d * 1.2 + 'px'; cellsEl.appendChild(el);
      var t0 = performance.now(), from = -p.d * 1.2, to = p.y, dur = 180 + 60 * (H - r);
      (function f(t) { var k = Math.min(1, (t - t0) / dur), e = k * k; var bounce = k >= 1 ? 0 : 0; el.style.top = (from + (to - from) * e) + 'px'; if (k < 1) requestAnimationFrame(f); else { el.style.top = to + 'px'; busy = false; afterMove(); } })(t0);
    } else { el.style.top = p.y + 'px'; cellsEl.appendChild(el); }
  }
  function redraw() { cellsEl.querySelectorAll('.disc').forEach(function (d) { d.remove(); }); for (var c = 0; c < W; c++) for (var r = 0; r < heights[c]; r++) drawDisc(c, r, b[idx(c, r)], false); markWin(); }
  function markWin() { if (!winCells) return; winCells.forEach(function (w) { var d = cellsEl.querySelector('.disc[data-k="' + w[0] + ',' + w[1] + '"]'); if (d) d.classList.add('win'); }); }
  function paintCursor() {
    cellsEl.querySelectorAll('.col').forEach(function (e) { e.classList.toggle('sel', +e.dataset.c === cursor && mode === 'play' && !over); });
    var show = mode === 'play' && !over && canAct(); ghost.style.display = show ? 'block' : 'none';
    ghost.style.background = COL[mode === 'play' ? myColor() : 1]; var cw = cellsEl.clientWidth / W; ghost.style.left = (cursor * cw + (cw - ghost.clientWidth) / 2 + boardEl.clientWidth * 0.018) + 'px';
  }
  var myColor = function () { return mode === 'play' && sub === 'online' ? me : turn; };
  var sub = '';
  function canAct() { if (busy || over) return false; if (sub === 'online') return turn === me && onlineLive; if (sub === 'ai') return turn === 1; return true; }
  function setStatus() {
    var dot = function (c) { return '<i style="background:' + COL[c] + '"></i>'; };
    var t = FS.t.bind(FS), h;
    if (mode !== 'play') { statusEl.textContent = 'Drop Four'; subEl.textContent = ''; return; }
    if (over) h = winCells ? (sub === 'online' ? (b[idx(winCells[0][0], winCells[0][1])] === me ? dot(me) + L('youWin') : dot(3 - me) + L('youLose')) : sub === 'ai' ? (turn === 1 ? dot(1) + L('youWin') : dot(2) + L('youLose')) : dot(turn) + L('playerWins').replace('{n}', turn)) : L('draw');
    else h = sub === 'online' ? dot(turn) + (turn === me ? L('yourTurn') : L('theirTurn')) : sub === 'ai' ? dot(turn) + (turn === 1 ? L('yourTurn') : L('thinking')) : dot(turn) + L('playerTurn').replace('{n}', turn);
    statusEl.innerHTML = h; subEl.textContent = sub === 'ai' ? L('level') + ' ' + ['', L('easy'), L('normal'), L('hard')][aiLevel] + ' · ' + wins.ai : sub === 'online' ? L('online') + ' · ' + wins.online : '';
  }
  // Texte (englisch/deutsch; andere Sprachen nutzen Englisch)
  var TXT = {
    en: { online: 'Online', computer: 'Computer', twoPlayers: '2 players', easy: 'Easy', normal: 'Normal', hard: 'Hard', level: 'Level', yourTurn: 'Your turn', theirTurn: "Opponent's turn", thinking: 'Thinking…', playerTurn: 'Player {n}', playerWins: 'Player {n} wins!', youWin: 'You win!', youLose: 'You lose', draw: 'Draw', again: 'Play again', menu: 'Menu', cancel: 'Cancel', searching: 'Looking for an opponent…', connecting: 'Connecting…', queued: 'Server is busy. You are in line and will be connected automatically…', queuedNet: 'No connection to the server. Trying again automatically…', busyEnd: 'The server stayed full. Please try again in a few minutes.', left: 'Opponent left', cheated: 'Opponent sent an impossible move. You win, the move was reported.', noConn: 'Could not connect. Strict networks (some Wi-Fi or mobile hotspots) block direct play. Try another network.', noNet: 'Online is not available here.', move: 'Move', drop: 'Drop', back: 'Back', pick: 'Choose a mode' },
    de: { online: 'Online', computer: 'Computer', twoPlayers: 'Zu zweit', easy: 'Leicht', normal: 'Normal', hard: 'Schwer', level: 'Stufe', yourTurn: 'Du bist dran', theirTurn: 'Gegner ist dran', thinking: 'Denkt nach…', playerTurn: 'Spieler {n}', playerWins: 'Spieler {n} gewinnt!', youWin: 'Du gewinnst!', youLose: 'Du verlierst', draw: 'Unentschieden', again: 'Nochmal', menu: 'Menü', cancel: 'Abbrechen', searching: 'Suche einen Gegner…', connecting: 'Verbinde…', queued: 'Der Server ist voll. Du bist in der Warteschlange und wirst automatisch verbunden…', queuedNet: 'Keine Verbindung zum Server. Neuer Versuch läuft automatisch…', busyEnd: 'Der Server blieb voll. Bitte versuche es in ein paar Minuten noch einmal.', left: 'Gegner hat verlassen', cheated: 'Der Gegner hat einen unmöglichen Zug gesendet. Du gewinnst, der Zug wurde gemeldet.', noConn: 'Verbindung nicht möglich. Strenge Netzwerke (manche WLANs oder Handy-Hotspots) blockieren direktes Spielen. Versuch ein anderes Netz.', noNet: 'Online ist hier nicht verfügbar.', move: 'Bewegen', drop: 'Einwerfen', back: 'Zurück', pick: 'Wähle einen Modus' }
  };
  function L(k) { var l = (FS.lang || 'en').split('-')[0]; return (TXT[l] && TXT[l][k]) || TXT.en[k] || k; }

  /* ---------- Menüs ---------- */
  function showMsg(title, text, items) {
    msg.hidden = false; msg.textContent = ''; msg.classList.remove('end'); menuItems = items || []; if (sel >= menuItems.length) sel = 0;
    var h = document.createElement('h1'); h.innerHTML = title; msg.appendChild(h);
    if (text) { var p = document.createElement('p'); p.textContent = text; msg.appendChild(p); }
    var m = document.createElement('div'); m.className = 'menu';
    menuItems.forEach(function (it, i) { var bt = document.createElement('button'); bt.className = 'btn' + (i === sel ? ' sel' : ''); bt.textContent = it.label; bt.onclick = function () { sel = i; it.fn(); }; bt.onpointerenter = function () { sel = i; paintMenu(); }; m.appendChild(bt); });
    msg.appendChild(m);
  }
  function paintMenu() { msg.querySelectorAll('.btn').forEach(function (e, i) { e.classList.toggle('sel', i === sel); }); }
  function mainMenu() {
    mode = 'menu'; sub = ''; onlineLive = false; reset(); redraw(); sel = 0;
    var items = [{ label: L('computer'), fn: function () { levelMenu(); } }, { label: L('twoPlayers'), fn: function () { start('local'); } }];
    if (FS.net.available) items.unshift({ label: '🌍 ' + L('online'), fn: function () { startOnline(); } });
    showMsg('Drop <b>Four</b>', L('pick'), items); setStatus(); paintCursor(); hintBar();
  }
  function levelMenu() { sel = 1; showMsg('Drop <b>Four</b>', L('computer'), [{ label: L('easy'), fn: function () { aiLevel = 1; start('ai'); } }, { label: L('normal'), fn: function () { aiLevel = 2; start('ai'); } }, { label: L('hard'), fn: function () { aiLevel = 3; start('ai'); } }, { label: L('back'), fn: mainMenu }]); }
  function start(kind) { sub = kind; mode = 'play'; reset(); redraw(); msg.hidden = true; cursor = 3; turn = 1; setStatus(); paintCursor(); hintBar(); }
  function hintBar() { $('hMove').innerHTML = mode === 'play' ? '<b>←</b><b>→</b> ' + L('move') + ' · <b>' + FS.keys('Enter') + '</b> ' + L('drop') : '<b>↑</b><b>↓</b> · <b>' + FS.keys('Enter') + '</b>'; $('hBack').innerHTML = mode === 'play' ? '<b>' + FS.glyph('b') + ' / M</b> ' + L('menu') : ''; }

  /* ---------- Spielzug ---------- */
  function tryDrop(c) {
    if (mode !== 'play' || !canAct() || !legal(c)) return;
    if (sub === 'online') { var n = moves + 1; FS.net.move(n, c); }
    doMove(c);
  }
  function doMove(c) {
    var who = turn, r = place(c, who); busy = true; FS.sound('click'); FS.rumble(0, 0.15, 25);
    drawDisc(c, r, who, true); setStatus(); paintCursor();
  }
  function afterMove() {
    markWin();
    if (over) { finish(); return; }
    turn = 3 - turn; setStatus(); paintCursor();
    if (sub === 'ai' && turn === 2) setTimeout(function () { if (mode === 'play' && !over) { var c = aiMove(2); if (c >= 0) doMove(c); } }, 350);
  }
  function finish() {
    var winner = winCells ? b[idx(winCells[0][0], winCells[0][1])] : 0, mine = sub === 'online' ? me : 1;
    if (winCells) FS.sound(winner === mine || sub === 'local' ? 'win' : 'lose'); setStatus(); paintCursor();
    if (winner === mine && sub !== 'local') {
      FS.award('first-win'); FS.rumble(0.5, 0.6, 250);
      if (sub === 'online') { wins.online++; FS.award('online-win'); saved.online = (saved.online || 0) + 1; } else { wins.ai++; if (aiLevel === 3) FS.award('hard-win'); }
      saved.wins = (saved.wins || 0) + 1; FS.save({ wins: saved.wins, online: saved.online || 0 });
    }
    setStatus();
    setTimeout(function () {
      var items = sub === 'online' ? [{ label: L('online') + ' ↻', fn: function () { startOnline(); } }, { label: L('menu'), fn: function () { FS.net.leave(); mainMenu(); } }] : [{ label: L('again'), fn: function () { start(sub); } }, { label: L('menu'), fn: mainMenu }];
      var t = !winCells ? L('draw') : (sub === 'local' ? L('playerWins').replace('{n}', winner) : (winner === mine ? L('youWin') : L('youLose')));
      showMsg('<b>' + t + '</b>', '', items); msg.classList.add('end'); sel = 0; paintMenu();
    }, 900);
  }

  /* ---------- Online ---------- */
  function startOnline() {
    sub = 'online'; mode = 'menu'; onlineLive = false; reset(); redraw(); sel = 0;
    showMsg('🌍', L('searching'), [{ label: L('cancel'), fn: function () { FS.net.leave(); mainMenu(); } }]); setStatus();
    FS.net.find();
  }
  FS.net.on(function (d) {
    if (d.ev === 'hello') { if (mode === 'menu' && !sub) mainMenu(); return; }
    if (sub !== 'online') return;
    if (d.ev === 'state') {
      if (d.state === 'connecting') showMsg('🌍', L('connecting'), [{ label: L('cancel'), fn: function () { FS.net.leave(); mainMenu(); } }]);
      else if (d.state === 'queued') showMsg('⏳', L(d.busy ? 'queued' : 'queuedNet') + ' (' + d.waited + ' s)', [{ label: L('cancel'), fn: function () { FS.net.leave(); mainMenu(); } }]);
      else if (d.state === 'connected') { me = d.role === 'host' ? 1 : 2; mode = 'play'; reset(); redraw(); msg.hidden = true; onlineLive = true; cursor = 3; setStatus(); paintCursor(); hintBar(); }
      else if (d.state === 'closed') { if (!over && mode === 'play') { onlineLive = false; showMsg('', L('left'), [{ label: L('menu'), fn: mainMenu }]); } }
      else if (d.state === 'error') { onlineLive = false; showMsg('⚠', d.reason === 'nat' ? L('noConn') : d.reason === 'busy' ? L('busyEnd') : (d.reason || L('noNet')), [{ label: L('menu'), fn: mainMenu }]); }
    } else if (d.ev === 'move') {
      // Jeder Zug des Gegners wird nach den Regeln geprüft. Ein unmöglicher Zug (signiert!) wird gemeldet: der Server sperrt den Absender automatisch.
      var ok = mode === 'play' && !over && turn !== me && d.n === moves + 1 && legal(d.c);
      if (!ok) { FS.net.report(); onlineLive = false; over = true; showMsg('', L('cheated'), [{ label: L('menu'), fn: function () { FS.net.leave(); mainMenu(); } }]); return; }
      doMove(d.c);
    }
  });

  /* ---------- Eingabe ---------- */
  addEventListener('keydown', function (e) {
    var k = e.key;
    if (!msg.hidden) {
      if (k === 'ArrowUp') { sel = (sel + menuItems.length - 1) % Math.max(1, menuItems.length); paintMenu(); e.preventDefault(); }
      else if (k === 'ArrowDown') { sel = (sel + 1) % Math.max(1, menuItems.length); paintMenu(); e.preventDefault(); }
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (menuItems[sel]) menuItems[sel].fn(); }
      return;
    }
    if (mode !== 'play') return;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { cursor = Math.max(0, cursor - 1); paintCursor(); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { cursor = Math.min(W - 1, cursor + 1); paintCursor(); e.preventDefault(); }
    else if (k === 'ArrowDown' || k === 'Enter' || k === ' ' || k === 's' || k === 'S') { e.preventDefault(); tryDrop(cursor); }
    else if (k === 'm' || k === 'M') { if (sub === 'online') FS.net.leave(); mainMenu(); }
  });
  function loop() {
    if (!FS.paused) {
      var p = FS.pad();
      if (!msg.hidden) { if (p.yPressed) { sel = (sel + (p.yPressed > 0 ? 1 : menuItems.length - 1)) % Math.max(1, menuItems.length); paintMenu(); } if (p.aPressed && menuItems[sel]) menuItems[sel].fn(); }
      else if (mode === 'play') { if (p.xPressed) { cursor = Math.max(0, Math.min(W - 1, cursor + p.xPressed)); paintCursor(); } if (p.aPressed) tryDrop(cursor); if (p.bPressed) { if (sub === 'online') FS.net.leave(); mainMenu(); } }
    }
    requestAnimationFrame(loop);
  }
  addEventListener('resize', function () { redraw(); paintCursor(); });
  FS.ready(function () {
    saved = { wins: FS.saved.wins || 0, online: FS.saved.online || 0 };
    $('hMove').textContent = ''; build(); reset(); mainMenu(); requestAnimationFrame(loop);
    setTimeout(function () { if (mode === 'menu' && !sub) mainMenu(); }, 400); // falls FreeStation Online meldet
  });
})();
