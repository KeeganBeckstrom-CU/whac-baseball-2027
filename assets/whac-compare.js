/* WHAC home: compare every team on any stat, and choose which teams to look at
   (e.g. only the WHAC Tournament teams). Replaces the old one-big-grid "Team stats" card;
   the full grid is still there under "Every stat as one table". Shares the page script's scope. */
(function () {
  if (typeof draw !== 'function' || typeof rowsOf !== 'function') return;
  const el = (t, a = {}, ...kids) => {
    const e = document.createElement(t);
    for (const [k, v] of Object.entries(a)) {
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v != null && v !== false) e.setAttribute(k, v);
    }
    kids.flat().forEach((k) => { if (k != null && k !== false) e.append(k); });
    return e;
  };
  document.head.appendChild(el('style', { text: `
.cx-ctl{display:grid;grid-template-columns:minmax(14rem,22rem) 1fr;gap:10px 18px;align-items:start;margin:0 0 12px}
.cx-ctl label{display:block;font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#AEB9D3;margin:0 0 4px}
.cx-ctl select{width:100%;font:inherit;font-size:14px;font-weight:700;color:#EEF2FA;background:#0B1430;border:1px solid rgba(255,255,255,.25);border-radius:6px;padding:7px 9px}
.cx-sets{display:flex;flex-wrap:wrap;gap:5px}
.cx-sets button,.cx-team{appearance:none;cursor:pointer;font:inherit;font-size:12.5px;font-weight:700;padding:5px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:transparent;color:#C9D4EE}
.cx-sets button.on{background:#E7131A;border-color:#E7131A;color:#fff}
.cx-teams{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:5px}
.cx-team{display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 6px;opacity:.45}
.cx-team.on{opacity:1;border-color:var(--tc);background:color-mix(in srgb,var(--tc) 30%,transparent);color:#fff}
.cx-team img{width:20px;height:16px;object-fit:contain}
.cx-chart{display:flex;flex-direction:column;gap:5px}
.cx-row{display:grid;grid-template-columns:2rem minmax(9rem,13rem) 1fr 4.5rem;gap:8px;align-items:center;font-size:14px}
.cx-row .rk{font-family:var(--serif);font-weight:700;color:#AEB9D3;text-align:right}
.cx-row .nm{display:flex;align-items:center;gap:8px;min-width:0;appearance:none;background:none;border:0;padding:0;font:inherit;color:#EEF2FA;cursor:pointer;text-align:left}
.cx-row .nm span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cx-row .nm:hover span{text-decoration:underline}
.cx-row .nm img{width:26px;height:22px;object-fit:contain;flex:0 0 26px;filter:drop-shadow(0 0 1px rgba(255,255,255,.85))}
.cx-row .track{position:relative;height:22px;background:rgba(255,255,255,.06);border-radius:4px}
.cx-row .fill{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:linear-gradient(90deg,color-mix(in srgb,var(--tc) 70%,#fff 0%),var(--tc));box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}
.cx-row .avg{position:absolute;top:-3px;bottom:-3px;width:0;border-left:2px dashed #FFD54A}
.cx-row .v{font-weight:700;color:#fff;font-variant-numeric:tabular-nums;text-align:right}
.cx-row.out{opacity:.35}
.cx-row .wr{font-size:11px;color:#AEB9D3;font-weight:400;margin-left:4px}
.cx-foot{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:10px;font-size:12.5px;color:#C9D4EE}
.cx-foot b{color:#fff}
.cx-foot .k::before{content:'';display:inline-block;width:14px;height:0;border-top:2px dashed #FFD54A;margin-right:6px;vertical-align:3px}
.cx-note{font-size:12px;color:#AEB9D3;margin-top:6px}
.cx-all{margin-top:14px}
.cx-all summary{cursor:pointer;font-weight:700;font-size:13px;color:#C9D4EE}
html.phone .cx-ctl{grid-template-columns:1fr}
html.phone .cx-row{grid-template-columns:1.4rem minmax(6.5rem,8.5rem) 1fr 3.6rem;font-size:13px;gap:6px}
`}));

  // ---- the stat list: team stats, advanced numbers, records and close games ----
  const LEAGUE_COL = { 'Madonna': 'madonna', 'Cleary': 'cleary', 'Aquinas': 'aquinas', 'Cornerstone': 'cornerstone', 'Indiana Tech': 'indiana_tech', 'Northwestern Ohio': 'northwestern_ohio', 'Michigan-Dearborn': 'michigan_dearborn', 'Lawrence Tech': 'lawrence_tech', 'Defiance': 'defiance', 'Rochester Christian': 'rochester_christian' };
  const num = (v) => { if (v === null || v === undefined || v === '' || v === '—') return NaN; const n = parseFloat(String(v).replace('%', '').replace('+', '')); return Number.isFinite(n) ? n : NaN; };
  const rec = (txt) => { const m = /^(\d+)-(\d+)/.exec(String(txt || '')); return m ? { w: +m[1], l: +m[2] } : null; };
  const pctOf = (txt) => { const r = rec(txt); return r && r.w + r.l ? r.w / (r.w + r.l) : NaN; };
  const f3 = (x) => (x >= 1 ? x.toFixed(3) : x.toFixed(3).replace(/^0/, ''));
  const LOW = new Set(['era', 'whip', 'free9', 'fip', 'hr9', 'krate_h', 'ra', 'ra_g', 'sho_vs']);
  const stats = () => {
    const C = rowsOf('w_compare') || [], CC = rowsOf('w_compare_cols') || [], L = rowsOf('league') || [], PY = rowsOf('w_pyth') || [], CL = rowsOf('w_close') || [], ST = rowsOf('w_standings') || [];
    const out = [];
    const add = (group, id, label, get, show, note) => out.push({ group, id, label, get, show: show || ((v) => String(v)), note });
    // team stats (all 12 teams)
    const byT = (rows) => { const m = {}; rows.forEach((r) => { m[r.team] = r; }); return m; };
    const cm = byT(C);
    const HIT = new Set(['rg', 'avg', 'obp', 'slg', 'ops', 'hrg', 'sbg']);
    CC.forEach((c) => add(HIT.has(c.id) ? 'Hitting' : c.id === 'fld' ? 'Fielding' : 'Pitching', c.id, c.label, (t) => num(cm[t] && cm[t][c.id]), (v, t) => (cm[t] && cm[t][c.id]) || '—'));
    // advanced numbers from the stacks-up table (10 current WHAC teams)
    const extra = { 'wOBA': ['woba', 'Hitting'], 'Walk rate': ['bbrate', 'Hitting'], 'Strikeout rate': ['krate_h', 'Hitting'], 'FIP': ['fip', 'Pitching'], 'Homers per 9': ['hr9', 'Pitching'] };
    L.forEach((r) => { const x = extra[r.metric]; if (!x) return; add(x[1], x[0], r.metric, (t) => num(r[LEAGUE_COL[t]]), (v, t) => r[LEAGUE_COL[t]] || '—', 'Not listed for Siena Heights or Lourdes.'); });
    // records and runs
    const st = byT(ST), py = byT(PY), cl = byT(CL);
    add('Record', 'wpct', 'Overall win %', (t) => pctOf(st[t] && st[t].overall), (v, t) => f3(v) + ' (' + st[t].overall + ')');
    add('Record', 'cpct', 'WHAC win %', (t) => pctOf(st[t] && st[t].conf), (v, t) => f3(v) + ' (' + st[t].conf + ')');
    add('Record', 'rs_g', 'Runs scored per game', (t) => py[t] && py[t].g ? py[t].rs / py[t].g : NaN, (v) => v.toFixed(2));
    add('Record', 'ra_g', 'Runs allowed per game', (t) => py[t] && py[t].g ? py[t].ra / py[t].g : NaN, (v) => v.toFixed(2));
    add('Record', 'diff', 'Run differential', (t) => py[t] ? py[t].diff : NaN, (v) => (v > 0 ? '+' : '') + v);
    add('Record', 'dpg', 'Run differential per game', (t) => py[t] ? py[t].dpg : NaN, (v) => (v > 0 ? '+' : '') + v.toFixed(2));
    add('Record', 'pyw', 'Expected wins (runs scored and allowed)', (t) => py[t] ? py[t].pyth_w : NaN, (v) => v.toFixed(1));
    add('Record', 'delta', 'Wins above expected', (t) => py[t] ? py[t].w - py[t].pyth_w : NaN, (v) => (v > 0 ? '+' : '') + v.toFixed(1), 'Actual wins minus expected wins.');
    add('Close games', 'one', 'One-run games win %', (t) => cl[t] && cl[t].one_n ? cl[t].one_w / cl[t].one_n : NaN, (v, t) => f3(v) + ' (' + cl[t].one + ')');
    add('Close games', 'big', 'Games decided by 5+ win %', (t) => cl[t] && cl[t].big_n ? cl[t].big_w / cl[t].big_n : NaN, (v, t) => f3(v) + ' (' + cl[t].big + ')');
    add('Close games', 'sho_for', 'Shutouts thrown', (t) => cl[t] ? num(cl[t].sho_for) : NaN, (v) => String(v));
    add('Close games', 'sho_vs', 'Times shut out', (t) => cl[t] ? num(cl[t].sho_vs) : NaN, (v) => String(v));
    add('Close games', 'come', 'Comeback wins', (t) => cl[t] ? num(cl[t].come) : NaN, (v) => String(v), 'Wins after trailing at the end of an inning; Siena Heights and Lourdes inning lines are not in this data.');
    return out;
  };

  // ---- which teams: quick sets plus click any team ----
  const SETS = [
    ['all', 'All 12 (2026)'],
    ['y27', '2027 WHAC (10)'],
    ['tourn', 'WHAC Tournament teams'],
    ['naia', 'NAIA Opening Round'],
    ['top', 'Top half of standings'],
    ['bottom', 'Bottom half'],
    ['custom', 'My picks'],
  ];
  const V = { stat: 'ops', set: 'all', picks: null };
  try { const s = JSON.parse(localStorage.getItem('whac-compare') || 'null'); if (s) Object.assign(V, s); } catch (e) {}
  const save = () => { try { localStorage.setItem('whac-compare', JSON.stringify(V)); } catch (e) {} };
  const teamsIn = (set, all) => {
    const ST = rowsOf('w_standings') || [], TO = rowsOf('w_tourney') || [], NA = rowsOf('w_naia') || [];
    if (set === 'y27') return all.filter((t) => { const r = ST.find((x) => x.team === t); return !r || !/clos/i.test(r.y27 || ''); });
    if (set === 'tourn') { const s = new Set(); TO.forEach((g) => [g.winner, g.loser].forEach((x) => s.add(String(x).replace(/^#\d+\s*/, '')))); return all.filter((t) => s.has(t)); }
    if (set === 'naia') { const s = new Set(NA.map((r) => r.team)); return all.filter((t) => s.has(t)); }
    if (set === 'top' || set === 'bottom') { const half = Math.ceil(ST.length / 2); const s = new Set(ST.filter((r) => (set === 'top' ? r.place <= half : r.place > half)).map((r) => r.team)); return all.filter((t) => s.has(t)); }
    if (set === 'custom') return all.filter((t) => (V.picks || all).includes(t));
    return all;
  };

  draw('w_cmp2', (box) => {
    const C = rowsOf('w_compare'), INFO = rowsOf('w_teaminfo'), LOGOS = rowsOf('w_logos');
    if (!C || !INFO) { box.textContent = '—'; return; }
    const all = C.map((r) => r.team);
    const info = {}; INFO.forEach((r) => { info[r.team] = r; });
    const logo = {}; (LOGOS || []).forEach((r) => { logo[r.id] = r.src; });
    const S = stats();
    const stat = S.find((s) => s.id === V.stat) || S[0];
    const shown = new Set(teamsIn(V.set, all));
    // controls
    const sel = el('select', { 'aria-label': 'Stat to compare', onchange: (e) => { V.stat = e.target.value; save(); draw('w_cmp2'); } });
    [...new Set(S.map((s) => s.group))].forEach((g) => {
      const og = el('optgroup', { label: g });
      S.filter((s) => s.group === g).forEach((s) => { const o = el('option', { value: s.id, text: s.label + (LOW.has(s.id) ? ' (lower is better)' : '') }); if (s.id === stat.id) o.selected = true; og.append(o); });
      sel.append(og);
    });
    const sets = el('div', { class: 'cx-sets', role: 'group', 'aria-label': 'Which teams' }, ...SETS.map(([k, t]) => el('button', {
      type: 'button', class: V.set === k ? 'on' : '', text: t,
      onclick: () => { if (k === 'custom' && !V.picks) V.picks = [...shown]; V.set = k; save(); draw('w_cmp2'); },
    })));
    const chips = el('div', { class: 'cx-teams', 'aria-label': 'Tap teams to add or remove them' }, ...all.map((t) => {
      const I = info[t] || {};
      const b = el('button', { type: 'button', class: 'cx-team' + (shown.has(t) ? ' on' : ''), title: (shown.has(t) ? 'Hide ' : 'Show ') + t, 'aria-pressed': String(shown.has(t)),
        onclick: () => { const cur = new Set(shown); if (cur.has(t)) cur.delete(t); else cur.add(t); V.picks = all.filter((x) => cur.has(x)); V.set = 'custom'; save(); draw('w_cmp2'); } },
      logo[I.logo] ? el('img', { src: logo[I.logo], alt: '' }) : null, I.abbr || t);
      b.style.setProperty('--tc', I.color || '#223C81');
      return b;
    }));
    // values, ranks
    const vals = all.map((t) => ({ t, v: stat.get(t) })).filter((x) => Number.isFinite(x.v));
    const low = LOW.has(stat.id);
    const better = (a, b) => (low ? a.v - b.v : b.v - a.v);
    const rankAll = {}; vals.slice().sort(better).forEach((x, i, arr) => { rankAll[x.t] = i && arr[i - 1].v === x.v ? rankAll[arr[i - 1].t] : i + 1; });
    const list = vals.filter((x) => shown.has(x.t)).sort(better);
    const missing = all.filter((t) => shown.has(t) && !vals.some((x) => x.t === t));
    const mean = (arr) => arr.reduce((s, x) => s + x.v, 0) / (arr.length || 1);
    const avgShown = mean(list), avgAll = mean(vals);
    const lo = Math.min(0, ...vals.map((x) => x.v)), hi = Math.max(...vals.map((x) => x.v));
    const span = hi - lo || 1;
    const pos = (v) => ((v - lo) / span) * 100;
    const rows = list.map((x, i) => {
      const I = info[x.t] || {};
      const r = el('div', { class: 'cx-row' },
        el('span', { class: 'rk', text: String(list.findIndex((y) => y.v === x.v) + 1) }),
        el('button', { type: 'button', class: 'nm md-wlink', 'data-tid': I.tid, title: 'Open the ' + x.t + ' page' }, logo[I.logo] ? el('img', { src: logo[I.logo], alt: '' }) : null, el('span', { text: x.t })),
        (() => { const tr = el('div', { class: 'track' }); const f = el('div', { class: 'fill' }); f.style.width = Math.max(1.5, pos(x.v)) + '%'; tr.append(f); if (list.length > 1) { const a = el('div', { class: 'avg', title: 'Average of the teams shown' }); a.style.left = pos(avgShown) + '%'; tr.append(a); } return tr; })(),
        el('span', { class: 'v', title: 'WHAC rank ' + rankAll[x.t] + ' of ' + vals.length }, stat.show(x.v, x.t), el('span', { class: 'wr', text: '#' + rankAll[x.t] })));
      r.style.setProperty('--tc', I.color || '#223C81');
      return r;
    });
    const fmtAvg = (v) => (Math.abs(v) < 1 && /avg|obp|slg|ops|woba|fld|pct|one|big/.test(stat.id) ? f3(v) : (Math.round(v * 100) / 100).toString());
    box.replaceChildren(
      el('div', { class: 'cx-ctl' },
        el('div', {}, el('label', { text: 'Stat' }), sel),
        el('div', {}, el('label', { text: 'Teams' }), sets),
        chips),
      list.length ? el('div', { class: 'cx-chart', role: 'list' }, ...rows) : el('p', { class: 'cx-note', text: 'No teams picked. Tap a team above to add it.' }),
      el('div', { class: 'cx-foot' },
        el('span', { class: 'k' }, 'Average of the ' + list.length + ' shown: ', el('b', { text: list.length ? fmtAvg(avgShown) : '—' })),
        el('span', {}, 'All ' + vals.length + ' teams: ', el('b', { text: fmtAvg(avgAll) })),
        el('span', { text: (low ? 'Lower is better. ' : 'Higher is better. ') + 'The small # is the rank among all ' + vals.length + ' teams.' })),
      ...(missing.length || stat.note ? [el('p', { class: 'cx-note', text: [missing.length && !stat.note ? 'No number for ' + missing.join(', ') + '.' : '', stat.note || ''].filter(Boolean).join(' ') })] : []));
  });
})();
