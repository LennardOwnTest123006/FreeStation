'use strict';
/**
 * Reine Hilfsfunktionen für die PC-Spiele-Erkennung (ohne Electron, damit sie testbar sind):
 * schöne Namen (ohne .exe), Erkennung von Spielen und Launchern im Startmenü, Entfernen von Doppelten.
 */
const path = require('path');

// Bekannte Programme: Dateiname (nur Buchstaben und Zahlen, klein) → schöner Name
const ALIAS = {
  robloxplayerbeta: 'Roblox', robloxplayerlauncher: 'Roblox', robloxplayer: 'Roblox', robloxstudiobeta: 'Roblox Studio', robloxstudiolauncherbeta: 'Roblox Studio',
  minecraftlauncher: 'Minecraft Launcher', minecraft: 'Minecraft', javaw: 'Java', java: 'Java',
  fortniteclientwin64shipping: 'Fortnite', epicgameslauncher: 'Epic Games Launcher', leagueclient: 'League of Legends', valorantwin64shipping: 'Valorant',
  battlenet: 'Battle.net', eadesktop: 'EA App', ubisoftconnect: 'Ubisoft Connect', upc: 'Ubisoft Connect', galaxyclient: 'GOG Galaxy',
};
// Produktnamen, die nichts über das Spiel sagen (kommen aus den Dateieigenschaften mancher .exe)
const GENERIC_PRODUCT = /^(microsoft.*windows.*|unity|unreal ?engine|ue4|ue5|launcher|game|application|app|setup|electron|chromium|java\(tm\).*|openjdk.*|nw\.js|node\.?js)$/i;

