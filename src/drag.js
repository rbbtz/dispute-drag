// Works out which merchants push a payment company over Visa's limit, and the shortest list to fix.
// No page or network code.
(function (root) {
  // Visa's published limits. The ratio counts events, not dollars.
  const RULES = { above: 0.005, excessive: 0.007, floor: 1500, merchant: 0.015, merchantFloor: 1500 };

  const events = (m) => m.fraud + m.disputes;
  const ratio = (m) => (m.settled ? events(m) / m.settled : 0);
  const sum = (list, f) => list.reduce((t, m) => t + f(m), 0);

  function total(list) {
    const t = { settled: sum(list, (m) => m.settled), fraud: sum(list, (m) => m.fraud), disputes: sum(list, (m) => m.disputes) };
    t.events = t.fraud + t.disputes; t.ratio = t.settled ? t.events / t.settled : 0;
    t.level = t.events < RULES.floor || t.ratio < RULES.above ? 'ok' : t.ratio < RULES.excessive ? 'above' : 'excessive';
    return t;
  }

  // Events beyond what a merchant's own sales allow at the target ratio.
  // These add up: the portfolio is over the target only when the sum is above zero.
  const drag = (m, target = RULES.above) => events(m) - target * m.settled;
  const flagged = (m) => ratio(m) >= RULES.merchant && events(m) >= RULES.merchantFloor;

  // One case of fraud often counts twice: once as a fraud report and once as a dispute.
  // Refunding early removes the dispute but leaves the fraud report. Qualifying evidence removes both.
  function apply(m, use, rate) {
    let { settled, fraud, disputes, both } = m;
    if (use.checks) {
      const stop = both * rate.checks;
      fraud -= m.fraud * rate.checks; disputes -= stop; both -= stop;
      settled *= 1 - rate.lost;
    }
    if (use.evidence) { const won = both * rate.evidence; fraud -= won; disputes -= won; both -= won; }
    if (use.refund) { const gone = disputes * rate.refund; disputes -= gone; both -= both * rate.refund; }
    return { ...m, settled, fraud, disputes, both };
  }

  const KINDS = ['refund', 'evidence', 'checks'];
  const combos = [1, 2, 4, 3, 5, 6, 7].map((bits) => Object.fromEntries(KINDS.map((k, i) => [k, !!(bits & (1 << i))])));

  // Smallest number of merchants to work with. Each merchant's gain is independent, so taking the
  // largest gains first gives the fewest merchants. Then each one drops any action it does not need.
  function plan(list, rate, target = RULES.above) {
    const start = total(list);
    if (start.events < RULES.floor || start.ratio < target) return { steps: [], after: list, done: true };
    let over = sum(list, (m) => drag(m, target));
    const all = { refund: true, evidence: true, checks: true };
    const gains = list.map((m) => {
      let best = null;
      for (const use of combos) { const g = drag(m, target) - drag(apply(m, use, rate), target); if (!best || g > best.gain + 1e-9) best = { m, use, gain: g }; }
      return best;
    }).sort((a, b) => b.gain - a.gain);
    const picked = [];
    for (const g of gains) { if (over < 0 || g.gain <= 0) break; picked.push(g); over -= g.gain; }
    const done = over < 0;
    if (done) {
      let spare = -over;
      for (const p of [...picked].reverse()) {
        for (const use of combos) {
          const g = drag(p.m, target) - drag(apply(p.m, use, rate), target);
          const fewer = KINDS.filter((k) => use[k]).length < KINDS.filter((k) => p.use[k]).length;
          if (fewer && p.gain - g < spare) { spare -= p.gain - g; p.use = use; p.gain = g; break; }
        }
      }
    }
    const uses = new Map(picked.map((p) => [p.m.id, p.use]));
    return { steps: picked, done, after: list.map((m) => (uses.has(m.id) ? apply(m, uses.get(m.id), rate) : m)) };
  }

  function parse(text) {
    const [head, ...rows] = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/).map((l) => l.split(',').map((c) => c.trim().replace(/^"|"$/g, '')));
    const want = { name: /merchant|name/i, settled: /settled|transactions|sales/i, fraud: /fraud(?!.*disput)|tc40/i, disputes: /^(?!.*fraud).*disput|tc15|chargeback/i, both: /both|fraud.*disput/i };
    const at = Object.fromEntries(Object.entries(want).map(([k, re]) => [k, head.findIndex((h) => re.test(h))]));
    for (const k of ['name', 'settled', 'fraud', 'disputes']) if (at[k] < 0) throw new Error(`The file needs a column for ${k === 'both' ? 'fraud disputes' : k}.`);
    return rows.map((r, i) => {
      const n = (k) => Number((r[at[k]] || '0').replace(/[^\d.-]/g, ''));
      const m = { id: i, name: r[at.name], settled: n('settled'), fraud: n('fraud'), disputes: n('disputes') };
      if (![m.settled, m.fraud, m.disputes].every((x) => x >= 0)) throw new Error(`Row ${i + 2} has a number that cannot be read.`);
      m.both = at.both < 0 ? Math.min(m.fraud, m.disputes) * 0.7 : Math.min(n('both'), m.fraud, m.disputes);
      return m;
    });
  }

  root.Drag = { RULES, KINDS, events, ratio, total, drag, flagged, apply, plan, parse };
  if (typeof module !== 'undefined') module.exports = root.Drag;
})(typeof window !== 'undefined' ? window : globalThis);
