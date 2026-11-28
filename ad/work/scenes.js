// Szenen für die Werbung. Jede läuft in der ECHTEN App (siehe render.js). h.warm = ohne Aufnahme vorlaufen, h.start = Aufnahme beginnen.
const fs = require('fs');
const ST = (ud) => JSON.parse(fs.readFileSync(ud + '/settings.json', 'utf8'));
const SAVE = (ud, s) => fs.writeFileSync(ud + '/settings.json', JSON.stringify(s, null, 1));
const nav = (i) => `(() => { const it = document.querySelectorAll('#setNav .set-item')[${i}]; it.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, movementX: 1 })); })()`;
const tab = (id) => `document.querySelector('[data-tab="${id}"]').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, movementX: 1 }))`;
async function playGame(h, tileName, secs, keys, startKey = 'Enter') {
  await h.warm(4.0); h.start(); await h.wait(0.5);
  await h.tile(tileName); await h.wait(1.0);
  await h.key('Enter'); await h.wait(2.2);
  await h.key(startKey, 0.4);
  let t = 0, i = 0; const total = secs - 4.1;
  while (t < total) { const [k, d] = keys[i % keys.length]; await h.key(k, d); t += d; i++; }
}
module.exports = {
  boot: { seconds: 4.2, run: async (h) => { h.start(); await h.wait(4.2); } },
  home: { seconds: 8.2, run: async (h) => {
    await h.warm(4.0); h.start(); await h.wait(0.8);
    for (let i = 0; i < 5; i++) await h.key('ArrowRight', 1.15);
    await h.key('ArrowLeft', 1.0); await h.wait(0.6);
  } },
  hero: { seconds: 4, run: async (h) => { await h.warm(4.0); await h.tile('Hop'); await h.warm(0.5); h.start(); await h.wait(4.0); } },
  play_vektor: { seconds: 9, run: (h) => playGame(h, 'Vektor', 9, [['ArrowLeft', 0.55], ['ArrowRight', 0.7], ['ArrowRight', 0.5], ['ArrowLeft', 0.6], ['ArrowLeft', 0.5], ['ArrowRight', 0.65]]) },
  play_hop: { seconds: 7, run: (h) => playGame(h, 'Hop', 7, [['ArrowRight', 0.42], ['ArrowDown', 0.42], ['ArrowRight', 0.42], ['ArrowDown', 0.42], ['ArrowLeft', 0.42], ['ArrowUp', 0.42]]) },
  play_snake: { seconds: 6.5, run: (h) => playGame(h, 'Neon', 6.5, [['ArrowRight', 0.7], ['ArrowDown', 0.7], ['ArrowLeft', 0.7], ['ArrowDown', 0.5], ['ArrowRight', 0.8], ['ArrowUp', 0.6]]) },
  play_2048: { seconds: 6.5, run: (h) => playGame(h, '2048', 6.5, [['ArrowLeft', 0.5], ['ArrowUp', 0.5], ['ArrowRight', 0.5], ['ArrowDown', 0.5]], 'Escape') },
  play_prism: { seconds: 6, run: (h) => playGame(h, 'Prism', 6, [[' ', 0.9], [' ', 0.8], [' ', 0.85], [' ', 0.9]]) },
  play_orbit: { seconds: 6, run: (h) => playGame(h, 'Orbit', 6, [['ArrowLeft', 0.45], ['ArrowRight', 0.6], ['ArrowRight', 0.4], ['ArrowLeft', 0.55]], ' ') },
  quick: { seconds: 5, run: async (h) => {
    await h.warm(4.0); await h.tile('Hop'); await h.warm(0.8); await h.key('Enter'); await h.warm(2.6); await h.key('Enter'); await h.warm(1.2);
    await h.key('ArrowRight', 0.0); await h.warm(0.3); h.start(); await h.wait(0.7);
    await h.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.send('fs:home')); await h.wait(4.3);
  } },
  store: { seconds: 11, run: async (h) => {
    await h.page.evaluate(() => window.fsapi.uninstall('vektor-run')); await h.warm(4.0);
    await h.tile('Store'); await h.warm(3.0); h.start(); await h.wait(1.8);
    await h.page.evaluate(() => { const i = document.querySelector('#storeFilters input'); i.focus(); });
    for (const ch of 'snake') { await h.page.keyboard.type(ch); await h.wait(0.28); }
    await h.wait(1.0);
    await h.page.evaluate(() => { const i = document.querySelector('#storeFilters input'); i.value = ''; i.dispatchEvent(new Event('input')); });
    await h.wait(0.6);
    await h.focusText('#storeFilters .chip', 'Controller'); await h.wait(1.0);
    await h.focusText('#storeFilters .chip', 'All'); await h.wait(0.6);
    await h.page.evaluate(() => { const c = document.querySelector('#storeGrid [data-id="vektor-run"]'); if (c) c.click(); });
    await h.wait(3.2);
  } },
  account: { seconds: 7, run: async (h) => {
    await h.warm(4.0); h.start(); await h.wait(0.6);
    await h.click('#btnQuick'); await h.wait(2.5);
    await h.key('ArrowDown', 0.9); await h.key('ArrowDown', 0.9); await h.key('ArrowDown', 0.9); await h.wait(1.4);
  } },
  pc: { seconds: 6, prep: (ud) => { fs.mkdirSync('/tmp/Games/Starlight Racer', { recursive: true }); fs.writeFileSync('/tmp/Games/Starlight Racer/starlight.exe', 'MZ'); const s = ST(ud); s.pcGames = [{ id: 'pc-demo1', name: 'Starlight Racer', path: '/tmp/Games/Starlight Racer/starlight.exe', scan: 'clean' }]; SAVE(ud, s); },
    run: async (h) => { await h.warm(4.0); h.start(); await h.wait(0.7); await h.page.evaluate(tab('pc')); await h.wait(2.2); await h.key('ArrowRight', 2.0); await h.wait(1.0); } },
  tv: { seconds: 9, run: async (h) => {
    await h.warm(4.0); h.start(); await h.wait(0.5); await h.click('#btnSettings'); await h.wait(1.2);
    await h.page.evaluate(nav(3)); await h.wait(2.6);
    await h.page.evaluate(() => { const b = [...document.querySelectorAll('#setBody .chip')].find((x) => /2 %|2%/.test(x.textContent)); if (b) b.click(); }); await h.wait(1.4);
    await h.focusText('#setBody .row-opt', 'remote control'); await h.wait(0.4);
    await h.focusText('#setBody .row-opt', 'Phone as'); await h.wait(3.0);
  } },
  setup: { seconds: 10, run: async (h) => {
    await h.warm(4.0); h.start(); await h.wait(0.4); await h.click('#btnSettings'); await h.wait(0.9);
    await h.page.evaluate(nav(7)); await h.wait(1.2);
    await h.focusText('#setBody .row-opt', 'Console setup'); await h.wait(2.6);
    await h.key('Enter', 2.4); await h.key('Enter', 2.6);
  } },
  osk: { seconds: 7, prep: (ud) => { const s = ST(ud); s.inputMode = 'gamepad'; SAVE(ud, s); },
    run: async (h) => {
      await h.warm(4.0); await h.tile('Library'); await h.warm(1.0); h.start(); await h.wait(1.0);
      await h.page.evaluate(() => { const i = document.querySelector('#libFilters input'); i._act(); }); await h.wait(1.0);
      for (const ch of 'prism') { await h.page.evaluate((c) => { const k = [...document.querySelectorAll('#osk .osk-k')].find((b) => b.textContent === c); if (k) k.click(); }, ch); await h.wait(0.4); }
      await h.wait(1.8);
    } },
  media: { seconds: 5.5, run: async (h) => {
    await h.warm(4.0); h.start(); await h.wait(0.5); await h.page.evaluate(tab('media')); await h.wait(2.0); await h.key('ArrowRight', 2.2); await h.wait(0.8);
  } },
  lang: { seconds: 8.5, run: async (h) => {
    await h.warm(4.0); h.start(); await h.wait(0.4); await h.click('#btnSettings'); await h.wait(1.3);
    const pick = async (code) => { await h.page.evaluate((c) => { const r = [...document.querySelectorAll('#setBody .row-opt')].find((x) => x.lang === c); if (r) r.click(); }, code); };
    await pick('ja'); await h.wait(1.7); await pick('ar'); await h.wait(2.2); await pick('de'); await h.wait(1.8); await pick('en'); await h.wait(1.0);
  } },
  about: { seconds: 5, run: async (h) => {
    await h.warm(4.0); h.start(); await h.wait(0.4); await h.click('#btnSettings'); await h.wait(1.0); await h.page.evaluate(nav(9)); await h.wait(1.8);
    await h.page.evaluate(() => { document.querySelector('#setBody').scrollBy({ top: 330 }); }); await h.wait(1.8);
  } },
};
