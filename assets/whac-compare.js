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
.cx-row{display:grid;grid-template-columns:2rem minmax(9rem,13rem) 1fr 8.5rem;gap:8px;align-items:center;font-size:14px}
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
.cx-q{width:100%;box-sizing:border-box;font:inherit;font-size:14px;color:#EEF2FA;background:#0B1430;border:1px solid rgba(255,255,255,.35);border-radius:6px;padding:8px 10px;margin-bottom:6px}
.cx-q::placeholder{color:#8E9AB8}
.cx-hits{font-size:12px;color:#FFE7A0;margin:-2px 0 6px}
.cx-row .v{display:flex;flex-direction:column;align-items:flex-end;line-height:1.15}
.cx-row .v .smp{font-size:10.5px;font-weight:400;color:#AEB9D3;white-space:nowrap}
.cx-row .v .smp.lo{color:#FF9B9B}
.cx-all summary{cursor:pointer;font-weight:700;font-size:13px;color:#C9D4EE}
html.phone .cx-ctl{grid-template-columns:1fr}
html.phone .cx-row{grid-template-columns:1.4rem minmax(6.5rem,8.5rem) 1fr 5.6rem;font-size:13px;gap:6px}
`}));

  // ---- the stat list: every team stat the site can work out (data/w_allstats.json, built by scripts/build_allstats.py) ----
  const f3 = (x) => (Math.abs(x) >= 1 ? x.toFixed(3) : x.toFixed(3).replace(/^(-?)0/, '$1'));
  const FMT = { avg: f3, '2': (x) => x.toFixed(2), '1': (x) => x.toFixed(1), pct: (x) => (100 * x).toFixed(1) + '%', int: (x) => String(Math.round(x)) };
  const stats = () => {
    const A = rowsOf('w_allstats');
    if (!A || !A.stats) return [];
    return A.stats.map((s) => ({
      ...s,
      get: (t) => { const x = A.values[t] && A.values[t][s.id]; return x ? x.v : NaN; },
      sample: (t) => { const x = A.values[t] && A.values[t][s.id]; return x && x.n !== undefined ? x : null; },
      show: (v) => (s.id === 'r_diff' || s.id === 'r_dpg' || s.id === 'r_luck' ? (v > 0 ? '+' : '') : '') + (FMT[s.fmt] || String)(v),
    }));
  };
  const isLow = (s) => !!s.low;
  const UNIT = (s) => (/^(r_one|r_big)$/.test(s.id) ? 'games' : /^r_(home|away|neut|wpct|cpct)$/.test(s.id) ? 'games' : s.id === 'r_bigi' ? 'games' : s.id === 'h_sbp' ? 'attempts' : /pull|cent|oppo/.test(s.id) ? 'balls in play' : s.id === 'h_kl' || s.id === 'p_kl' ? 'strikeouts' : 'PA');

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
  const V = { stat: 'h_ops', set: 'all', picks: null, q: '' };
  try { const s = JSON.parse(localStorage.getItem('whac-compare') || 'null'); if (s) Object.assign(V, s, { q: '' }); } catch (e) {}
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
    if (!C || !INFO || !rowsOf('w_allstats')) { box.textContent = '—'; return; }
    const keepFocus = document.activeElement && document.activeElement.classList.contains('cx-q');
    const all = C.map((r) => r.team);
    const info = {}; INFO.forEach((r) => { info[r.team] = r; });
    const logo = {}; (LOGOS || []).forEach((r) => { logo[r.id] = r.src; });
    const S = stats();
    const stat = S.find((s) => s.id === V.stat) || S[0];
    const shown = new Set(teamsIn(V.set, all));
    // controls
    // search: every word must appear in the stat's name or group ("first pitch avg", "two strike", "era")
    const words = V.q.toLowerCase().split(/\s+/).filter(Boolean);
    const alias = (x) => (x.label + ' ' + x.group + ' ' + x.id.replace(/_/g, ' ')).toLowerCase().replace(/batting average/g, 'batting average avg').replace(/on-base/g, 'on-base obp').replace(/strikeout/g, 'strikeout k so').replace(/walk/g, 'walk bb');
    const match = S.filter((x) => words.every((w) => alias(x).includes(w)));
    const sel = el('select', { 'aria-label': 'Stat to compare', size: null, onchange: (e) => { V.stat = e.target.value; save(); draw('w_cmp2'); } });
    const pool = match.length ? match : S;
    if (words.length && match.length && !match.some((x) => x.id === stat.id)) { V.stat = match[0].id; save(); return draw('w_cmp2'); }
    [...new Set(pool.map((x) => x.group))].forEach((g) => {
      const og = el('optgroup', { label: g });
      pool.filter((x) => x.group === g).forEach((x) => { const o = el('option', { value: x.id, text: x.label + (x.partial ? ' · partial' : '') + (isLow(x) ? ' (lower is better)' : '') }); if (x.id === stat.id) o.selected = true; og.append(o); });
      sel.append(og);
    });
    const q = el('input', { type: 'search', class: 'cx-q', placeholder: 'Search ' + S.length + ' stats: first pitch, two strikes, ERA, pull…', value: V.q, 'aria-label': 'Search stats' });
    q.addEventListener('input', () => { V.q = q.value; draw('w_cmp2'); });
    q.addEventListener('keydown', (e) => { if (e.key === 'Escape') { V.q = ''; draw('w_cmp2'); } });
    const hits = words.length ? el('div', { class: 'cx-hits', text: match.length ? match.length + ' match' + (match.length === 1 ? '' : 'es') + ' — pick one below' : 'No stat matches "' + V.q + '"; showing all.' }) : null;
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
    const low = isLow(stat);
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
        el('span', { class: 'v', title: 'WHAC rank ' + rankAll[x.t] + ' of ' + vals.length }, el('span', {}, stat.show(x.v, x.t), el('span', { class: 'wr', text: '#' + rankAll[x.t] })),
          (() => {
            const sm = stat.sample(x.t); if (!sm) return null;
            const n = sm.n.toLocaleString('en-US'), u = UNIT(stat);
            if (stat.partial) {
              const cov = sm.cov !== undefined ? sm.cov : sm.of ? sm.n / sm.of : null;
              return el('span', { class: 'smp' + (cov !== null && cov < 0.5 ? ' lo' : ''), title: 'Based on ' + n + ' ' + u + (cov !== null ? '; the data behind it covers ' + Math.round(100 * cov) + '% of the season' : ''), text: n + ' ' + u + (cov !== null ? ' · ' + Math.round(100 * cov) + '% tracked' : '') });
            }
            return el('span', { class: 'smp', text: sm.of ? n + ' of ' + sm.of.toLocaleString('en-US') + ' ' + u : n + ' ' + u });
          })()));
      r.style.setProperty('--tc', I.color || '#223C81');
      return r;
    });
    const fmtAvg = (v) => stat.show(v);
    box.replaceChildren(
      el('div', { class: 'cx-ctl' },
        el('div', {}, el('label', { text: 'Stat' }), q, hits, sel),
        el('div', {}, el('label', { text: 'Teams' }), sets),
        chips),
      list.length ? el('div', { class: 'cx-chart', role: 'list' }, ...rows) : el('p', { class: 'cx-note', text: 'No teams picked. Tap a team above to add it.' }),
      el('div', { class: 'cx-foot' },
        el('span', { class: 'k' }, 'Average of the ' + list.length + ' shown: ', el('b', { text: list.length ? fmtAvg(avgShown) : '—' })),
        el('span', {}, 'All ' + vals.length + ' teams: ', el('b', { text: fmtAvg(avgAll) })),
        el('span', { text: (low ? 'Lower is better. ' : 'Higher is better. ') + 'The small # is the rank among all ' + vals.length + ' teams.' })),
      stat.partial ? el('p', { class: 'cx-note', text: 'Partial stat: under each number is how many plate appearances it is based on, and how much of that team\'s season has this kind of data (red under 50%).' }) : null,
      ...(missing.length || stat.note ? [el('p', { class: 'cx-note', text: [missing.length ? 'No number for ' + missing.join(', ') + '.' : '', stat.note || ''].filter(Boolean).join(' ') })] : []));
    if (keepFocus) { const qq = box.querySelector('.cx-q'); if (qq) { qq.focus(); qq.setSelectionRange(qq.value.length, qq.value.length); } }
  });
})();
