#!/usr/bin/env node
// Usage: node bin/dispute-drag.js portfolio.csv    Prints the ratio, the fees and the shortest plan. Exits with 1 when over the limit.
const fs = require('node:fs'), D = require('../src/drag.js'), M = require('../src/money.js');
const file = process.argv[2]; if (!file) { console.error('Usage: dispute-drag portfolio.csv'); process.exit(2); }
const list = D.parse(fs.readFileSync(file, 'utf8')), t = D.total(list), p = D.plan(list, { refund: 0.6, evidence: 0.25, checks: 0.4, lost: 0.01 }), usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
console.log(`${(t.ratio * 100).toFixed(2)}% against a limit of 0.50%. Fees this month: about ${usd(M.fees(list).sum)}.`);
for (const s of p.steps) console.log(`Fix ${s.m.name}: ${D.KINDS.filter((k) => s.use[k]).join(', ')}`);
if (p.steps.length) console.log(p.done ? `That brings it to ${(D.total(p.after).ratio * 100).toFixed(3)}%, with fees of about ${usd(M.fees(p.after).sum)}.` : 'That is not enough on its own.');
process.exit(t.level === 'ok' ? 0 : 1);
