const { _electron: electron } = require('playwright');
(async () => {
  const app = await electron.launch({ executablePath: '/home/user/FreeStation/node_modules/electron/dist/electron', args: ['/home/user/FreeStation','--no-sandbox','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--disable-vulkan-surface','--ignore-gpu-blocklist','--enable-gpu-rasterization','--ignore-gpu-blocklist'], cwd: '/home/user/FreeStation', env: Object.assign({}, process.env, { FS_USER_DATA: '/tmp/fs-ad', LANGUAGE: 'en' }) });
  const page = await app.firstWindow();
  await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.setBounds({ x: 0, y: 0, width: 1920, height: 1080 }); });
  await page.waitForTimeout(4000);
  const fps = async () => page.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 3000) r(Math.round(n / 3)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  console.log('Startseite fps:', await fps(), await page.evaluate(() => innerWidth + 'x' + innerHeight));
  await page.evaluate(() => window.fsapi.setSettings({ tutorialDone: true })); await page.reload(); await page.waitForTimeout(3500);
  console.log('Startseite fps:', await fps());
  await page.evaluate(() => { const t = [...document.querySelectorAll('.tile')].find(x => x.textContent.includes('Hop')); t.click(); }); await page.waitForTimeout(400); await page.keyboard.press('Enter'); await page.waitForTimeout(3000);
  const fr = page.frames().find(f => f.url().startsWith('fsgame://'));
  console.log('Spiel fps:', fr ? await fr.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 3000) r(Math.round(n / 3)); else requestAnimationFrame(f); }; requestAnimationFrame(f); })) : 'kein Spiel');
  await app.close();
})();
