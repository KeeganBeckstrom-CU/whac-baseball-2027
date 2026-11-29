/* Team page extras (runs after the page script and shares its scope: draw, rowsOf, TM, TNAME, view, show...).
   1. Position by position: built from 2026 starts, with how much of each spot can return.
   2. Player list: filter by who can return and by playing time, with AB / IP beside each name.
   3. Coach notes: a place at the top of every team page for major outliers. */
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
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  const back = (status) => status === 'Returning' || status === 'Eligible by class';
  const tagOf = (status) => back(status) ? ['Can return', 'ok']
    : status === 'Listed senior' ? ['Listed senior', 'no'] : status ? [status === 'Not on 2027 roster' ? 'Not on 2027 roster' : status, 'no'] : ['', ''];
  const openP = (name) => {
    view.player = name; show('players');
    try { dash.setLink(pid('players')); } catch (e) {}
    draw('plist'); draw('pcard');
    const top = document.getElementById('players'); if (top && top.scrollIntoView) top.scrollIntoView();
  };
  const short = (n) => String(n || '').split(',')[0];
  const ipNum = (ip) => { const [w, f] = String(ip || '0').split('.'); return (+w || 0) + (+f || 0) / 3; };

  const CSS = `
.tx-pos-sum{display:grid;grid-template-columns:repeat(auto-fill,minmax(10.5rem,1fr));gap:8px;margin:4px 0 12px}
.tx-pos-sum .s{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:8px 10px}
.tx-pos-sum .s span{display:flex;justify-content:space-between;font-size:12.5px;color:#C9D4EE;gap:6px}
.tx-pos-sum .s b{color:#fff}
.tx-bar{display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.12);margin-top:5px;overflow:hidden}
.tx-bar::before{content:'';display:block;height:100%;width:var(--w);background:var(--gold,#FFD54A);border-radius:3px}
.tx-pos{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,21rem),1fr));gap:12px}
.tx-pc{background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.1);border-top:3px solid var(--gold);border-radius:8px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;min-width:0}
.tx-pc .hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tx-pc .hd b{font-family:var(--serif);font-size:17px;color:#fff}
.tx-pc .hd .pct{margin-left:auto;font-size:12px;color:#C9D4EE}
.tx-pc .hd .pct strong{color:#fff;font-size:15px}
.tx-rows{display:flex;flex-direction:column;gap:2px}
.tx-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;font-size:13.5px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.06)}
.tx-row:last-child{border-bottom:0}
.tx-row .n{appearance:none;background:none;border:0;padding:0;color:#EEF2FA;font:inherit;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tx-row .n:hover{text-decoration:underline}
.tx-row .st{color:#C9D4EE;font-size:12.5px;white-space:nowrap;font-variant-numeric:tabular-nums}
.tx-tag{font-size:11px;font-weight:700;padding:2px 7px;border-radius:999px;white-space:nowrap;border:1px solid rgba(255,255,255,.2);color:#C9D4EE}
.tx-tag.ok{background:rgba(46,160,90,.2);border-color:rgba(84,200,130,.5);color:#BFF0D0}
.tx-tag.no{background:rgba(231,19,26,.14);border-color:rgba(255,110,110,.45);color:#FFC9C9}
.tx-more{font-size:12px;color:#AEB9D3}
.tx-pc details{font-size:13px;color:#DDE4F3}
.tx-pc summary{cursor:pointer;font-size:12px;font-weight:700;color:#AEB9D3}
.tx-pc details p{margin:6px 0 0;line-height:1.45}
.tx-new{grid-column:1/-1}
.tx-new .grp{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr));gap:4px 16px}
.tx-new .grp h4{grid-column:1/-1;margin:6px 0 0;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#AEB9D3}
.tx-new .p{font-size:13.5px;color:#EEF2FA}
.tx-new .p small{color:#AEB9D3;font-size:12px}
/* player list */
.tx-pf{display:flex;flex-direction:column;gap:6px;margin:0 0 8px}
.tx-pf .seg{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}
.tx-pf .seg button{appearance:none;cursor:pointer;min-width:0;white-space:nowrap;font:inherit;font-size:11.5px;font-weight:700;padding:5px 6px;border-radius:4px;border:1px solid rgba(255,255,255,.2);background:transparent;color:#C9D4EE}
.tx-pf .seg button.on{background:var(--gold);border-color:var(--gold);color:var(--on-gold,#fff)}
.tx-pf label{display:flex;gap:6px;align-items:center;font-size:12px;color:#AEB9D3}
.tx-pf select{flex:1;font:inherit;font-size:12.5px;color:#EEF2FA;background:#0B1430;border:1px solid rgba(255,255,255,.22);border-radius:4px;padding:4px 6px}
.tx-pf .cnt{font-size:12px;color:#AEB9D3}
.md-pbtn.tx-pb{display:flex!important;align-items:center;gap:8px;width:100%}
.md-pbtn.tx-pb .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}
.md-pbtn.tx-pb .pt{font-size:12px;color:#AEB9D3;white-space:nowrap;font-variant-numeric:tabular-nums}
.md-pbtn.tx-pb .dot{width:8px;height:8px;border-radius:50%;flex:0 0 8px;background:rgba(255,255,255,.25)}
.md-pbtn.tx-pb .dot.ok{background:#54C882}
.md-pbtn.tx-pb .dot.no{background:#FF6E6E}
/* coach notes */
.tx-notes{margin:12px 0 0;border:1px solid rgba(255,213,74,.35);border-left:4px solid #FFD54A;border-radius:8px;background:rgba(255,213,74,.06);padding:10px 14px}
.tx-notes .hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.tx-notes .hd b{font-family:var(--serif);font-size:16px;color:#FFE7A0}
.tx-notes .hd .c{font-size:12px;color:#C9D4EE}
.tx-notes .hd .c{margin-right:auto}
.tx-notes button.a{appearance:none;cursor:pointer;font:inherit;font-size:12.5px;font-weight:700;padding:5px 10px;border-radius:4px;border:1px solid rgba(255,213,74,.55);background:transparent;color:#FFE7A0}
.tx-notes button.a:hover{background:rgba(255,213,74,.12)}
.tx-notes ul{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}
.tx-notes li{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.4;color:#EEF2FA}
.tx-notes li .w{flex:0 0 auto;font-size:11.5px;font-weight:700;color:#FFD54A;padding-top:2px;white-space:nowrap}
.tx-notes li .t{flex:1;min-width:0}
.tx-notes li .by{color:#AEB9D3;font-size:12px}
.tx-notes li .x{appearance:none;cursor:pointer;background:none;border:0;color:#AEB9D3;font-size:12px;padding:2px 4px}
.tx-notes li .x:hover{color:#FF8E8E}
.tx-notes form{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.tx-notes form textarea{grid-column:1/-1;min-height:64px;resize:vertical}
.tx-notes form select,.tx-notes form textarea,.tx-notes form input{font:inherit;font-size:13.5px;color:#EEF2FA;background:#0B1430;border:1px solid rgba(255,255,255,.22);border-radius:4px;padding:6px 8px}
.tx-notes form .row{grid-column:1/-1;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.tx-notes form .row small{color:#AEB9D3;font-size:12px}
.md.whac-on .tx-notes{display:none!important}
html.phone .tx-notes form{grid-template-columns:1fr}
html.phone .tx-pos-sum{grid-template-columns:1fr 1fr}
@media print{.tx-notes form,.tx-notes button{display:none!important}}`;
  document.head.appendChild(el('style', { text: CSS }));

  /* ---------- 1. Position by position ---------- */
  const CODES = {
    'Catcher': ['C'], 'First base': ['1B'], 'Middle infield': ['2B', 'SS'], 'Second base': ['2B'], 'Shortstop': ['SS'],
    'Third base': ['3B'], 'Outfield': ['LF', 'CF', 'RF', 'OF'], 'Designated hitter': ['DH'],
  };
  const parsePos = (txt) => {
    const m = {};
    String(txt || '').split(',').forEach((p) => { const [c, n] = p.trim().split(/\s+/); if (c && +n) m[c] = (m[c] || 0) + +n; });
    return m;
  };
  const bucket = (pos) => {
    const p = String(pos || '').toUpperCase().split(/[\/,\s]+/)[0];
    if (/^(RHP|LHP|P)$/.test(p)) return 'Pitchers';
    if (p === 'C') return 'Catchers';
    if (/^(OF|LF|CF|RF)$/.test(p)) return 'Outfielders';
    if (/^(1B|2B|SS|3B|IF|INF|MIF|UT|UTIL)$/.test(p)) return 'Infielders';
    return 'Position not listed';
  };
  draw('positions2', (box) => {
    const notes = rowsOf('program_notes'), BU = rowsOf('box_usage'), H = rowsOf('hit_adv'), P = rowsOf('pit_adv'), R = rowsOf('roster');
    const REC = rowsOf('recruits');
    if (!notes || !BU || !H || !P || !R) { box.textContent = '—'; return; }
    const statusOf = {};
    R.forEach((r) => { statusOf[r.name] = r.status; });
    H.forEach((r) => { if (r.status) statusOf[r.player] = r.status; });
    P.forEach((r) => { if (r.status) statusOf[r.player] = r.status; });
    const hit = {}; H.forEach((r) => { hit[r.player] = r; });
    const groups = notes.filter((r) => r.section === 'outlook').map((r) => ({ label: r.label, chip: r.extra, note: r.detail }));
    const usesDH = BU.some((r) => parsePos(r.positions).DH);
    if (usesDH && !groups.some((g) => g.label === 'Designated hitter')) {
      const at = groups.findIndex((g) => g.label === 'Rotation');
      groups.splice(at < 0 ? groups.length : at, 0, { label: 'Designated hitter', chip: '', note: '' });
    }
    const built = groups.map((g) => {
      let rows = [], total = 0, backN = 0, unit = 'starts';
      if (g.label === 'Rotation') {
        unit = 'starts';
        rows = P.filter((p) => +p.gs > 0).sort((a, b) => b.gs - a.gs || ipNum(b.ip) - ipNum(a.ip))
          .map((p) => ({ name: p.player, n: +p.gs, stat: p.gs + ' GS · ' + p.ip + ' IP · ' + p.era + ' ERA' }));
      } else if (g.label === 'Bullpen') {
        unit = 'relief outings';
        rows = P.map((p) => ({ p, rel: (+p.app || 0) - (+p.gs || 0) })).filter((x) => x.rel > 0)
          .sort((a, b) => b.rel - a.rel || (+b.p.sv || 0) - (+a.p.sv || 0))
          .map(({ p, rel }) => ({ name: p.player, n: rel, stat: rel + ' relief' + (+p.sv ? ' · ' + p.sv + ' SV' : '') + ' · ' + p.ip + ' IP · ' + p.era + ' ERA' }));
      } else {
        const codes = CODES[g.label] || [];
        rows = BU.map((b) => { const m = parsePos(b.positions); const n = codes.reduce((s, c) => s + (m[c] || 0), 0); return { name: b.player, n }; })
          .filter((x) => x.n > 0).sort((a, b) => b.n - a.n)
          .map((x) => { const h = hit[x.name]; return { ...x, stat: x.n + ' starts' + (h && h.ops ? ' · ' + h.ops + ' OPS' : '') }; });
      }
      rows.forEach((r) => { total += r.n; if (back(statusOf[r.name])) backN += r.n; });
      return { ...g, rows, total, backN, unit, pct: total ? Math.round((100 * backN) / total) : null };
    });
    const sum = el('div', { class: 'tx-pos-sum', 'aria-label': 'Share of 2026 playing time that can return' },
      ...built.filter((g) => g.pct !== null).map((g) => {
        const s = el('div', { class: 's' }, el('span', {}, g.label, el('b', { text: g.pct + '%' })), el('i', { class: 'tx-bar' }));
        s.querySelector('.tx-bar').style.setProperty('--w', g.pct + '%');
        s.title = g.backN + ' of ' + g.total + ' ' + g.unit + ' were made by players who can return';
        return s;
      }));
    const cards = built.map((g) => {
      const shown = g.rows.slice(0, 5);
      return el('div', { class: 'tx-pc' },
        el('div', { class: 'hd' }, el('b', { text: g.label }),
          g.chip ? el('span', { class: 'md-chip ' + (typeof chipClass === 'function' ? chipClass(g.chip) : ''), text: g.chip }) : null,
          g.pct !== null ? el('span', { class: 'pct', title: g.backN + ' of ' + g.total + ' ' + g.unit }, el('strong', { text: g.pct + '%' }), ' of ' + g.unit + ' back') : null),
        g.rows.length ? el('div', { class: 'tx-rows' }, ...shown.map((r) => {
          const [t, c] = tagOf(statusOf[r.name]);
          return el('div', { class: 'tx-row' },
            el('button', { type: 'button', class: 'n', title: 'Open ' + r.name, text: r.name, onclick: () => openP(r.name) }),
            el('span', { class: 'st', text: r.stat }),
            t ? el('span', { class: 'tx-tag ' + c, text: t }) : el('span'));
        })) : el('div', { class: 'tx-more', text: 'No 2026 starts recorded here.' }),
        g.rows.length > shown.length ? el('div', { class: 'tx-more', text: '+ ' + (g.rows.length - shown.length) + ' more with fewer ' + g.unit }) : null,
        g.note ? el('details', {}, el('summary', { text: 'Note' }), el('p', { text: g.note })) : null);
    });
    // new names on the 2027 roster or listed commits, grouped by listed position
    let newCard = null;
    if (REC && REC.length) {
      const by = {};
      REC.forEach((r) => { (by[bucket(r.pos)] = by[bucket(r.pos)] || []).push(r); });
      const order = ['Catchers', 'Infielders', 'Outfielders', 'Pitchers', 'Position not listed'];
      const committed = REC.some((r) => r.status);
      newCard = el('div', { class: 'tx-pc tx-new' },
        el('div', { class: 'hd' }, el('b', { text: committed ? 'Listed commits for 2027' : 'New names on the 2027 roster' }), el('span', { class: 'pct', text: REC.length + ' players' })),
        ...order.filter((k) => by[k]).map((k) => el('div', { class: 'grp' }, el('h4', { text: k + ' (' + by[k].length + ')' }),
          ...by[k].map((r) => {
            const from = r.came && r.came !== 'High school' && r.came !== 'Not listed' ? r.prev || r.came : r.school || r.hs || '';
            return el('div', { class: 'p' }, r.name.includes(',') ? r.name : r.name, ' ', el('small', { text: [r.pos, from, r.status ? r.status.split(';')[0] : ''].filter(Boolean).join(' · ') }));
          }))));
    }
    box.replaceChildren(sum, el('div', { class: 'tx-pos' }, ...cards, newCard));
  });

  /* ---------- 2. Player list with filters ---------- */
  const pf = { who: 'all', kind: 'all', min: 0, sort: 'time' };
  const MINS = [[0, 'Any amount'], [1, 'Some: 20+ AB or 10+ IP'], [2, 'Regular: 60+ AB or 25+ IP'], [3, 'Heavy: 120+ AB or 45+ IP']];
  const MIN_AB = [0, 20, 60, 120], MIN_IP = [0, 10, 25, 45];
  const buildFilters = (list) => {
    if (list.previousElementSibling && list.previousElementSibling.classList.contains('tx-pf')) return;
    const seg = (key, opts) => el('div', { class: 'seg', role: 'group' }, ...opts.map(([v, t]) => el('button', {
      type: 'button', class: pf[key] === v ? 'on' : '', 'data-k': key, 'data-v': v, text: t,
      onclick: (e) => { pf[key] = v; e.currentTarget.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); draw('plist'); },
    })));
    const minSel = el('select', { 'aria-label': 'Playing time', onchange: (e) => { pf.min = +e.target.value; draw('plist'); } },
      ...MINS.map(([v, t]) => el('option', { value: v, text: t })));
    const sortSel = el('select', { 'aria-label': 'Sort players', onchange: (e) => { pf.sort = e.target.value; draw('plist'); } },
      el('option', { value: 'time', text: 'Most playing time' }), el('option', { value: 'name', text: 'Name' }));
    list.before(el('div', { class: 'tx-pf' },
      seg('who', [['all', 'Everyone'], ['back', 'Can return'], ['gone', 'Leaving']]),
      seg('kind', [['all', 'All'], ['hit', 'Hitters'], ['pit', 'Pitchers']]),
      el('label', {}, 'Playing time', minSel),
      el('label', {}, 'Sort', sortSel),
      el('div', { class: 'cnt' })));
  };
  draw('plist', (list) => {
    const R = rowsOf('roster'), H = rowsOf('hit_adv'), P = rowsOf('pit_adv');
    list.replaceChildren();
    if (!R) return;
    buildFilters(list);
    const hit = {}, pit = {};
    (H || []).forEach((r) => { hit[r.player] = r; });
    (P || []).forEach((r) => { pit[r.player] = r; });
    const q = (state.psearch || '').toLowerCase();
    let rows = R.map((r) => {
      const h = hit[r.name], p = pit[r.name];
      const ab = h ? +h.ab || 0 : 0, ip = p ? (p.ipn !== undefined ? +p.ipn : ipNum(p.ip)) : 0;
      return { r, ab, ip, ipTxt: p ? p.ip : '', status: (h && h.status) || (p && p.status) || r.status };
    });
    rows = rows.filter((x) => (!q || x.r.name.toLowerCase().includes(q))
      && (pf.who === 'all' || (pf.who === 'back' ? back(x.status) : !back(x.status)))
      && (pf.kind === 'all' || (pf.kind === 'hit' ? x.ab > 0 : x.ip > 0))
      && (!pf.min || (pf.kind === 'pit' ? x.ip >= MIN_IP[pf.min] : pf.kind === 'hit' ? x.ab >= MIN_AB[pf.min] : x.ab >= MIN_AB[pf.min] || x.ip >= MIN_IP[pf.min])));
    const weight = (x) => pf.kind === 'pit' ? x.ip : pf.kind === 'hit' ? x.ab : Math.max(x.ab, x.ip * 3);
    rows.sort((a, b) => pf.sort === 'name' ? a.r.name.localeCompare(b.r.name) : weight(b) - weight(a) || a.r.name.localeCompare(b.r.name));
    const cnt = list.previousElementSibling && list.previousElementSibling.querySelector('.cnt');
    if (cnt) cnt.textContent = rows.length + ' of ' + R.length + ' players';
    list.append(...rows.map((x) => {
      const bits = [];
      if (pf.kind !== 'pit' && x.ab) bits.push(x.ab + ' AB');
      if (pf.kind !== 'hit' && x.ip) bits.push(x.ipTxt + ' IP');
      const [t, c] = tagOf(x.status);
      return el('button', {
        type: 'button', class: 'md-pbtn tx-pb' + (x.r.name === view.player ? ' on' : ''), title: t || null,
        onclick: () => { view.player = x.r.name; draw('plist'); draw('pcard'); },
      }, el('span', { class: 'dot ' + c }), el('span', { class: 'nm', text: x.r.name }), el('span', { class: 'pt', text: bits.join(' · ') || '—' }));
    }));
    if (!rows.length) list.append(el('p', { class: 'md-cap', text: 'No players match these filters.' }));
  });

  /* ---------- 3. Coach notes: major outliers ---------- */
  const NKEY = 'whac-coach-notes';
  const local = () => store.get(NKEY) || [];
  const notesHost = () => {
    let host = document.querySelector('.tx-notes');
    if (host) return host;
    const anchor = document.querySelector('.og-nav') || document.querySelector('.md-tabs');
    if (!anchor) return null;
    host = el('section', { class: 'tx-notes', 'aria-label': 'Coach notes' });
    anchor.before(host);
    return host;
  };
  let formOpen = false;
  const renderNotes = () => {
    const host = notesHost();
    if (!host) return;
    const team = TM().id;
    const shared = (rowsOf('outliers') || []).filter((n) => n.team === team);
    const mine = local().filter((n) => n.team === team);
    const all = [...shared.map((n) => ({ ...n, shared: true })), ...mine];
    const R = rowsOf('roster') || [], S = rowsOf('schedule') || [];
    const list = el('ul', {}, ...all.map((n) => el('li', {},
      el('span', { class: 'w', text: [n.player ? short(n.player) : '', n.game || ''].filter(Boolean).join(' · ') || 'Team' }),
      el('span', { class: 't' }, n.text, n.by || n.date ? el('span', { class: 'by', text: ' — ' + [n.by, n.date].filter(Boolean).join(', ') }) : null),
      n.shared ? null : el('button', { type: 'button', class: 'x', title: 'Delete this note', text: 'Delete', onclick: () => {
        store.set(NKEY, local().filter((m) => m.id !== n.id)); renderNotes();
      } }))));
    const form = el('form', { onsubmit: (e) => {
      e.preventDefault();
      const f = e.currentTarget, text = f.querySelector('textarea').value.trim();
      if (!text) return;
      const d = new Date();
      store.set(NKEY, [...local(), { id: String(d.getTime()), team, player: f.querySelector('[name=p]').value, game: f.querySelector('[name=g]').value,
        text, by: f.querySelector('[name=by]').value.trim(), date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) }]);
      try { localStorage.setItem('whac-coach-name', f.querySelector('[name=by]').value.trim()); } catch (x) {}
      formOpen = false; renderNotes();
    } },
      el('select', { name: 'p', 'aria-label': 'Player' }, el('option', { value: '', text: 'Whole team' }), ...R.map((r) => el('option', { value: r.name, text: r.name }))),
      el('select', { name: 'g', 'aria-label': 'Game' }, el('option', { value: '', text: 'No specific game' }), ...S.map((g) => el('option', { value: g.label + ' vs ' + g.opponent.replace(/^No\. \d+ /, ''), text: g.label + ' · ' + g.result + ' ' + g.score + ' vs ' + g.opponent }))),
      el('textarea', { 'aria-label': 'Note', placeholder: 'What happened? e.g. "Threw 140 pitches on Mar 3 — skews his pitch-count numbers" or "Played through a broken hand in April"' }),
      el('div', { class: 'row' }, el('input', { name: 'by', placeholder: 'Your name (optional)', value: (() => { try { return localStorage.getItem('whac-coach-name') || ''; } catch (x) { return ''; } })() }),
        el('button', { type: 'submit', class: 'a', text: 'Save note' }), el('button', { type: 'button', class: 'a', text: 'Cancel', onclick: () => { formOpen = false; renderNotes(); } }),
        el('small', { text: 'Saved on this device.' })));
    const copy = mine.length ? el('button', { type: 'button', class: 'a', text: 'Copy my notes', title: 'Copy your notes so you can send them to the staff', onclick: (e) => {
      const txt = TNAME() + ' coach notes\n' + mine.map((n) => '- ' + [n.player, n.game].filter(Boolean).join(', ') + (n.player || n.game ? ': ' : '') + n.text + (n.by ? ' (' + n.by + ')' : '')).join('\n');
      const b = e.currentTarget; const done = () => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy my notes'; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, () => window.prompt('Copy these notes:', txt)); else window.prompt('Copy these notes:', txt);
    } }) : null;
    host.replaceChildren(...[
      el('div', { class: 'hd' }, el('b', { text: 'Coach notes: major outliers' }),
        el('span', { class: 'c', text: all.length ? all.length + (all.length === 1 ? ' note' : ' notes') : 'Injuries, odd games or anything that bends the numbers' }),
        copy, formOpen ? null : el('button', { type: 'button', class: 'a', text: '+ Add a note', onclick: () => { formOpen = true; renderNotes(); const t = host.querySelector('textarea'); if (t) t.focus(); } })),
      all.length ? list : null, formOpen ? form : null].filter(Boolean));
  };
  // shared notes (added for everyone) live in data/outliers.json
  draw('outliers', () => renderNotes());
  const hook = el('div', { style: 'display:none', 'data-draw': 'outliers', 'data-src': 'outliers roster schedule' });
  document.body.append(hook);
  // redraw the notes when the team changes
  const teamSel = document.getElementById('teamSel');
  if (teamSel) teamSel.addEventListener('change', () => setTimeout(renderNotes, 50));
  window.addEventListener('hashchange', () => setTimeout(renderNotes, 50));
  renderNotes();
})();
