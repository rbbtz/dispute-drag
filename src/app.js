{
  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const { RULES, events, ratio, total, drag, flagged, plan, parse } = Drag;
  const num = (n) => Math.round(n).toLocaleString('en-US');
  const pct = (x) => `${(x * 100).toFixed(2)}%`;
  const SETS = [
    ['refund', 'Refund early', 60, 0, 90, 'Share of disputes settled before they are filed. The dispute stops counting, but the fraud report behind it still counts.'],
    ['evidence', 'Show matching past orders', 25, 0, 60, 'Share of fraud disputes where past orders prove the buyer is real. Visa calls this Compelling Evidence 3.0. Both the report and the dispute stop counting.'],
    ['checks', 'Tighter checks at checkout', 40, 0, 80, 'Share of fraud stopped before the sale.'],
    ['lost', 'Good sales lost to tighter checks', 1, 0, 10, 'Real customers who get blocked. This lowers sales, which pushes the ratio back up.'],
  ];
  const DO = { refund: 'Refund disputes early', evidence: 'Show matching past orders', checks: 'Tighter checks at checkout' };
  let list = parse(SAMPLE), result, pick = null;
  const rate = Object.fromEntries(SETS.map(([k, , v]) => [k, v / 100]));

  function draw() {
    result = plan(list, rate);
    const now = total(list), then = total(result.after), n = result.steps.length, bad = list.filter(flagged).length;
    $('headline').textContent = now.level === 'ok' ? 'This portfolio is under Visa’s limit.'
      : `${bad ? `${bad} ${bad === 1 ? 'merchant breaks' : 'merchants break'} Visa’s merchant limit.` : 'No merchant breaks Visa’s limit. Together they do.'}${result.done ? ` Fix ${n} of ${list.length}.` : ''}`;
    const top = Math.max(0.01, now.ratio * 1.1), x = (r) => (r / top) * 100;
    const edge = (r) => Math.min(94, Math.max(6, x(r)));
    $('gauge').innerHTML = `<div class="track"><i class="a" style="flex:${RULES.above / top}"></i><i class="b" style="flex:${(RULES.excessive - RULES.above) / top}"></i><i class="c" style="flex:${(top - RULES.excessive) / top}"></i></div><b style="left:${edge(now.ratio)}%">${pct(now.ratio)} now</b>${n && Math.abs(x(now.ratio) - x(then.ratio)) > 24 ? `<b class="new" style="left:${edge(then.ratio)}%">${pct(then.ratio)} after</b>` : ''}<span style="left:${x(RULES.above)}%">0.5%<br>Above standard</span><span style="left:${x(RULES.excessive)}%">0.7%<br>Excessive</span>`;
    $('gauge').setAttribute('aria-label', `The portfolio is at ${pct(now.ratio)}. Visa's limits are 0.5 percent and 0.7 percent.${n ? ` After the plan it is at ${pct(then.ratio)}.` : ''}`);
    $('planhead').textContent = now.level === 'ok' ? 'Nothing to fix this month' : result.done ? `The shortest plan: ${n} ${n === 1 ? 'merchant' : 'merchants'}` : 'These actions are not enough';
    $('plantext').textContent = now.level === 'ok' ? 'The portfolio has room to spare at the current rates.'
      : `${result.done ? `This takes the portfolio from ${pct(now.ratio)} to ${(then.ratio * 100).toFixed(3)}%. No shorter list works at the rates set below.` : `Even with every action on every merchant that helps, the portfolio stays at ${pct(then.ratio)}. It needs higher rates or fewer risky merchants.`}`;
    $('plan').innerHTML = result.steps.map((s) => `<div class="step"><div><strong>${esc(s.m.name)}</strong><small>${pct(ratio(s.m))} on its own, ${flagged(s.m) ? 'over' : 'under'} the 1.5% merchant limit</small></div><ul>${Object.keys(DO).filter((k) => s.use[k]).map((k) => `<li>${DO[k]}</li>`).join('')}</ul><div class="gain">${num(s.gain)}<small>fewer excess events</small></div></div>`).join('');
    chart();
  }

  function chart() {
    const svg = $('chart'), w = svg.clientWidth, h = svg.clientHeight; if (!w) return;
    const bars = [...list].sort((a, b) => drag(b) - drag(a)), v = bars.map((m) => drag(m));
    const hi = Math.max(1, ...v), lo = Math.min(-1, ...v), y = (d) => 24 + ((hi - d) / (hi - lo)) * (h - 48), step = w / bars.length;
    const chosen = new Set(result.steps.map((s) => s.m.id));
    let out = '';
    bars.forEach((m, i) => { const d = v[i], y0 = y(Math.max(0, d)), y1 = y(Math.min(0, d)); out += `<rect data-i="${m.id}" x="${i * step + 1}" y="${y0}" width="${Math.max(1, step - 3)}" height="${Math.max(2, y1 - y0)}" fill="${chosen.has(m.id) ? '#6d0f2c' : d > 0 ? '#ff7f9b' : '#c79aa6'}"><title>${esc(m.name)}: ${num(d)}</title></rect>`; });
    out += `<line x1="0" x2="${w}" y1="${y(0)}" y2="${y(0)}" stroke="#2b0713" stroke-width="2"/><text x="${w}" y="${y(hi) + 14}" text-anchor="end">Dark bars are in the plan</text><text x="0" y="${h - 4}">Room to spare below the line</text>`;
    svg.innerHTML = out;
    svg.setAttribute('aria-label', `${v.filter((d) => d > 0).length} merchants push the portfolio up and ${v.filter((d) => d <= 0).length} hold it down.`);
    show(pick === null ? bars[0].id : pick);
  }
  function show(id) {
    const m = list.find((x) => x.id === id); if (!m) return;
    const d = drag(m);
    $('picked').textContent = `${m.name}: ${num(m.settled)} sales, ${num(m.fraud)} fraud reports and ${num(m.disputes)} disputes. That is ${pct(ratio(m))}. It ${d > 0 ? `adds ${num(d)} more events than its sales allow` : `leaves room for ${num(-d)} more events`}. Choose any bar to see that merchant.`;
  }
  $('chart').onclick = (e) => { if (e.target.dataset.i) { pick = +e.target.dataset.i; show(pick); } };
  $('sets').innerHTML = SETS.map(([k, t, v, lo, hi, why]) => `<div><label for="s-${k}">${t}<span id="v-${k}">${v}%</span></label><input type="range" id="s-${k}" data-k="${k}" min="${lo}" max="${hi}" value="${v}"><p>${why}</p></div>`).join('');
  $('sets').oninput = (e) => { const k = e.target.dataset.k; rate[k] = e.target.value / 100; $(`v-${k}`).textContent = `${e.target.value}%`; draw(); };
  $('file').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { const next = parse(await f.text()); if (!next.length) throw new Error('It has no merchants.'); list = next; pick = null; draw(); $('said').textContent = `Showing ${list.length} merchants from ${f.name}.`; scrollTo(0, 0); }
    catch (err) { $('said').textContent = `That file did not work. ${err.message}`; }
  };
  draw();
  const ro = new ResizeObserver(chart); ro.observe($('chart'));
}
