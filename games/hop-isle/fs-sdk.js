/* FreeStation SDK v2: kopiere diese Datei in dein Spiel: <script src="fs-sdk.js"></script>
 *
 * Sprache:
 *   FS.lang            Sprache, die der Spieler in FreeStation gewählt hat (z. B. "de", "ja", "ar")
 *   FS.ready(fn)       ruft fn auf, sobald die Texte geladen sind
 *   FS.t(key)          Text in der Sprache des Spielers. Reihenfolge:
 *                        1. deine Datei locales/<sprache>.json (optional)
 *                        2. Standardtexte von FreeStation (score, best, start, gameOver, win, level, lives, moves, paused)
 *                        3. deine Datei locales/en.json, dann der Schlüssel selbst
 *   Du musst nichts übersetzen. Willst du es, lege locales/<code>.json an: { "jump": "Springen" }.
 *   Dein Spieltitel wird nie übersetzt.
 * Speichern:  FS.saved (geladene Werte), FS.save({ best: 10 })
 * Eingabe:    FS.pad() -> { x, y, a, b, start, aPressed, bPressed, startPressed }
 * Pause:      FS.paused ist true, solange das FreeStation-Schnellmenü offen ist. FS.onPause(fn(paused))
 * Spiele laufen offline in einer Sandbox: kein Internet, kein localStorage.
 */
(function () {
  var q = new URLSearchParams(location.search);
  var fsText = {}, own = {}, ownEn = {}, saved = {}, readyFns = [], isReady = false, pauseFns = [];
  try { fsText = JSON.parse(q.get('t') || '{}'); } catch (e) {}
  try { saved = JSON.parse(q.get('s') || '{}'); } catch (e) {}
  var dflt = { score: 'Score', best: 'Best', start: 'Press Start', gameOver: 'Game over', win: 'You win!', level: 'Level', lives: 'Lives', moves: 'Moves', paused: 'Paused' };
  function load(code) {
    if (!code) return Promise.resolve({});
    return fetch('locales/' + code + '.json').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  }
  var prev = {};
  var FS = window.FS = {
    lang: q.get('lang') || 'en',
    saved: saved,
    paused: false,
    t: function (k) { return own[k] || fsText[k] || ownEn[k] || dflt[k] || k; },
    ready: function (fn) { if (isReady) fn(); else readyFns.push(fn); },
    save: function (o) { for (var k in o) saved[k] = o[k]; try { parent.postMessage({ type: 'fs-save', data: o }, '*'); } catch (e) {} },
    onPause: function (fn) { pauseFns.push(fn); },
    pad: function () {
      var r = { x: 0, y: 0, a: false, b: false, start: false };
      var pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < pads.length; i++) {
        var p = pads[i]; if (!p || !p.connected) continue;
        var bt = function (n) { return !!(p.buttons[n] && p.buttons[n].pressed); };
        var ax = p.axes[0] || 0, ay = p.axes[1] || 0;
        r.x = bt(14) ? -1 : bt(15) ? 1 : (Math.abs(ax) > 0.5 ? Math.sign(ax) : 0);
        r.y = bt(12) ? -1 : bt(13) ? 1 : (Math.abs(ay) > 0.5 ? Math.sign(ay) : 0);
        r.a = bt(0); r.b = bt(1); r.start = bt(9);
        break;
      }
      r.aPressed = r.a && !prev.a; r.bPressed = r.b && !prev.b; r.startPressed = r.start && !prev.start;
      r.xPressed = r.x !== 0 && r.x !== prev.x ? r.x : 0; r.yPressed = r.y !== 0 && r.y !== prev.y ? r.y : 0;
      prev = { a: r.a, b: r.b, start: r.start, x: r.x, y: r.y };
      return r;
    },
  };
  window.addEventListener('message', function (ev) {
    if (ev.source !== parent || !ev.data) return;
    if (ev.data.type === 'fs-pause' || ev.data.type === 'fs-resume') {
      FS.paused = ev.data.type === 'fs-pause';
      pauseFns.forEach(function (fn) { try { fn(FS.paused); } catch (e) {} });
    }
  });
  Promise.all([load(q.get('gl')), load(q.get('gf'))]).then(function (r) {
    own = r[0] || {}; ownEn = r[1] || {}; isReady = true;
    readyFns.splice(0).forEach(function (fn) { fn(); });
  });
})();
