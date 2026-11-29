'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const p = require('../src/main/pcscan');

test('Namen: nie .exe, bekannte Programme bekommen den richtigen Namen', () => {
  assert.equal(p.cleanName('RobloxPlayerBeta.exe'), 'Roblox');
  assert.equal(p.cleanName('MinecraftLauncher.exe'), 'Minecraft Launcher');
  assert.equal(p.cleanName('StardewValley.exe'), 'Stardew Valley');
  assert.equal(p.cleanName('hollow knight.EXE'), 'Hollow Knight');
  assert.equal(p.cleanName('Game-Win64-Shipping.exe'), 'Game');
  assert.equal(p.cleanName('Starlight Racer.lnk'), 'Starlight Racer');
});
test('Name aus Dateieigenschaften, sonst Ordnername bei allgemeinen Dateinamen', () => {
  assert.equal(p.pickExeName('C:\\Games\\Starlight Racer\\starlight.exe', 'Starlight Racer', 'x'), 'Starlight Racer');
  assert.equal(p.pickExeName('C:\\Games\\Foo Bar\\game.exe', 'Unity', ''), 'Foo Bar');
});
test('Spiele werden an Engines und Spiele-Dateien erkannt, normale Programme nicht', () => {
  assert.ok(p.looksLikeGame(['unityplayer.dll', 'game.exe'], 'C:\\G\\x\\game.exe'));
  assert.equal(p.looksLikeGame(['engine', 'game.exe'], 'C:\\G\\x\\game.exe'), false); // "engine" allein gibt es auch in normalen Programmen
  assert.ok(p.looksLikeGame(['engine', 'game'], 'C:\\G\\Binaries\\Win64\\game.exe'));
  assert.ok(p.looksLikeGame([], 'D:\\Games\\Foo\\Foo\\Binaries\\Win64\\Foo-Win64-Shipping.exe'));
  assert.ok(p.looksLikeGame(['foo_data', 'managed'], 'x.exe'));
  assert.ok(p.looksLikeGame(['steam_api64.dll'], 'x.exe'));
  assert.ok(p.looksLikeGame(['sdl2.dll', 'openal32.dll'], 'x.exe'));
  assert.ok(!p.looksLikeGame(['winword.exe', 'office.dll', 'resources'], 'C:\\Program Files\\Office\\winword.exe'));
  assert.ok(!p.looksLikeGame(['d3dcompiler_47.dll', 'app.exe'], 'x.exe'));
});
test('Richtige .exe zum Starten, Launcher und Programme werden nicht als Spiel angezeigt', () => {
  assert.equal(p.pickMainExe([{ name: 'unins000.exe', size: 9e5 }, { name: 'StardewValley.exe', size: 5e6 }, { name: 'crashreporter.exe', size: 1e6 }], 'Stardew Valley'), 'StardewValley.exe');
  assert.equal(p.pickMainExe([{ name: 'a.exe', size: 1e6 }, { name: 'run.exe', size: 9e6 }], 'Some Game'), 'run.exe');
  assert.equal(p.classifyLink('Battle.net', 'C:\\x.exe'), 'app');
  assert.equal(p.classifyLink('Steam', 'C:\\x.exe'), 'skip');
  assert.equal(p.classifyLink('Uninstall Foo', 'C:\\x.exe'), 'skip');
  assert.equal(p.classifyLink('Minecraft Launcher', 'C:\\x.exe'), 'game');
});
test('Doppelte Einträge aus mehreren Quellen werden zusammengefasst', () => {
  assert.deepEqual(p.dedupe([{ id: 'a', name: 'Minecraft Launcher' }, { id: 'b', name: 'Minecraft' }, { id: 'c', name: 'Roblox' }]).map((x) => x.id), ['a', 'c']);
});

test('Electron-Programme und FreeStation selbst sind keine Spiele', () => {
  const p = require('../src/main/pcscan');
  assert.equal(p.looksLikeGame(['chrome_100_percent.pak', 'resources.pak', 'd3dcompiler_47.dll', 'vulkan-1.dll', 'libegl.dll'], 'C:\\Arduino\\arduino.exe'), false);
  assert.equal(p.looksLikeGame(['unityplayer.dll'], 'C:\\G\\g.exe'), true);
  assert.equal(p.isSelf('FreeStation', ''), true);
  assert.equal(p.isSelf('Roblox', ''), false);
  assert.equal(p.classifyLink('Cosumer Tool', 'C:\\x.exe'), 'app');
});
