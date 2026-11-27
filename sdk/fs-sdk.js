/* FreeStation SDK: kopiere diese Datei in dein Spiel und binde sie mit <script src="fs-sdk.js"> ein.
 * FS.t(key)       übersetzter Text (score, best, start, gameOver, pause, win) in der Sprache des Spielers
 * FS.saved        gespeicherte Werte dieses Spiels (z. B. FS.saved.best)
 * FS.save({...})  speichert Werte dauerhaft
 * FS.pad()        Gamepad-Zustand: {x, y, a, b, start}  (x,y = -1, 0 oder 1)
 * Spiele laufen offline in einer Sandbox: kein Internet, kein localStorage. */
(function () {
  var q = new URLSearchParams(location.search);
  var t = {}, s = {};
  try { t = JSON.parse(q.get('t') || '{}'); } catch (e) {}
  try { s = JSON.parse(q.get('s') || '{}'); } catch (e) {}
  var dflt = { score: 'Score', best: 'Best', start: 'Press Start', gameOver: 'Game over', pause: 'Paused', win: 'You win!' };
  var prev = { a: false, b: false, start: false };
  window.FS = {
    lang: q.get('lang') || 'en',
    saved: s,
    t: function (k) { return t[k] || dflt[k] || k; },
    save: function (o) {
      for (var k in o) s[k] = o[k];
      try { parent.postMessage({ type: 'fs-save', data: o }, '*'); } catch (e) {}
    },
    pad: function () {
      var r = { x: 0, y: 0, a: false, b: false, start: false, aPressed: false };
      var pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < pads.length; i++) {
        var p = pads[i]; if (!p) continue;
        var bt = function (n) { return p.buttons[n] && p.buttons[n].pressed; };
        var ax = p.axes[0] || 0, ay = p.axes[1] || 0;
        r.x = bt(14) ? -1 : bt(15) ? 1 : (Math.abs(ax) > 0.5 ? Math.sign(ax) : 0);
        r.y = bt(12) ? -1 : bt(13) ? 1 : (Math.abs(ay) > 0.5 ? Math.sign(ay) : 0);
        r.a = !!bt(0); r.b = !!bt(1); r.start = !!bt(9);
        break;
      }
      r.aPressed = r.a && !prev.a; prev.a = r.a;
      return r;
    }
  };
})();
