#!/usr/bin/env node
'use strict';
/**
 * Weckt das pausierte Supabase-Projekt des FreeStation-Stores auf (Management-API).
 *   SUPABASE_ACCESS_TOKEN=<dein Token> node tools/wake-store.js
 * Token erstellen: Supabase Dashboard → Account → Access Tokens. Alternativ im Dashboard auf "Restore project" klicken.
 * Nach dem Aufwecken dauert es 1 bis 3 Minuten; FreeStation versucht es alle 30 Sekunden selbst erneut (nichts geht verloren).
 */
const cfg = require('../src/shared/store-config');
const ref = new URL(cfg.url).hostname.split('.')[0];
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) { console.error('SUPABASE_ACCESS_TOKEN fehlt (Dashboard → Account → Access Tokens).'); process.exit(1); }
const api = (m, p) => fetch('https://api.supabase.com/v1/projects/' + ref + p, { method: m, headers: { Authorization: 'Bearer ' + token } });
(async () => {
  let r = await api('GET', ''); const j = await r.json(); console.log('Status:', j.status || r.status);
  if (j.status === 'ACTIVE_HEALTHY') return console.log('Der Store läuft schon.');
  r = await api('POST', '/restore'); console.log('Aufwecken gestartet:', r.status);
  for (let i = 0; i < 40; i++) { await new Promise((x) => setTimeout(x, 15000)); const s = await (await api('GET', '')).json(); console.log(' …', s.status); if (s.status === 'ACTIVE_HEALTHY') return console.log('Fertig, der Store ist wieder online.'); }
  console.log('Dauert länger als erwartet, bitte im Dashboard nachsehen.');
})().catch((e) => { console.error(e.message); process.exit(1); });
