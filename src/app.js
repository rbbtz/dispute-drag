{
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const { RULES, KINDS, ratio, total, drag, flagged, apply, plan, parse } = Drag;
  const num = (n) => Math.round(n).toLocaleString('en-US');
  const pct = (x) => `${(x * 100).toFixed(2)}%`;
  const SETS = [
    ['refund', 'Refund early', 60, 0, 90, 'Share of disputes settled before they are filed. The dispute stops counting, but the fraud report behind it still counts.'],
    ['evidence', 'Show matching past orders', 25, 0, 60, 'Share of fraud disputes where past orders prove the buyer is real. Visa calls this Compelling Evidence 3.0. Both the report and the dispute stop counting.'],
    ['checks', 'Tighter checks at checkout', 40, 0, 80, 'Share of fraud stopped before the sale.'],
    ['lost', 'Good sales lost to tighter checks', 1, 0, 10, 'Real customers who get blocked. This lowers sales, which pushes the ratio back up.'],
  ];
  const DO = { refund: 'Refund disputes early', evidence: 'Show matching past orders', checks: 'Tighter checks at checkout' };
  const { fees, room, add } = Money;
  const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
  let list = parse(SAMPLE), result, pick = null;
  const trial = { sales: 0, ratio: 0.009 }; // a merchant being considered
  const fleet = () => (trial.sales ? add(list, trial) : list);
  const fixed = new Set();
  const rate = Object.fromEntries(SETS.map(([k, , v]) => [k, v / 100]));

  // The set of actions that takes the most off one merchant. The plan may need fewer, so it wins where it applies.
  function bestUse(m) {
    const step = result.steps.find((x) => x.m.id === m.id); if (step) return step.use;
    let best = null;
    for (let bits = 1; bits < 8; bits++) {
      const use = Object.fromEntries(KINDS.map((k, i) => [k, !!(bits & (1 << i))])), left = drag(apply(m, use, rate));
      if (!best || left < best.left - 1e-9) best = { use, left };
    }
    return best.use;
  }
  const after = (m) => (fixed.has(m.id) ? apply(m, bestUse(m), rate) : m);
  const does = (m) => KINDS.filter((k) => bestUse(m)[k]).map((k) => DO[k]);
  const SAY = { ok: 'Under the limit', above: 'Above standard', excessive: 'Excessive' };

  function draw() {
    result = plan(list, rate);
    const now = total(list), then = total(result.after), n = result.steps.length, bad = list.filter(flagged).length;
    const live = total(fleet().map(after)), bill = fees(fleet().map(after)).sum;
    $('headline').textContent = now.level === 'ok' ? 'This portfolio is under Visa’s limit.'
      : `${bad ? `${bad} ${bad === 1 ? 'merchant breaks' : 'merchants break'} Visa’s merchant limit.` : 'No merchant breaks Visa’s limit. Together they do.'}${result.done ? ` Fix ${n} of ${list.length}.` : ''}`;
    $('read').className = `read ${live.level}`;
    $('read').innerHTML = `<b>${live.ratio >= 0.00495 && live.ratio < 0.00505 ? `${(live.ratio * 100).toFixed(3)}%` : pct(live.ratio)}</b><span>${SAY[live.level]}</span><small>${fixed.size ? `${fixed.size} ${fixed.size === 1 ? 'merchant' : 'merchants'} fixed` : 'Fraud reports and disputes, as a share of sales'}</small><em>${bill ? `About ${usd(bill)} in Visa fees this month` : 'No Visa fees this month'}</em>`;
    const planned = n && result.steps.every((x) => fixed.has(x.m.id));
    $('all').hidden = !n || planned; $('all').textContent = n === 1 ? 'Fix the one that matters' : `Fix the ${n} that matter`;
    $('none').hidden = !fixed.size;
    $('planhead').textContent = now.level === 'ok' ? 'Nothing to fix this month' : result.done ? `The shortest plan is ${n} ${n === 1 ? 'merchant' : 'merchants'}` : 'These actions are not enough';
    $('plantext').textContent = now.level === 'ok' ? 'The portfolio has room to spare at the current rates.'
      : `${result.done ? `This takes the portfolio from ${pct(now.ratio)} to ${(then.ratio * 100).toFixed(3)}%. No shorter list works at the rates set below. Visa fees go from about ${usd(fees(list).sum)} to ${fees(result.after).sum ? usd(fees(result.after).sum) : 'nothing'}.` : `Even with every action on every merchant that helps, the portfolio stays at ${pct(then.ratio)}. It needs higher rates or fewer risky merchants.`}`;
    $('plan').innerHTML = result.steps.map((s) => `<div class="step"><div><strong>${esc(s.m.name)}</strong><small>${pct(ratio(s.m))} on its own, ${flagged(s.m) ? 'over' : 'under'} the 1.5% merchant limit</small></div><p>${KINDS.filter((k) => s.use[k]).map((k) => DO[k]).join('. ')}.</p><div class="gain">${num(s.gain)}<small>excess events gone</small></div></div>`).join('');
    ship(live); show(); fit(); $('saveplan').hidden = !n;
  }

  function ship(live) {
    const svg = $('ship'), w = svg.clientWidth, h = svg.clientHeight; if (!w) return;
    const phone = w < 640, sea = h * (phone ? 0.62 : 0.65), k = h * 0.052;           // k: hull height for each 0.1 percent
    const hullH = k * 10, deckL = phone ? 10 : Math.max(20, w * 0.05), deckR = w - (phone ? 10 : Math.max(20, w * 0.05)), long = deckR - deckL;
    const house = phone ? 34 : 104, bow = phone ? 34 : 110, from = deckL + house + (phone ? 6 : 16), room = deckR - bow * 0.35 - from;
    const rate100 = Math.min(0.97, live.ratio * 100);
    const mark = (p) => hullH - p * 10 * k;                        // distance below the deck of a painted mark
    const loads = fleet().map((m) => ({ m, d: drag(m), left: drag(after(m)) }));
    const up = loads.filter((x) => x.d > 0).sort((a, b) => b.d - a.d), down = loads.filter((x) => x.d <= 0).sort((a, b) => a.d - b.d);
    const sum = up.reduce((t, x) => t + x.d, 0) || 1, box = phone ? 27 : Math.round(h * 0.064), rows = phone ? 5 : 4;
    const scale = Math.min((room * rows * 0.9) / sum, (room * 0.98) / Math.max(1, ...up.map((x) => x.d)));
    const chosen = new Set(result.steps.map((x) => x.m.id));
    // Fill rows from the deck up, largest first, wherever each box still fits.
    const pack = (items, width, size) => { const used = []; return items.map((x) => { const s = Math.max(3, size(x) * scale); let r = used.findIndex((u) => u + s <= width); if (r < 0) { r = used.length; used.push(0); } const at = used[r]; used[r] += s; return { x, s, r, at }; }); };
    const word = (name, s) => (s > name.length * (phone ? 6.1 : 7.4) + 12 ? name : '');
    const cargo = pack(up, room, (x) => x.d).map(({ x, s, r, at }) => {
      const left = Math.max(0, Math.min(s, x.left * scale)), y = -(r + 1) * box, on = fixed.has(x.m.id), px = from + at;
      const cls = `${x.m.id === 'new' ? 'new' : chosen.has(x.m.id) ? 'plan' : ''}${pick === x.m.id ? ' pick' : ''}`;
      return `<g class="load ${cls}" data-i="${x.m.id}"><title>${esc(x.m.name)}: ${num(on ? Math.max(0, x.left) : x.d)} events too many</title>${on ? `<rect class="gone" x="${px + 1.5}" y="${y + 1.5}" width="${Math.max(1, s - 3)}" height="${box - 3}"/>` : ''}${on && left < 3 ? '' : `<rect class="box" x="${px + 1}" y="${y + 1}" width="${Math.max(1, (on ? left : s) - 2)}" height="${box - 2}"/>`}${word(x.m.name, on ? left : s) ? `<text x="${px + 9}" y="${y + box / 2 + 5}">${esc(x.m.name)}</text>` : ''}</g>`;
    }).join('');
    const inL = deckL + (phone ? 14 : 40), inW = long - bow - (phone ? 22 : 80) - (phone ? 46 : 96), tank = phone ? 20 : 26;
    const tanks = pack(down, inW, (x) => -x.d).map(({ x, s, r, at }) => { const y = (phone ? 14 : 18) + r * (tank + 3); return y + tank < hullH - 8 ? `<g class="load" data-i="${x.m.id}"><title>${esc(x.m.name)}: room for ${num(-x.d)} more events</title><rect class="tank${pick === x.m.id ? ' pick' : ''}" x="${inL + at + 1}" y="${y}" width="${Math.max(2, s - 3)}" height="${tank}"/></g>` : ''; }).join('');
    const mx = deckR - bow - (phone ? 6 : 30);
    const marks = [3, 4, 5, 6, 7, 8].map((p) => `${p === 5 ? '' : `<text class="draft" x="${mx - 34}" y="${mark(p / 10) + 5}" text-anchor="end">0.${p}</text>`}<path d="M${mx - 28} ${mark(p / 10)}h${p === 5 || p === 7 ? 28 : 12}" stroke="#fff" stroke-width="${p === 5 ? 5 : 2.5}"/>`).join('');
    const hull = `M${deckL} 0H${deckR}C${deckR - bow * 0.35} ${hullH * 0.3} ${deckR - bow * 0.8} ${hullH * 0.7} ${deckR - bow} ${hullH}H${deckL + (phone ? 16 : 46)}Q${deckL + 4} ${hullH * 0.75} ${deckL} 0Z`;
    const bridge = `<path class="bridge" d="M${deckL + 6} 0V${-box * 3.6}h${house * 0.62}v${box * 1.1}h${house * 0.24}V0Z"/><path class="glass" d="M${deckL + 6 + house * 0.1} ${-box * 3.15}h${house * 0.42}v${box * 0.42}h${-house * 0.42}z"/>`;
    const inner = `<defs><clipPath id="hullclip"><path d="${hull}"/></clipPath></defs>${bridge}<path class="hull" d="${hull}"/><g clip-path="url(#hullclip)"><rect class="keel" x="0" y="${mark(0.5)}" width="${w}" height="${hullH}"/>${tanks}</g>${cargo}`;
    const shift = sea - mark(rate100);
    if (!svg.querySelector('#hullg')) svg.innerHTML = '<g id="deep"></g><g id="hullg" class="float"></g><g id="water"></g><g id="marks" class="float"></g>';
    $('hullg').innerHTML = inner;
    // Painted marks sit above the water in the drawing so the load line can be read even when it is under.
    $('marks').innerHTML = `<path d="M0 ${mark(0.5)}H${w}" clip-path="url(#hullclip)" stroke="#fff" stroke-width="4"/><text class="draft" x="${inL}" y="${mark(0.5) - 9}">Load line, 0.5%</text>${marks}`;
    for (const id of ['hullg', 'marks']) $(id).style.transform = `translateY(${shift}px)`;
    $('deep').innerHTML = `<rect x="-10" y="${sea}" width="${w + 20}" height="${h}" fill="#437742"/>`;
    svg.querySelector('#water').innerHTML = `<rect class="sea" x="-10" y="${sea}" width="${w + 20}" height="${h}"/><path class="top" d="M-10 ${sea}H${w + 20}"/>`;
    svg.setAttribute('aria-label', `The ship sits at ${pct(live.ratio)}. ${live.ratio >= RULES.above ? 'Its 0.5 percent load line is under water.' : 'Its 0.5 percent load line is above the water.'} ${up.length} merchants are cargo and ${down.length} have room to spare.`);
  }

  // Sales move on a curved scale, so small and very large merchants are both easy to set.
  const salesAt = (v) => (v ? Math.round((1000 * 10 ** (v / 30)) / 500) * 500 : 0);
  function fit() {
    const base = list.map(after), r = room(base, trial.ratio), t = total([...base, ...(trial.sales ? [add([], trial)[0]] : [])]), over = total(base).level !== 'ok';
    $('v-nsales').textContent = num(trial.sales); $('v-nratio').textContent = pct(trial.ratio);
    $('fit').textContent = trial.ratio <= RULES.above ? `At ${pct(trial.ratio)} this merchant never pushes you over. It gives you more room.${trial.sales ? ` You would be at ${(t.ratio * 100).toFixed(3)}%.` : ''}`
      : over ? `You are already over the limit, so any merchant above 0.50% makes it worse.${result.done ? ' Fix the ones that matter first and look again.' : ''}`
        : `At ${pct(trial.ratio)} you have room for ${num(Math.floor(r.sales))} sales a month.${trial.sales ? ` With ${num(trial.sales)} you would be at ${(t.ratio * 100).toFixed(3)}%${t.level === 'ok' ? '.' : ', which is over.'}` : ''}`;
  }

  function show() {
    if (pick === null) pick = (result.steps[0] || { m: [...list].sort((a, b) => drag(b) - drag(a))[0] }).m.id;
    const m = list.find((x) => x.id === pick); if (!m) return;
    const d = drag(m), on = fixed.has(m.id), left = drag(after(m));
    $('picked').innerHTML = `<h2>${esc(m.name)}</h2><p>${num(m.settled)} sales, ${num(m.fraud)} fraud reports and ${num(m.disputes)} disputes. That is ${pct(ratio(m))} on its own. ${d > 0 ? `It has ${num(d)} more events than its sales allow.` : `It has room for ${num(-d)} more events.`}${on ? ` Fixed, it has ${left > 0 ? `${num(left)} too many` : `room for ${num(-left)}`}.` : ''}</p>${d > 0 ? `<p>${does(m).join('. ')}.</p><button type="button" data-fix="${m.id}">${on ? 'Put it back' : 'Fix this merchant'}</button>` : ''}`;
  }
  $('ship').onclick = (e) => { const g = e.target.closest('[data-i]'); if (!g || g.dataset.i === 'new') return; pick = +g.dataset.i; draw(); };
  $('picked').onclick = (e) => { const id = e.target.dataset.fix; if (id === undefined) return; fixed.has(+id) ? fixed.delete(+id) : fixed.add(+id); draw(); $('picked').querySelector('button')?.focus({ preventScroll: true }); };
  $('all').onclick = () => { fixed.clear(); result.steps.forEach((x) => fixed.add(x.m.id)); draw(); $('none').focus({ preventScroll: true }); };
  $('none').onclick = () => { fixed.clear(); draw(); $('all').focus({ preventScroll: true }); };
  $('nsales').oninput = (e) => { trial.sales = salesAt(+e.target.value); draw(); };
  $('nratio').oninput = (e) => { trial.ratio = e.target.value / 10000; draw(); };
  $('saveplan').onclick = () => {
    const q = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v), safe = (v) => (/^[=+@-]/.test(v) ? `'${v}` : v);
    const lines = [['Merchant', 'Ratio now', 'Do', 'Excess events removed', 'Ratio after'], ...result.steps.map((s) => [safe(s.m.name), pct(ratio(s.m)), KINDS.filter((k) => s.use[k]).map((k) => DO[k]).join('; '), Math.round(s.gain), pct(ratio(apply(s.m, s.use, rate)))])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.map((l) => l.map(q).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'dispute-plan.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('sets').innerHTML = SETS.map(([k, t, v, lo, hi, why]) => `<div><label for="s-${k}">${t}<span id="v-${k}">${v}%</span></label><input type="range" id="s-${k}" data-k="${k}" min="${lo}" max="${hi}" value="${v}"><p>${why}</p></div>`).join('');
  $('sets').oninput = (e) => { const k = e.target.dataset.k; rate[k] = e.target.value / 100; $(`v-${k}`).textContent = `${e.target.value}%`; draw(); };
  $('file').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { const next = parse(await f.text()); if (!next.length) throw new Error('It has no merchants.'); list = next; pick = null; fixed.clear(); draw(); $('said').textContent = `Showing ${list.length} merchants from ${f.name}.`; scrollTo(0, 0); }
    catch (err) { $('said').textContent = `That file did not work. ${err.message}`; }
  };
  draw();
  let width = 0;
  new ResizeObserver(() => { const w = $('ship').clientWidth; if (w !== width) { width = w; ship(total(fleet().map(after))); } }).observe($('ship'));
}
