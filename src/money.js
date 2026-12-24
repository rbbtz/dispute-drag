// What the month costs in Visa fees, and whether a new merchant fits. No page code.
(function (root) {
  const Drag = root.Drag || require('./drag.js');
  // Published by processors for 2026: $4 for each counted event when the portfolio is Above Standard, $8 when it is Excessive.
  // They fall on merchants whose own ratio is at least 0.5 percent. A merchant over its own limit pays $8 even in a healthy portfolio.
  const FEE = { above: 4, excessive: 8, merchant: 8 };

  function fees(list) {
    const level = Drag.total(list).level; let sum = 0, merchants = 0;
    for (const m of list) {
      const rate = level === 'ok' ? (Drag.flagged(m) ? FEE.merchant : 0) : Drag.ratio(m) >= Drag.RULES.above ? FEE[level] : 0;
      if (rate) { sum += rate * Drag.events(m); merchants++; }
    }
    return { sum, merchants, level };
  }

  // How much a merchant at this ratio can sell before the portfolio reaches the limit.
  function room(list, ratio, target = Drag.RULES.above) {
    const spare = -list.reduce((t, m) => t + Drag.drag(m, target), 0);
    if (ratio <= target) return { sales: Infinity, spare };
    return { sales: Math.max(0, spare / (ratio - target)), spare };
  }
  function add(list, { sales, ratio, name = 'New merchant' }) {
    const events = sales * ratio, m = { id: 'new', name, settled: sales, fraud: events * 0.4, disputes: events * 0.6, both: events * 0.28 };
    return [...list, m];
  }
  root.Money = { FEE, fees, room, add };
  if (typeof module !== 'undefined') module.exports = root.Money;
})(typeof window !== 'undefined' ? window : globalThis);
