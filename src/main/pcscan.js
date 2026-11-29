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
const GAME_NAME = /minecraft|roblox|fortnite|valorant|league of legends|genshin|honkai|zenless|osu!?|terraria|stardew|among us|rocket league|apex legends|overwatch|diablo|world of warcraft|call of duty|counter-?strike|dota|fall guys|rust\b|grand theft auto|gta ?v?|cyberpunk|witcher|elden ring|battle\.net|ea app|origin|ubisoft connect|rockstar games launcher|gog galaxy|riot client|blender game|cities: skylines|hollow knight|celeste|factorio|satisfactory|no man'?s sky|the sims|assassin|far cry|forza|halo|age of empires|starcraft|hearthstone|warframe|path of exile|lost ark|destiny|rainbow six|pubg|vrchat|beat saber|lethal company|palworld|baldur|helldivers|team fortress|left 4 dead|portal|half-life|garry|valheim|raft|subnautica|ark:|7 days|project zomboid|cs2/i;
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

module.exports = { cleanName, pickExeName, classifyLink, dedupe, ALIAS };
