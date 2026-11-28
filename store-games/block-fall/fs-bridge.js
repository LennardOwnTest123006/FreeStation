// FreeStation-Anbindung für Block Fall: Controller, Bestwert, Ton und Vibration.
FS.mapPad({ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', a: 'ArrowUp', start: ' ', b: 'Escape' });
(function () {
  var lastScore = 0, lastRows = 0, best = FS.saved.best || 0;
  setInterval(function () {
    var sc = document.getElementById('score'), rw = document.getElementById('rows');
    var score = sc ? parseInt(sc.textContent, 10) || 0 : 0, rows = rw ? parseInt(rw.textContent, 10) || 0 : 0;
    if (rows > lastRows) { FS.sound('win'); FS.rumble(0.3, 0.8, 160); if (rows >= 10) FS.award('rows-10'); if (rows >= 40) FS.award('rows-40'); }
    else if (score > lastScore) FS.sound('step');
    if (score > best) { best = score; FS.save({ best: best }); }
    if (score >= 5000) FS.award('score-5000');
    lastScore = score; lastRows = rows;
  }, 150);
})();