/** "RobloxPlayerBeta.exe" → "Roblox", "my_cool-game.exe" → "My Cool Game". Nie mit .exe am Ende. */
function cleanName(raw) {
  let n = String(raw == null ? '' : raw).trim().replace(/\.(exe|lnk|app|url)$/i, '').trim();
  const key = n.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (ALIAS[key]) return ALIAS[key];
  for (let i = 0; i < 3; i++) n = n.replace(/\s*[-–]\s*(win(dows)?(32|64)?|x64|x86|shipping|release|launcher)$/gi, '');
  n = n.replace(/[_]+/g, ' ').replace(/(?<=[a-z0-9])(?=[A-Z][a-z])/g, ' ').replace(/\s+/g, ' ').trim();
  if (n && n === n.toLowerCase()) n = n.replace(/(^|[ -])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  return (n || 'Game').slice(0, 40);
}

/** Besten Namen für eine .exe wählen: Produktname aus den Dateieigenschaften, sonst Ordner-/Dateiname. */
function pickExeName(file, product, description) {
  const p = String(product || '').trim(), d = String(description || '').trim();
  if (p && !GENERIC_PRODUCT.test(p) && p.length <= 60) return cleanName(p);
  if (d && !GENERIC_PRODUCT.test(d) && d.length <= 40 && !/\.exe$/i.test(d)) return cleanName(d);
  const P = /\\/.test(file) ? path.win32 : path;
  const base = P.basename(file).replace(/\.exe$/i, ''), dir = P.basename(P.dirname(file));
  const generic = /^(game|main|launcher|start|run|play|app|client|bin|binaries|win64|x64|release|shipping)$/i.test(base.replace(/[^a-z]/gi, ''));
  return cleanName(generic || base.length < 3 ? dir : base);
}

const SKIP_LINK = /uninstall|deinstall|setup|install|updater?\b|update\b|redist|readme|help|manual|website|web site|support|documentation|license|crash|report|repair|settings|configur|steam support|release notes|changelog|verwalt|entfern/i;
const LAUNCHER_ONLY = /^(steam|epic games launcher)$/i; // die Spiele darin werden einzeln gefunden
const GAME_NAME = /\b(?:minecraft|roblox|fortnite|valorant|league of legends|genshin|honkai|zenless|osu!?|terraria|stardew|among us|rocket league|apex legends|overwatch|diablo|world of warcraft|call of duty|counter-?strike|dota|fall guys|rust\b|grand theft auto|gta ?v?|cyberpunk|witcher|elden ring|blender game|cities: skylines|hollow knight|celeste|factorio|satisfactory|no man'?s sky|the sims|assassin|far cry|forza|halo|age of empires|starcraft|hearthstone|warframe|path of exile|lost ark|destiny|rainbow six|pubg|vrchat|beat saber|lethal company|palworld|baldur|helldivers|team fortress|left 4 dead|portal|half-life|garry|valheim|raft|subnautica|ark:|7 days|project zomboid|cs2)(?!\w)/i;
const GAME_PATH = /[\\/](steamapps|steamlibrary|epic games|gog games|gog galaxy[\\/]games|riot games|ubisoft|battle\.net|ea games|electronic arts|rockstar games|origin games|xboxgames|mojang|games)[\\/]/i;

/** Ist dieses Startmenü-Programm ein Spiel oder ein Spiele-Launcher? */
function classifyLink(name, target) {
  const n = String(name || '');
  if (!n || SKIP_LINK.test(n) || LAUNCHER_ONLY.test(n.trim())) return 'skip';
  if (GAME_NAME.test(n) || GAME_PATH.test(String(target || ''))) return 'game';
  return 'app';
}

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').replace(/launcher$/, '');
/** Doppelte entfernen (gleicher Name aus mehreren Quellen). Die Reihenfolge in `list` entscheidet: der erste Eintrag bleibt. */
function dedupe(list) {
  const seen = new Set(), out = [];
  for (const g of list) { const k = norm(g.name) || g.id; if (seen.has(k) || seen.has(g.id)) continue; seen.add(k); seen.add(g.id); out.push(g); }
  return out;
}


/* ---------- Spiele an ihren Dateien erkennen (ohne Namensliste): Engines, Steam-/Epic-Bibliotheken, Anti-Cheat ---------- */
// Ein einziger dieser Hinweise reicht (Engines und Spiele-Dienste, die kein normales Programm mitbringt)
const STRONG_FILES = new Set(['unityplayer.dll', 'gameassembly.dll', 'unitycrashhandler64.exe', 'unitycrashhandler32.exe', 'steam_api.dll', 'steam_api64.dll', 'steamclient64.dll', 'eossdk-win64-shipping.dll',
  'galaxy.dll', 'galaxy64.dll', 'easyanticheat.exe', 'easyanticheat_eos_setup.exe', 'beclient.dll', 'beclient_x64.dll', 'ue4prereqsetup_x64.exe', 'ue5prereqsetup_x64.exe', 'data.win', 'game.pck',
  'physx3_x64.dll', 'physx3common_x64.dll', 'fmodstudio.dll', 'fmod64.dll', 'fmodex64.dll', 'nvngx_dlss.dll', 'amd_fidelityfx_dx12.dll', 'discord_game_sdk.dll', 'bink2w64.dll', 'binkw64.dll', 'oo2core_9_win64.dll', 'oo2core_8_win64.dll']);
const STRONG_DIRS = new Set(['il2cpp_data', 'easyanticheat', 'battleye']); // 'engine' und 'redist' gibt es auch in normalen Programmen
const WEAK_FILES = new Set(['openal32.dll', 'xinput1_3.dll', 'xinput1_4.dll', 'xinput9_1_0.dll', 'd3dx9_43.dll', 'sdl2.dll', 'sdl3.dll', 'fmod.dll', 'libogg.dll', 'libvorbis.dll', 'libvorbisfile.dll', 'dinput8.dll', 'steam_appid.txt']);
// Programme, die nur eine Web-Oberfläche oder ein Programmier-Gerüst mitbringen (Electron, Chromium, Qt-Werkzeuge, Java): nie ein Spiel, wenn kein starker Hinweis da ist
const APP_MARKERS = ['chrome_100_percent.pak', 'resources.pak', 'libegl.dll', 'libglesv2.dll', 'ffmpeg.dll', 'v8_context_snapshot.bin', 'icudtl.dat', 'qt5core.dll', 'qt6core.dll', 'jre', 'java.exe', 'javaw.exe'];
/** Gehört dieser Name oder Pfad zu FreeStation selbst? Das taucht nie in der Spieleliste auf. */
function isSelf(name, exePath, selfPath) {
  if (/^free ?station\b/i.test(String(name || '').trim())) return true;
  const p = String(exePath || '').toLowerCase(); if (!p) return false;
  return (selfPath && p === String(selfPath).toLowerCase()) || /[\\/]free ?station[\\/]/i.test(p) && /free ?station\.exe$/i.test(p);
}
/** names: Namen (klein) der Dateien/Ordner im Programmordner. exePath: Pfad der .exe. */
function looksLikeGame(names, exePath) {
  const n = names instanceof Set ? names : new Set(names || []);
  let webApp = false; for (const m of APP_MARKERS) if (n.has(m)) { webApp = true; break; }
  const p = String(exePath || '').toLowerCase();
  if (/-win(64|32)-shipping\.exe$/.test(p) || /[\\/]binaries[\\/]win(64|32)[\\/]/.test(p)) return true; // Unreal Engine
  for (const f of n) {
    if (STRONG_FILES.has(f) || STRONG_DIRS.has(f)) return true;
    if (/_data$/.test(f) && n.has('managed')) return true;            // Unity (Mono): <Spiel>_Data\Managed
    if (/\.pck$/.test(f) || (/\.pak$/.test(f) && !webApp)) return true;           // Godot / Unreal / Quake-Engines
  }
  if (webApp) return false;
  let weak = 0; for (const f of n) if (WEAK_FILES.has(f)) weak++;
  if (weak >= 2) return true;
  for (const f of n) if (/_data$/.test(f)) { if (n.has('mono') || n.has('monobleedingedge') || n.has('mono-2.0-bdwgc.dll')) return true; }
  return false;
}

const BAD_EXE = /unins|uninstall|setup|install|crash|report|redist|vcredist|vc_redist|dxsetup|dotnet|updater?|patcher|launcherhelper|helper|service|diagnos|notification|cef|webhelper|anticheat|easyanticheat|battleye|eac|ue4prereq|ue5prereq|handler|benchmark|editor|modtool|config|register|drm/i;
/** Aus den .exe-Dateien eines Spielordners die richtige zum Starten wählen: passt zum Ordnernamen, sonst die größte. files: [{name, size}] */
function pickMainExe(files, folderName) {
  const exes = (files || []).filter((f) => /\.exe$/i.test(f.name) && !BAD_EXE.test(f.name));
  if (!exes.length) return null;
  const key = norm(folderName);
  const byName = exes.find((f) => key && (norm(f.name.replace(/\.exe$/i, '')) === key || key.startsWith(norm(f.name.replace(/\.exe$/i, ''))) && norm(f.name).length >= 4));
  if (byName) return byName.name;
  return exes.slice().sort((a, b) => (b.size || 0) - (a.size || 0))[0].name;
}

module.exports = { isSelf, cleanName, pickExeName, classifyLink, dedupe, looksLikeGame, pickMainExe, ALIAS };
