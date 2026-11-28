'use strict';
/** Vergleicht Versionen wie "1.2.10" und "1.10.0". Ergebnis: -1, 0 oder 1. */
function cmp(a, b) {
  const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0), pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) { if ((pa[i] || 0) > (pb[i] || 0)) return 1; if ((pa[i] || 0) < (pb[i] || 0)) return -1; }
  return 0;
}
module.exports = { cmp, gt: (a, b) => cmp(a, b) > 0 };
