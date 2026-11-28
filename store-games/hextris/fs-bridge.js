// FreeStation-Anbindung für Hextris: Controller dreht das Sechseck, Start/Pause.
FS.mapPad({ left: 'ArrowLeft', right: 'ArrowRight', a: ' ', start: 'Enter', b: 'p' });
(function () {
  var best = FS.saved.best || 0;
  setInterval(function () {
    if (typeof score !== 'number') return;
    if (score > best) { best = score; FS.save({ best: best }); }
    if (score >= 500) FS.award('score-500'); if (score >= 2000) FS.award('score-2000');
    if (score > 0) FS.award('first-clear');
  }, 500);
})();
