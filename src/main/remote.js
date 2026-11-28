'use strict';
/**
 * Handy als Fernbedienung (wie die PlayStation-App): kleiner Webserver im eigenen WLAN.
 * Das Handy öffnet http://<PC-Adresse>:47800, gibt den 6-stelligen Code ein und hat dann
 * Steuerkreuz, OK, Zurück, Home/Schnellmenü und Texteingabe. Nur Tasten, keine Dateien, kein Zugriff auf den PC.
 * Aus, solange der Spieler es nicht in den Einstellungen einschaltet. Falsche Codes werden gebremst.
 */
const http = require('http');
const os = require('os');
const crypto = require('crypto');

const PORT = 47800;
const KEYS = ['up', 'down', 'left', 'right', 'ok', 'back', 'home', 'menu', 'x', 'y'];
let server = null, code = '', onKey = () => {}, fails = [];

function lanAddresses() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  return out;
}
const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<title>FreeStation Remote</title><style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}body{margin:0;background:#0b0b0f;color:#fff;font:16px system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;gap:18px;padding:20px;min-height:100vh;user-select:none}
h1{font-size:20px;margin:6px 0 0}.bar{height:4px;width:120px;background:linear-gradient(90deg,#ff8a1f 33%,#8b5cf6 33% 66%,#3ddc84 66%);border-radius:2px}
input{font:inherit;padding:12px 14px;border-radius:12px;border:1px solid #333;background:#16161c;color:#fff;width:100%;max-width:320px;text-align:center}
.pad{display:grid;grid-template-areas:". u ." "l o r" ". d .";grid-template-columns:repeat(3,84px);grid-template-rows:repeat(3,84px);gap:8px}
button{font:inherit;border:0;border-radius:18px;background:#22222a;color:#fff;font-size:26px;font-weight:700;touch-action:manipulation}button:active{background:#fff;color:#000}
.o{grid-area:o;border-radius:50%;background:#ff8a1f;color:#111}.u{grid-area:u}.d{grid-area:d}.l{grid-area:l}.r{grid-area:r}
.row{display:flex;gap:10px;width:100%;max-width:320px}.row button{flex:1;height:56px;font-size:17px}.t{display:flex;gap:8px;width:100%;max-width:320px}.t input{flex:1}.t button{width:70px;font-size:16px}
#s{color:#9a9aa5;font-size:14px;min-height:18px}</style></head><body>
<h1>FreeStation</h1><div class="bar"></div><input id="c" inputmode="numeric" maxlength="6" placeholder="Code" autocomplete="one-time-code"><div id="s"></div>
<div class="pad"><button class="u" data-k="up">▲</button><button class="l" data-k="left">◀</button><button class="o" data-k="ok">OK</button><button class="r" data-k="right">▶</button><button class="d" data-k="down">▼</button></div>
<div class="row"><button data-k="back">↩ Back</button><button data-k="home">⌂ Home</button><button data-k="menu">☰</button></div>
<div class="t"><input id="txt" placeholder="Text"><button id="send">↵</button></div>
<script>
var c=document.getElementById('c'),s=document.getElementById('s');try{c.value=localStorage.getItem('fsc')||''}catch(e){}
function send(b){b.code=c.value.trim();try{localStorage.setItem('fsc',b.code)}catch(e){}
fetch('/k',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(function(r){s.textContent=r.ok?'✓':(r.status===403?'Code?':'…');if(navigator.vibrate)navigator.vibrate(12)}).catch(function(){s.textContent='offline'})}
document.querySelectorAll('[data-k]').forEach(function(b){b.addEventListener('click',function(){send({key:b.dataset.k})})});
document.getElementById('send').onclick=function(){var t=document.getElementById('txt');if(t.value){send({text:t.value});t.value=''}};
</script></body></html>`;

function start(cb) {
  onKey = cb || onKey;
  if (server) return info();
  code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  server = http.createServer((req, res) => {
    if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY' }); return res.end(PAGE);
    }
    if (req.method !== 'POST' || req.url !== '/k') { res.writeHead(404); return res.end(); }
    let body = '';
    req.on('data', (d) => { body += d; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      const now = Date.now(); fails = fails.filter((t) => now - t < 60000);
      if (fails.length >= 10) { res.writeHead(429); return res.end(); }
      let j = {}; try { j = JSON.parse(body); } catch (e) { /* leer */ }
      if (typeof j.code !== 'string' || j.code.length !== code.length || !crypto.timingSafeEqual(Buffer.from(j.code), Buffer.from(code))) { fails.push(now); res.writeHead(403); return res.end(); }
      if (typeof j.key === 'string' && KEYS.includes(j.key)) onKey({ key: j.key });
      else if (typeof j.text === 'string' && j.text.length <= 200) onKey({ text: j.text });
      res.writeHead(204); res.end();
    });
  });
  server.on('error', () => { server = null; });
  server.listen(PORT, '0.0.0.0');
  return info();
}
function stop() { if (server) { server.close(); server = null; code = ''; } return info(); }
function info() { return { on: !!server, code, port: PORT, urls: lanAddresses().map((a) => 'http://' + a + ':' + PORT) }; }
module.exports = { start, stop, info, PORT };
