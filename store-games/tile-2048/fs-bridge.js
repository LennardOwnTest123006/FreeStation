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
// Ganzes Spiel ohne Scrollen auf den Bildschirm einpassen (Fernseher, Handy quer und hochkant).
(function () {
  var c = document.querySelector('.container'); if (!c) return;
  document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'; document.body.style.margin = '0';
  c.style.transformOrigin = 'top center';
  function fit() {
    c.style.transform = 'none';
    var h = c.scrollHeight + 40, w = c.offsetWidth + 20;
    var k = Math.min(window.innerHeight / h, window.innerWidth / w, 2.2);
    c.style.transform = 'scale(' + k.toFixed(3) + ')'; c.style.marginTop = '16px';
  }
  window.addEventListener('resize', fit); setTimeout(fit, 0); setTimeout(fit, 300);
})();
