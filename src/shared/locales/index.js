'use strict';
/**
 * Alle Übersetzungen der Oberfläche.
 * Neue Sprache hinzufügen: in part1.js oder part2.js einen Block mit allen Schlüsseln aus "en" ergänzen.
 * Fehlt ein Schlüssel, nutzt FreeStation automatisch Englisch (siehe t()).
 */
const locales = Object.assign({}, require('./part1'), require('./part2'));
const v2 = require('./part3');
const v3 = require('./part4');
const v4 = require('./part5');
const v5 = require('./part6');
const v6 = require('./part7');
const v7 = require('./part8');
for (const code of Object.keys(locales)) Object.assign(locales[code], v2[code] || {}, v3[code] || {}, v4[code] || {}, v5[code] || {}, v6[code] || {}, v7[code] || {});
const RTL = new Set(['ar', 'he', 'fa', 'ur']);

/** Wählt die beste passende Sprache für einen Code wie "de-AT" oder "zh-Hant-TW". */
function resolveLang(code) {
  if (!code) return 'en';
  if (locales[code]) return code;
  const lower = String(code).toLowerCase();
  if (lower.startsWith('zh')) return /tw|hk|mo|hant/.test(lower) ? 'zh-TW' : 'zh-CN';
  const base = lower.split(/[-_]/)[0];
  if (base === 'no' || base === 'nn') return 'nb';
  if (base === 'tl') return 'fil';
  return locales[base] ? base : 'en';
}

function t(lang, key) {
  const l = locales[resolveLang(lang)];
  return (l && l[key]) || locales.en[key] || key;
}

function isRtl(lang) { return RTL.has(resolveLang(lang).split('-')[0]); }

// Texte, die FreeStation jedem Spiel mitgibt, damit Spiele nichts selbst übersetzen müssen.
const GAME_KEYS = ['score', 'best', 'start', 'gameOver', 'win', 'level', 'lives', 'moves', 'paused'];

module.exports = { locales, resolveLang, t, isRtl, RTL, GAME_KEYS };
