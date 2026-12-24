const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), { spawnSync } = require('node:child_process');
const D = require('../src/drag.js'), M = require('../src/money.js');
const m = (id, settled, fraud, disputes) => ({ id, name: `M${id}`, settled, fraud, disputes, both: 0 });

test('above standard costs four dollars an event, only on merchants at half a percent or more', () => assert.deepEqual(M.fees([m(1, 200000, 800, 1200), m(2, 200000, 100, 200)]), { sum: 8000, merchants: 1, level: 'above' }));
test('excessive costs eight', () => assert.equal(M.fees([m(1, 200000, 800, 1200)]).sum, 16000));
test('a healthy portfolio still pays for a merchant over its own limit', () => assert.deepEqual(M.fees([m(1, 100000, 800, 900), m(2, 900000, 100, 100)]), { sum: 13600, merchants: 1, level: 'ok' }));
test('the room for a new merchant is exact', () => {
  const list = [m(1, 1000000, 1500, 2500)], r = M.room(list, 0.015); assert.equal(Math.round(r.sales), 100000);
  assert.equal(D.total(M.add(list, { sales: r.sales - 10, ratio: 0.015 })).level, 'ok'); assert.equal(D.total(M.add(list, { sales: r.sales + 10, ratio: 0.015 })).level, 'above');
});
test('a merchant under the limit always fits', () => assert.equal(M.room([m(1, 1000, 1, 1)], 0.004).sales, Infinity));
test('the command reports the plan and signals an overage', () => { const r = spawnSync(process.execPath, [path.join(__dirname, '../bin/dispute-drag.js'), path.join(__dirname, '../data/sample.csv')], { encoding: 'utf8' }); assert.equal(r.status, 1); assert.match(r.stdout, /0\.66%/); assert.match(r.stdout, /0\.498%, with fees of about \$0/); });
