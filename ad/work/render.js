// Bild-für-Bild-Aufnahme der ECHTEN FreeStation-App mit virtueller Uhr.
// Die App und die Spiele laufen exakt 1/30 s pro Bild (Zeit, Timer, requestAnimationFrame, CSS-Animationen sind virtuell),
// jedes Bild wird fotografiert. So entsteht flüssiges 30-fps-Material, obwohl die Testmaschine keine GPU hat.
// Aufruf: node render.js <szene> [maxSekunden]
const { _electron: electron } = require('playwright');
const fs = require('fs'); const path = require('path'); const cp = require('child_process');
const scenes = require('./scenes.js');
const name = process.argv[2]; const scene = scenes[name];
if (!scene) { console.error('Szene unbekannt:', name, Object.keys(scenes).join(' ')); process.exit(1); }
const FPS = 30, DT = 1000 / FPS;
const OUT = path.join(__dirname, 'frames', name); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const UD = '/tmp/fs-ad-' + name; fs.rmSync(UD, { recursive: true, force: true }); cp.execSync(`cp -r /tmp/fs-ad-seed ${UD}`); if (scene.prep) scene.prep(UD);

const CLOCK = `(() => {
  if (window.__V) return;
  const V = window.__V = { now: 0, base: Date.UTC(2026, 10, 28, 20, 15, 0), seq: 1, timers: [], raf: [] };
  const RealDate = Date; V.realRaf = window.requestAnimationFrame.bind(window);
  performance.now = () => V.now;
  class VDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(V.base + V.now); } static now() { return V.base + V.now; } }
  window.Date = VDate;
  window.requestAnimationFrame = (cb) => { const id = V.seq++; V.raf.push({ id, cb }); return id; };
  window.cancelAnimationFrame = (id) => { V.raf = V.raf.filter((r) => r.id !== id); };
  const addT = (cb, ms, a, iv) => { const id = V.seq++; V.timers.push({ id, t: V.now + Math.max(0, +ms || 0), cb, a, iv }); return id; };
  window.setTimeout = (cb, ms, ...a) => addT(cb, ms, a, 0);
  window.setInterval = (cb, ms, ...a) => addT(cb, Math.max(1, +ms || 1), a, Math.max(1, +ms || 1));
  window.clearTimeout = window.clearInterval = (id) => { V.timers = V.timers.filter((t) => t.id !== id); };
  const fire = (t) => { try { typeof t.cb === 'function' ? t.cb(...t.a) : 0; } catch (e) { console.error(e); } };
  V.tick = (dt) => {
    V.now += dt;
    for (let guard = 0; guard < 500; guard++) {
      const due = V.timers.filter((t) => t.t <= V.now).sort((a, b) => a.t - b.t)[0]; if (!due) break;
      if (due.iv) due.t += due.iv; else V.timers = V.timers.filter((t) => t !== due);
      fire(due);
    }
    const list = V.raf; V.raf = [];
    for (const r of list) { try { r.cb(V.now); } catch (e) { console.error(e); } }
    try { document.getAnimations().forEach((a) => { if (a.__v === undefined) { a.__v = V.now - (a.currentTime || 0); a.pause(); } a.currentTime = V.now - a.__v; }); } catch (e) { /* kein Dokument */ }
  };
  // Sanftes Scrollen sofort: sonst läuft es in Echtzeit und passt nicht zur virtuellen Uhr
  const sib = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (o) { return sib.call(this, typeof o === 'object' ? Object.assign({}, o, { behavior: 'auto' }) : o); };
  document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*{scroll-behavior:auto!important}'; document.head.appendChild(s); });
})();`;

(async () => {
  const app = await electron.launch({
    executablePath: '/home/user/FreeStation/node_modules/electron/dist/electron',
    args: ['/home/user/FreeStation', '--no-sandbox', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-webgpu-adapter=swiftshader', '--disable-vulkan-surface', '--ignore-gpu-blocklist', '--force-device-scale-factor=1.5'],
    cwd: '/home/user/FreeStation', env: Object.assign({}, process.env, { FS_USER_DATA: UD, FS_PLATFORM: 'win32', LANGUAGE: scene.lang || 'en' }),
  });
  await app.context().addInitScript(CLOCK);
  const page = await app.firstWindow();
  await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.setFullScreen(false); w.setBounds({ x: 0, y: 0, width: 1280, height: 720 }); w.setContentSize(1280, 720); });
  await page.reload(); await page.waitForTimeout(1500);
  console.log('Fenster:', await page.evaluate(() => innerWidth + 'x' + innerHeight + ' @' + devicePixelRatio));
  let frame = 0, recording = false, t0 = Date.now();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const tickAll = async () => {
    for (const f of page.frames()) { try { await f.evaluate((dt) => window.__V && window.__V.tick(dt), DT); } catch (e) { /* Frame lädt */ } }
  };
  const settle = () => page.evaluate(() => new Promise((r) => { const R = window.__V.realRaf; R(() => R(r)); })).catch(() => {});
  const h = {
    page, app,
    // n Sekunden vergehen lassen; mit rec=true wird jedes Bild gespeichert
    async wait(sec, rec = recording) {
      const n = Math.round(sec * FPS);
      for (let i = 0; i < n; i++) {
        await tickAll(); await settle();
        if (rec) { await page.screenshot({ path: path.join(OUT, String(frame).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 93 }); frame++; if (frame % 60 === 0) process.stdout.write(name + ' ' + (frame / FPS).toFixed(0) + 's  (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s real)\r'); }
      }
    },
    async warm(sec) { await h.wait(sec, false); },
    start() { recording = true; }, stop() { recording = false; },
    async key(k, after = 0) { await page.keyboard.press(k); if (after) await h.wait(after); },
    async click(sel) { await page.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); }, sel); },
    async tile(text) { await page.evaluate((t) => { const e = [...document.querySelectorAll('.tile')].find((x) => x.textContent.includes(t) || (x.querySelector('img') && (x.querySelector('img').src || '').includes(t.toLowerCase().replace(/\s+/g, '-')))); if (e) e.click(); }, text); },
    async focusText(sel, text) { await page.evaluate(([s, t]) => { const e = [...document.querySelectorAll(s)].find((x) => x.textContent.includes(t)); if (e) e.click(); }, [sel, text]); },
    async game(fn) { const f = page.frames().find((x) => x.url().startsWith('fsgame://')); if (f) return f.evaluate(fn).catch(() => {}); },
    FPS,
  };
  await scene.run(h, scene.seconds);
  console.log('\n' + name + ': ' + frame + ' Bilder (' + (frame / FPS).toFixed(1) + ' s) in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s' + (errors.length ? '  Fehler: ' + errors.slice(0, 3).join(' | ') : ''));
  await app.close();
  if (frame) cp.execSync(`ffmpeg -v error -y -framerate ${FPS} -i ${OUT}/%05d.jpg -vf scale=1920:1080:flags=lanczos -c:v libx264 -preset slow -crf 14 -pix_fmt yuv420p ${path.join(__dirname, 'clips', name + '.mp4')}`);
})().catch((e) => { console.error('FEHLER', e); process.exit(1); });
