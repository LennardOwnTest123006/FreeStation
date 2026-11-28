// FreeStation-Anbindung für 2048: Controller steuert mit Pfeilen, Bestwert und Vibration.
FS.mapPad({ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', start: 'r' });
(function () {
  var last = 0, best = FS.saved.best || 0;
  setInterval(function () {
    var el = document.querySelector('.score-container'); if (!el) return;
    var score = parseInt(el.firstChild ? el.firstChild.textContent : el.textContent, 10) || 0;
    if (score > last) { FS.sound(score - last >= 64 ? 'coin' : 'step'); FS.rumble(0, Math.min(0.6, (score - last) / 256), 40); if (score >= 2048) FS.award('tile-2048'); if (score >= 1000) FS.award('score-1000'); }
    if (score > best) { best = score; FS.save({ best: best }); }
    if (document.querySelector('.game-over') && last > 0) FS.award('first-game');
    last = score;
  }, 250);
})();
