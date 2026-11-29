const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{ for (const [s,ms] of [['ab',6600],['d',2800]]) {
  const b=await chromium.launch(); const c=await b.newContext({viewport:{width:1920,height:1080},recordVideo:{dir:'rec_'+s,size:{width:1920,height:1080}}});
  const p=await c.newPage(); await p.goto('file://'+process.cwd()+'/scene.html?s='+s); await p.waitForTimeout(ms); await c.close(); await b.close(); }})();
