// Erzeugt den Ausgangszustand für die Aufnahme: alle Store-Spiele installiert, Demo-Konto angemeldet, Einführung erledigt.
const { _electron: electron } = require('playwright'); const fs = require('fs');
(async () => {
  fs.rmSync('/tmp/fs-ad-seed', { recursive: true, force: true });
  const app = await electron.launch({ executablePath: '/home/user/FreeStation/node_modules/electron/dist/electron', args: ['/home/user/FreeStation', '--no-sandbox'], cwd: '/home/user/FreeStation', env: Object.assign({}, process.env, { FS_USER_DATA: '/tmp/fs-ad-seed', LANGUAGE: 'en' }) });
  const page = await app.firstWindow(); await page.waitForTimeout(3500);
  for (const id of ['tile-2048', 'hextris', 'vektor-run', 'neon-snake', 'orbit-breaker', 'pair-pop', 'prism-stack']) { const r = await page.evaluate((x) => window.fsapi.storeInstall(x), id); console.log(id, r.ok); }
  const u = 'adcast_' + Math.random().toString(36).slice(2, 7);
  const r = await page.evaluate(([u]) => window.fsapi.register(u, 'Alex', 'adcast-pass-123'), [u]); console.log('account', r.ok, u);
  await page.evaluate(() => window.fsapi.setSettings({ tutorialDone: true, clock: '12', defenderScan: true }));
  fs.writeFileSync('/tmp/fs-ad-user.txt', u);
  await page.waitForTimeout(3000); await app.close();
})();
