'use strict';
/**
 * PC-Streaming: Spiele laufen auf deinem Spiele-PC (Sunshine oder NVIDIA GameStream) und werden mit Moonlight nach FreeStation übertragen.
 * Moonlight wird (wie chiaki-ng) unverändert als eigenes Programm mitgeliefert und von FreeStation gestartet. Rein (ohne Electron) zum Testen: Parser und Prüfungen.
 */
const HOST_RE = /^[A-Za-z0-9][A-Za-z0-9.\-:]{0,98}$/;
const validHost = (h) => typeof h === 'string' && HOST_RE.test(h.trim());
const validApp = (a) => typeof a === 'string' && a.length >= 1 && a.length <= 80 && !/[\u0000-\u001f]/.test(a);
const NOISE = /^(searching|connecting|loading|warning|error|info|debug|\[|moonlight|starting|using|found|waiting|usage|options|commands)/i;
/** Ausgabe von "Moonlight list <host>": ein Programmname je Zeile, dazu Meldungszeilen, die wir weglassen. */
function parseList(out) {
  const seen = new Set(), res = [];
  for (const raw of String(out || '').split(/\r?\n/)) {
    const l = raw.replace(/^\s*[-*•]\s*/, '').trim();
    if (!l || l.length > 80 || NOISE.test(l) || /^\d+\s*(\/|of)\s*\d+/.test(l) || seen.has(l.toLowerCase())) continue;
    seen.add(l.toLowerCase()); res.push(l);
  }
  return res.slice(0, 40);
}
/** PIN aus der Kopplungs-Ausgabe: "Please enter the following PIN on the target PC: 1234" */
function parsePin(out) { const m = /PIN[^0-9]{0,40}(\d{4})/i.exec(String(out || '')); return m ? m[1] : null; }
module.exports = { validHost, validApp, parseList, parsePin };
