const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const D = require('../src/drag.js');
const M = (id, settled, fraud, disputes, both = 0) => ({ id, name: `m${id}`, settled, fraud, disputes, both });
const rate = { refund: 0.6, evidence: 0.25, checks: 0.4, lost: 0.01 };
const sample = D.parse(fs.readFileSync(require('node:path').join(__dirname, '../data/sample.csv'), 'utf8'));

test('the ratio counts fraud reports and disputes', () => assert.equal(D.ratio(M(1, 100000, 300, 400)), 0.007));
test("uses Visa's levels", () => {
  assert.equal(D.total([M(1, 400000, 1000, 999)]).level, 'ok');
  assert.equal(D.total([M(1, 400000, 1000, 1000)]).level, 'above');
  assert.equal(D.total([M(1, 400000, 1400, 1400)]).level, 'excessive');
});
test('a small portfolio is not in the program, whatever its ratio', () => assert.equal(D.total([M(1, 10000, 700, 799)]).level, 'ok'));
test('drag adds up to the portfolio result', () => {
  const sum = sample.reduce((t, m) => t + D.drag(m), 0), all = D.total(sample);
  assert.ok(Math.abs(sum - (all.events - 0.005 * all.settled)) < 1e-6);
});
test('refunding early removes disputes and leaves fraud reports', () => {
  const m = D.apply(M(1, 1000, 100, 100, 100), { refund: true }, rate);
  assert.equal(m.fraud, 100); assert.equal(m.disputes, 40);
});
test('matching past orders removes both', () => {
  const m = D.apply(M(1, 1000, 100, 100, 80), { evidence: true }, rate);
  assert.equal(m.fraud, 80); assert.equal(m.disputes, 80);
});
test('the sample has no merchant over the limit but is over as a whole', () => {
  assert.equal(sample.filter(D.flagged).length, 0); assert.equal(D.total(sample).level, 'above');
});
test('the plan gets under the limit', () => {
  const p = D.plan(sample, rate);
  assert.ok(p.done); assert.ok(D.total(p.after).ratio < 0.005); assert.equal(p.steps.length, 4);
});
test('no shorter list works (checked by trying them all on small portfolios)', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const all = { refund: true, evidence: true, checks: true };
  const combos = Array.from({ length: 8 }, (_, b) => ({ refund: !!(b & 1), evidence: !!(b & 2), checks: !!(b & 4) }));
  for (let round = 0; round < 60; round++) {
    const list = Array.from({ length: 8 }, (_, i) => { const f = Math.round(rnd() * 500), d = Math.round(rnd() * 700); return M(i, 20000 + rnd() * 150000, f, d, Math.min(f, d) * rnd()); });
    const p = D.plan(list, rate); if (!p.steps.length || !p.done) continue;
    const best = list.map((m) => combos.map((c) => D.apply(m, c, rate)).sort((a, b) => D.drag(a) - D.drag(b))[0]);
    let least = 99;
    for (let bits = 0; bits < 256; bits++) {
      const tried = list.map((m, i) => (bits & (1 << i) ? best[i] : m));
      if (tried.reduce((t, m) => t + D.drag(m), 0) < 0) least = Math.min(least, bits.toString(2).replace(/0/g, '').length);
    }
    assert.equal(p.steps.length, least);
  }
});
test('says so when nothing is enough', () => assert.equal(D.plan([M(1, 100000, 2000, 100, 50)], rate).done, false));
test('explains a file it cannot use', () => assert.throws(() => D.parse('a,b\n1,2'), /needs a column/));
