/* FreeStation SDK v3: kopiere diese Datei in dein Spiel: <script src="fs-sdk.js"></script>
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
 *             FreeStation zeigt dabei automatisch "Pause" über dem Spiel an.
 * Vibration:  FS.rumble(stark, schwach, ms)  z. B. FS.rumble(1, 0.6, 300) bei einem Treffer. Werte 0..1.
 *             FreeStation beachtet die Einstellung des Spielers (aus, schwach, mittel, stark).
 * Erfolge:    FS.award('id') schaltet einen Erfolg frei, der in manifest.json unter "achievements" steht.
 * Speichern:  FS.autosave(() => ({ level: 3 })) speichert den laufenden Stand automatisch (alle 15 s, bei Pause, beim Verlassen).
 *             Beim nächsten Start steht er in FS.saved.state. null = nichts fortzusetzen.
 *             FreeStation sichert alle Spielstände lokal und, wenn angemeldet, in der Cloud.
 * Tasten:     FS.glyph('a') / FS.glyph('b') passend zum Controller (A/B, ✕/○), FS.keys('Enter') -> "Enter / ✕"
 * Ton:        FS.sound('hit' | 'coin' | 'jump' | 'win' | 'lose' | 'click' | 'step')  kurze Effekte ohne Dateien.
 *             FreeStation beachtet Ton an/aus und die Lautstärke.
 * Touch und Bildschirm-Steuerung: FreeStation (Handy, Desktop-Modus, virtueller Controller) schickt Tasten
 *             als echte keydown/keyup-Ereignisse und Zeiger als pointerdown/pointermove/pointerup an dein Spiel.
 *             Dein Spiel muss dafür nichts tun. FS.pad() enthält auch den virtuellen Controller.
 * Controller für Tastatur-Spiele: FS.mapPad({ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', a: ' ', b: 'Escape', start: 'Enter' })
 *             übersetzt Controller-Tasten in Tastatur-Tasten (für Spiele, die nur Tastatur können).
 * Speicher:   localStorage und document.cookie funktionieren auch in der Sandbox: FreeStation speichert sie für dein Spiel.
 * Spiele laufen offline in einer Sandbox: kein Internet.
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
  var prev = {}, awarded = {}, pauseEl = null, autosaveFn = null, autosaveTimer = null, lastState = '';
  var vib = Math.max(0, Math.min(1, parseFloat(q.get('vib') || '0.75'))), vol = Math.max(0, Math.min(1, parseFloat(q.get('vol') || '0.8')));
  var vpad = { x: 0, y: 0, a: false, b: false, start: false }; // virtueller Controller (Touch)
  var ac = null;
  // Lautsprecher, den der Spieler in FreeStation gewählt hat (z. B. der Kopfhöreranschluss am Controller).
  // Gefunden wird er über seinen Namen; jeder neue AudioContext des Spiels nutzt ihn automatisch.
  var sinkName = q.get('sink') || '', sinkId = null, sinkWait = [];
  function useSink(x) { try { if (sinkId && x && x.setSinkId) x.setSinkId(sinkId).catch(function () {}); else if (sinkName && x) sinkWait.push(x); } catch (e) {} }
  if (sinkName && navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
    navigator.mediaDevices.enumerateDevices().then(function (list) {
      for (var i = 0; i < list.length; i++) if (list[i].kind === 'audiooutput' && list[i].label === sinkName) { sinkId = list[i].deviceId; break; }
      var w = sinkWait; sinkWait = []; if (sinkId) w.forEach(useSink);
    }).catch(function () {});
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      var Wrapped = function (o) { var c = new AC(o); useSink(c); return c; };
      Wrapped.prototype = AC.prototype;
      try { window.AudioContext = Wrapped; window.webkitAudioContext = Wrapped; } catch (e) {}
    }
    document.addEventListener('play', function (e) { if (e.target && e.target.setSinkId) useSink(e.target); }, true);
  }
  function tone(f, when, dur, type, v) {
    if (!vol) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      var o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + (when || 0);
      o.type = type || 'square'; o.frequency.setValueAtTime(f[0], t0); if (f[1]) o.frequency.exponentialRampToValueAtTime(f[1], t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, (v || 0.06) * vol), t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.05);
    } catch (e) { /* ohne Ton */ }
  }
  var SOUNDS = {
    click: function () { tone([900], 0, 0.04, 'square', 0.03); },
    step: function () { tone([420, 520], 0, 0.06, 'triangle', 0.04); },
    coin: function () { tone([988], 0, 0.07, 'square', 0.05); tone([1319], 0.07, 0.14, 'square', 0.05); },
    jump: function () { tone([300, 700], 0, 0.16, 'square', 0.05); },
    hit: function () { tone([180, 60], 0, 0.22, 'sawtooth', 0.07); },
    lose: function () { tone([440, 110], 0, 0.6, 'triangle', 0.08); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone([f], i * 0.1, 0.25, 'square', 0.05); }); },
  };
  // localStorage- und Cookie-Ersatz: in der Sandbox gesperrt, viele Web-Spiele brauchen sie aber.
  var ls = saved.ls && typeof saved.ls === 'object' ? saved.ls : {}, lsTimer = null;
  function lsSave() { clearTimeout(lsTimer); lsTimer = setTimeout(function () { FS.save({ ls: ls }); }, 400); }
  var lsShim = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(ls, k) ? ls[k] : null; },
    setItem: function (k, v) { ls[String(k)] = String(v); lsSave(); },
    removeItem: function (k) { delete ls[String(k)]; lsSave(); },
    clear: function () { ls = {}; lsSave(); },
    key: function (i) { return Object.keys(ls)[i] || null; },
    get length() { return Object.keys(ls).length; },
  };
  try { window.localStorage.getItem('fs'); } catch (e) { try { Object.defineProperty(window, 'localStorage', { value: lsShim, configurable: true }); } catch (e2) { /* nicht möglich */ } }
  try { void document.cookie; } catch (e) {
    var jar = {};
    try {
      Object.defineProperty(document, 'cookie', { configurable: true,
        get: function () { return Object.keys(jar).map(function (k) { return k + '=' + jar[k]; }).join('; '); },
        set: function (v) { var kv = String(v).split(';')[0], i = kv.indexOf('='); if (i > 0) jar[kv.slice(0, i).trim()] = kv.slice(i + 1).trim(); } });
    } catch (e2) { /* nicht möglich */ }
  }
  function fireKey(type, key) {
    var code = key.length === 1 ? 'Key' + key.toUpperCase() : key;
    var target = document.activeElement && document.activeElement !== document.body ? document.activeElement : window;
    target.dispatchEvent(new KeyboardEvent(type, { key: key, code: code === 'Key ' ? 'Space' : code, bubbles: true, cancelable: true }));
  }
  function firePointer(type, x, y) {
    var el = document.elementFromPoint(x, y) || document.body;
    var opts = { clientX: x, clientY: y, bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 };
    el.dispatchEvent(new PointerEvent(type, opts));
    var m = type === 'pointerdown' ? 'mousedown' : type === 'pointerup' ? 'mouseup' : 'mousemove';
    el.dispatchEvent(new MouseEvent(m, opts));
    if (type === 'pointerup') el.dispatchEvent(new MouseEvent('click', opts));
  }
  function runAutosave() {
    if (!autosaveFn) return;
    var st = null; try { st = autosaveFn(); } catch (e) { return; }
    var j = JSON.stringify(st === undefined ? null : st);
    if (j !== lastState && j.length < 15000) { lastState = j; FS.save({ state: st === undefined ? null : st }); }
  }
  addEventListener('pagehide', function () { runAutosave(); });
  function pauseOverlay(on) {
    if (on && !pauseEl) {
      pauseEl = document.createElement('div');
      pauseEl.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45);color:#fff;font:600 34px "Segoe UI",system-ui,sans-serif;letter-spacing:.06em;pointer-events:none';
      pauseEl.textContent = '❚❚  ' + FS.t('paused');
      document.body.appendChild(pauseEl);
    } else if (!on && pauseEl) { pauseEl.remove(); pauseEl = null; }
  }
  var FS = window.FS = {
    lang: q.get('lang') || 'en',
    saved: saved,
    paused: false,
    t: function (k) { return own[k] || fsText[k] || ownEn[k] || dflt[k] || k; },
    ready: function (fn) { if (isReady) fn(); else readyFns.push(fn); },
    save: function (o) { for (var k in o) saved[k] = o[k]; try { parent.postMessage({ type: 'fs-save', data: o }, '*'); } catch (e) {} },
    onPause: function (fn) { pauseFns.push(fn); },
    glyph: function (b) { var k = q.get('pad') || 'xbox'; if (k === 'ps') return b === 'a' ? '✕' : '○'; if (k === 'nin') return b === 'a' ? 'B' : 'A'; return b === 'a' ? 'A' : 'B'; },
    keys: function (key, b) { return key + ' / ' + FS.glyph(b || 'a'); },
    autosave: function (fn) {
      autosaveFn = fn;
      if (!autosaveTimer) autosaveTimer = setInterval(runAutosave, 15000);
    },
    sound: function (name) { if (SOUNDS[name]) SOUNDS[name](); },
    mapPad: function (map) {
      var down = {}, last = {};
      (function loop() {
        var pads = navigator.getGamepads ? navigator.getGamepads() : [], p = null;
        for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { p = pads[i]; break; }
        var b = function (n) { return !!(p && p.buttons[n] && p.buttons[n].pressed); };
        var ax = p ? p.axes[0] || 0 : 0, ay = p ? p.axes[1] || 0 : 0;
        var st = { left: b(14) || ax < -0.5 || vpad.x < 0, right: b(15) || ax > 0.5 || vpad.x > 0, up: b(12) || ay < -0.5 || vpad.y < 0, down: b(13) || ay > 0.5 || vpad.y > 0,
          a: b(0) || vpad.a, b: b(1) || vpad.b, x: b(2), y: b(3), start: b(9) || vpad.start };
        if (!FS.paused) for (var k in map) { var on = !!st[k]; if (on !== !!down[k]) { down[k] = on; fireKey(on ? 'keydown' : 'keyup', map[k]); last[k] = performance.now(); }
          else if (on && /left|right|up|down/.test(k) && performance.now() - last[k] > 160) { fireKey('keydown', map[k]); last[k] = performance.now(); } }
        requestAnimationFrame(loop);
      })();
    },
    rumble: function (strong, weak, ms) {
      var done = false;
      if (vib > 0) {
        var pads = navigator.getGamepads ? navigator.getGamepads() : [];
        for (var i = 0; i < pads.length; i++) {
          var p = pads[i]; if (!p || !p.connected || !(p.vibrationActuator || (p.hapticActuators && p.hapticActuators.length))) continue;
          try { if (!p.vibrationActuator && p.hapticActuators && p.hapticActuators[0]) { p.hapticActuators[0].pulse(Math.min(1, Math.max(+strong || 0, +weak || 0) * vib), +ms || 100); done = true; continue; } p.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration: Math.max(10, Math.min(+ms || 100, 2000)), strongMagnitude: Math.min(1, (+strong || 0) * vib), weakMagnitude: Math.min(1, (+weak || 0) * vib) }).catch(function () {}); done = true; } catch (e) {}
        }
      }
      try { parent.postMessage({ type: 'fs-rumble', strong: +strong || 0, weak: +weak || 0, ms: +ms || 100, handled: done }, '*'); } catch (e) {}
    },
    award: function (id) { if (awarded[id]) return; awarded[id] = true; try { parent.postMessage({ type: 'fs-award', id: String(id) }, '*'); } catch (e) {} },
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
      if (vpad.x) r.x = vpad.x; if (vpad.y) r.y = vpad.y; r.a = r.a || vpad.a; r.b = r.b || vpad.b; r.start = r.start || vpad.start;
      r.aPressed = r.a && !prev.a; r.bPressed = r.b && !prev.b; r.startPressed = r.start && !prev.start;
      r.xPressed = r.x !== 0 && r.x !== prev.x ? r.x : 0; r.yPressed = r.y !== 0 && r.y !== prev.y ? r.y : 0;
      prev = { a: r.a, b: r.b, start: r.start, x: r.x, y: r.y };
      return r;
    },
  };
  window.addEventListener('message', function (ev) {
    if (ev.source !== parent || !ev.data) return;
    if (ev.data.type === 'fs-key' && typeof ev.data.key === 'string') { fireKey(ev.data.down ? 'keydown' : 'keyup', ev.data.key); return; }
    if (ev.data.type === 'fs-pointer') { firePointer(ev.data.kind, innerWidth * ev.data.x, innerHeight * ev.data.y); return; }
    if (ev.data.type === 'fs-vpad' && ev.data.pad) { vpad = ev.data.pad; return; }
    if (ev.data.type === 'fs-pause' || ev.data.type === 'fs-resume') {
      FS.paused = ev.data.type === 'fs-pause';
      if (FS.paused) runAutosave();
      pauseOverlay(FS.paused);
      pauseFns.forEach(function (fn) { try { fn(FS.paused); } catch (e) {} });
    }
  });
  Promise.all([load(q.get('gl')), load(q.get('gf'))]).then(function (r) {
    own = r[0] || {}; ownEn = r[1] || {}; isReady = true;
    readyFns.splice(0).forEach(function (fn) { fn(); });
  });
  /* Online (nur Spiele mit "online" bei features im Manifest). Das Spiel selbst hat keinen Netzwerkzugriff: FreeStation findet einen Gegner,
   * verbindet die Spieler direkt (WebRTC), signiert jeden Zug und prüft die Signatur des Gegners. Meldet das Spiel einen unmöglichen Zug
   * (FS.net.report()), prüft der Server die signierten Züge und sperrt den Schummler automatisch.
   *   FS.net.find()          Gegner suchen und verbinden
   *   FS.net.move(n, c)      Zug Nummer n (ab 1, fortlaufend) mit Wert c (0..9) senden (wird signiert)
   *   FS.net.say(obj)        kleine, unsignierte Nachricht (höchstens 200 Zeichen als JSON)
   *   FS.net.report()        unmöglichen Zug des Gegners melden (Server prüft die Beweise)
   *   FS.net.leave()         Verbindung beenden
   *   FS.net.on(fn)          Ereignisse: {ev:'hello'}, {ev:'state', state:'searching'|'connecting'|'connected'|'closed'|'error', role:'host'|'guest', reason},
   *                          {ev:'move', n, c}, {ev:'say', data}, {ev:'report', verdict}
   */
  var netCbs = [];
  FS.net = {
    available: false,
    on: function (fn) { netCbs.push(fn); },
    find: function () { try { parent.postMessage({ type: 'fs-net', op: 'find' }, '*'); } catch (e) {} },
    move: function (n, c) { try { parent.postMessage({ type: 'fs-net', op: 'move', n: n | 0, c: c | 0 }, '*'); } catch (e) {} },
    say: function (o) { try { parent.postMessage({ type: 'fs-net', op: 'say', data: o }, '*'); } catch (e) {} },
    report: function () { try { parent.postMessage({ type: 'fs-net', op: 'report' }, '*'); } catch (e) {} },
    leave: function () { try { parent.postMessage({ type: 'fs-net', op: 'leave' }, '*'); } catch (e) {} }
  };
  addEventListener('message', function (ev) {
    var d = ev.data; if (!d || d.type !== 'fs-net-ev' || ev.source !== parent) return;
    if (d.ev === 'hello') FS.net.available = true;
    netCbs.forEach(function (fn) { try { fn(d); } catch (e) {} });
  });
  try { parent.postMessage({ type: 'fs-net', op: 'hello' }, '*'); } catch (e) {}

})();
