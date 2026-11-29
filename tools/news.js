#!/usr/bin/env node
'use strict';
/**
 * Neuigkeit für alle FreeStations veröffentlichen (erscheint als Benachrichtigung). Kostet den Server nichts: die Datei cdn/news.json kommt vom CDN.
 *   node tools/news.js "Titel EN" "Text EN" ["Titel DE" "Text DE"] [--url https://…]
 * Danach cdn/ committen und pushen (der Workflow leert den Cache). Es bleiben die 20 neuesten Einträge.
 */
const fs = require('fs'); const path = require('path');
const file = path.join(__dirname, '..', 'cdn', 'news.json');
const args = process.argv.slice(2); const ui = args.indexOf('--url'); const url = ui >= 0 ? args.splice(ui, 2)[1] : null;
if (args.length < 2) { console.error('Benutzung: node tools/news.js "Titel" "Text" ["Titel DE" "Text DE"] [--url …]'); process.exit(1); }
const list = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
const now = new Date();
list.unshift({ id: now.toISOString().slice(0, 16).replace(/[-:T]/g, ''), date: now.toISOString(), title: { en: args[0], de: args[2] || args[0] }, text: { en: args[1], de: args[3] || args[1] }, url: url || undefined });
fs.writeFileSync(file, JSON.stringify(list.slice(0, 20), null, 1) + '\n');
console.log('Neuigkeit gespeichert (' + list.length + ' insgesamt). Jetzt cdn/ committen und pushen.');
