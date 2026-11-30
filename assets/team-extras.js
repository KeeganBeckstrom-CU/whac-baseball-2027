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
.tx-notes button.a.on{background:rgba(84,200,130,.18);border-color:rgba(84,200,130,.6);color:#BFF0D0}
.tx-notes .tx-sign{display:flex;flex-direction:column;gap:6px;margin-top:10px;padding:10px;border:1px solid rgba(255,255,255,.14);border-radius:6px;background:rgba(0,0,0,.18);font-size:13.5px;color:#EEF2FA}
.tx-notes .tx-sign p{margin:0}
.tx-notes .tx-sign input{font:inherit;font-size:13.5px;color:#EEF2FA;background:#0B1430;border:1px solid rgba(255,255,255,.22);border-radius:4px;padding:6px 8px;max-width:22rem}
.tx-notes .tx-sign .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.tx-notes .tx-sign small,.tx-notes .tx-msg{color:#AEB9D3;font-size:12px}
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
.tx-split{margin:26px 0 4px;font-family:var(--serif);font-size:20px;color:#fff;display:flex;align-items:center;gap:10px;padding-top:14px;border-top:2px dashed rgba(255,255,255,.18)}
.tx-split-cap{margin:0 0 12px}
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
  // Coaches sign in with their Cleary PDP login (same Supabase project as the JUCO site and the
  // Cleary pitching app). Notes then save to the whac_notes table (supabase/whac_notes.sql) and every
  // coach sees them. Signed out, notes save on this device only.
  const SB_URL = 'https://bxnxbyulbjnlkydcmppn.supabase.co', SB_KEY = 'sb_publishable_8H49HwXFPXTBM4KvjLSGGg_J0J2ZhGI';
  const CLOUD = { sb: null, user: null, name: '', on: false, err: '', notes: [] };
  try { if (window.supabase && window.supabase.createClient) CLOUD.sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'whac-2027-auth' } }); } catch (e) { CLOUD.sb = null; }
  const cloudLoad = async () => {
    const sb = CLOUD.sb;
    if (!sb || !CLOUD.user) { CLOUD.on = false; return; }
    const pr = await sb.from('profiles').select('id,full_name,role').eq('id', CLOUD.user.id).maybeSingle();
    const p = (pr && pr.data) || {};
    CLOUD.name = p.full_name || CLOUD.user.email || 'Coach';
    if (p.role !== 'coach') { CLOUD.on = false; CLOUD.err = "This account isn't a coach account, so shared notes are off."; return; }
    const r = await sb.from('whac_notes').select('id,team,player,game,body,created_name,created_at').order('created_at', { ascending: true });
    if (r.error) { CLOUD.on = false; CLOUD.err = "The shared notes table isn't set up yet (run supabase/whac_notes.sql)."; return; }
    CLOUD.notes = r.data || []; CLOUD.on = true; CLOUD.err = '';
  };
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
  let formOpen = false, signOpen = false, signMsg = '';
  const day = (iso) => { const d = iso ? new Date(iso) : new Date(); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
  const signPanel = () => {
    if (!CLOUD.sb) return el('p', { class: 'tx-msg', text: "Couldn't load the sign-in library. Check your connection and reload." });
    if (CLOUD.user) {
      const n = local().length;
      return el('div', { class: 'tx-sign' },
        el('p', {}, el('strong', { text: CLOUD.name || CLOUD.user.email }), ' — ', CLOUD.on ? 'notes are shared with every Cleary coach.' : (CLOUD.err || 'Loading…')),
        CLOUD.on && n ? el('p', {}, n + (n === 1 ? ' note' : ' notes') + ' saved only on this device. ',
          el('button', { type: 'button', class: 'a', text: 'Upload them', onclick: async () => {
            const rows = local().map((x) => ({ team: x.team, player: x.player || '', game: x.game || '', body: x.text, created_name: x.by || CLOUD.name }));
            const r = await CLOUD.sb.from('whac_notes').insert(rows);
            if (r.error) { signMsg = 'Upload failed: ' + r.error.message; } else { store.set(NKEY, []); await cloudLoad(); signMsg = 'Uploaded.'; }
            renderNotes();
          } })) : null,
        signMsg ? el('p', { class: 'tx-msg', text: signMsg }) : null,
        el('div', { class: 'row' }, el('button', { type: 'button', class: 'a', text: 'Sign out', onclick: () => CLOUD.sb.auth.signOut() }),
          el('button', { type: 'button', class: 'a', text: 'Close', onclick: () => { signOpen = false; signMsg = ''; renderNotes(); } })));
    }
    const em = el('input', { type: 'email', placeholder: 'Email', autocomplete: 'username', 'aria-label': 'Email' });
    const pw = el('input', { type: 'password', placeholder: 'Password', autocomplete: 'current-password', 'aria-label': 'Password' });
    const msg = el('small', { text: signMsg || 'Use your Cleary PDP login.' });
    return el('form', { class: 'tx-sign', onsubmit: async (e) => {
      e.preventDefault(); msg.textContent = 'Signing in…';
      const r = await CLOUD.sb.auth.signInWithPassword({ email: em.value.trim(), password: pw.value });
      if (r.error) { msg.textContent = r.error.message; signMsg = r.error.message; }
    } }, em, pw, el('div', { class: 'row' }, el('button', { type: 'submit', class: 'a', text: 'Sign in' }),
      el('button', { type: 'button', class: 'a', text: 'Cancel', onclick: () => { signOpen = false; signMsg = ''; renderNotes(); } }), msg));
  };
  const renderNotes = () => {
    const host = notesHost();
    if (!host) return;
    if (host.contains(document.activeElement) && /^(TEXTAREA|INPUT)$/.test(document.activeElement.tagName)) return; // don't wipe what someone is typing
    const team = TM().id;
    const fixed = (rowsOf('outliers') || []).filter((n) => n.team === team).map((n) => ({ ...n, kind: 'site' }));
    const cloud = CLOUD.on ? CLOUD.notes.filter((n) => n.team === team).map((n) => ({ id: n.id, player: n.player, game: n.game, text: n.body, by: n.created_name, date: day(n.created_at), kind: 'cloud' })) : [];
    const mine = local().filter((n) => n.team === team).map((n) => ({ ...n, kind: 'local' }));
    const all = [...fixed, ...cloud, ...mine];
    const R = rowsOf('roster') || [], S = rowsOf('schedule') || [];
    const list = el('ul', {}, ...all.map((n) => el('li', {},
      el('span', { class: 'w', text: [n.player ? short(n.player) : '', n.game || ''].filter(Boolean).join(' · ') || 'Team' }),
      el('span', { class: 't' }, n.text, el('span', { class: 'by', text: ' — ' + [n.by, n.date, n.kind === 'local' && CLOUD.on ? 'this device only' : ''].filter(Boolean).join(', ') })),
      n.kind === 'site' ? null : el('button', { type: 'button', class: 'x', title: 'Delete this note', text: 'Delete', onclick: async () => {
        if (n.kind === 'cloud') {
          if (!window.confirm('Delete this note for every coach?')) return;
          const r = await CLOUD.sb.from('whac_notes').delete().eq('id', n.id);
          if (r.error) { window.alert("Couldn't delete: " + r.error.message); return; }
          CLOUD.notes = CLOUD.notes.filter((m) => m.id !== n.id);
        } else store.set(NKEY, local().filter((m) => m.id !== n.id));
        renderNotes();
      } }))));
    const saveTo = CLOUD.on ? 'Shared with every Cleary coach.' : 'Saved on this device. Sign in to share with the staff.';
    const form = el('form', { onsubmit: async (e) => {
      e.preventDefault();
      const f = e.currentTarget, text = f.querySelector('textarea').value.trim();
      if (!text) return;
      const by = f.querySelector('[name=by]').value.trim(), player = f.querySelector('[name=p]').value, game = f.querySelector('[name=g]').value;
      try { localStorage.setItem('whac-coach-name', by); } catch (x) {}
      if (CLOUD.on) {
        const r = await CLOUD.sb.from('whac_notes').insert({ team, player, game, body: text, created_name: by || CLOUD.name }).select('id,team,player,game,body,created_name,created_at').single();
        if (r.error) { window.alert("Couldn't save to the shared notes: " + r.error.message); return; }
        CLOUD.notes.push(r.data);
      } else {
        const d = new Date();
        store.set(NKEY, [...local(), { id: String(d.getTime()), team, player, game, text, by, date: day() }]);
      }
      document.activeElement && document.activeElement.blur && document.activeElement.blur();
      formOpen = false; renderNotes();
    } },
      el('select', { name: 'p', 'aria-label': 'Player' }, el('option', { value: '', text: 'Whole team' }), ...R.map((r) => el('option', { value: r.name, text: r.name }))),
      el('select', { name: 'g', 'aria-label': 'Game' }, el('option', { value: '', text: 'No specific game' }), ...S.map((g) => el('option', { value: g.label + ' vs ' + g.opponent.replace(/^No\. \d+ /, ''), text: g.label + ' · ' + g.result + ' ' + g.score + ' vs ' + g.opponent }))),
      el('textarea', { 'aria-label': 'Note', placeholder: 'What happened? e.g. "Threw 140 pitches on Mar 3, which skews his pitch-count numbers" or "Played through a broken hand in April"' }),
      el('div', { class: 'row' }, el('input', { name: 'by', placeholder: 'Your name (optional)', value: (() => { try { return localStorage.getItem('whac-coach-name') || (CLOUD.on ? CLOUD.name : ''); } catch (x) { return ''; } })() }),
        el('button', { type: 'submit', class: 'a', text: 'Save note' }), el('button', { type: 'button', class: 'a', text: 'Cancel', onclick: () => { formOpen = false; renderNotes(); } }),
        el('small', { text: saveTo })));
    host.replaceChildren(...[
      el('div', { class: 'hd' }, el('b', { text: 'Coach notes: major outliers' }),
        el('span', { class: 'c', text: all.length ? all.length + (all.length === 1 ? ' note' : ' notes') + (CLOUD.on ? ' · shared' : '') : 'Injuries, odd games or anything that bends the numbers' }),
        el('button', { type: 'button', class: 'a' + (CLOUD.on ? ' on' : ''), text: CLOUD.user ? (CLOUD.on ? '✓ ' + (CLOUD.name.split(' ')[0] || 'Coach') : 'Signed in') : 'Coach sign in', onclick: () => { signOpen = !signOpen; signMsg = ''; renderNotes(); } }),
        formOpen ? null : el('button', { type: 'button', class: 'a', text: '+ Add a note', onclick: () => { formOpen = true; renderNotes(); const t = host.querySelector('textarea'); if (t) t.focus(); } })),
      signOpen ? signPanel() : null,
      all.length ? list : null, formOpen ? form : null].filter(Boolean));
  };
  // site-wide notes (added for everyone) can also live in data/outliers.json
  draw('outliers', () => renderNotes());
  const hook = el('div', { style: 'display:none', 'data-draw': 'outliers', 'data-src': 'outliers roster schedule' });
  document.body.append(hook);
  const teamSel = document.getElementById('teamSel');
  if (teamSel) teamSel.addEventListener('change', () => setTimeout(renderNotes, 50));
  window.addEventListener('hashchange', () => setTimeout(renderNotes, 50));
  if (CLOUD.sb) {
    CLOUD.sb.auth.onAuthStateChange((ev, session) => {
      CLOUD.user = session ? session.user : null;
      setTimeout(async () => { try { await cloudLoad(); } catch (e) { CLOUD.on = false; CLOUD.err = 'Could not reach the shared notes.'; } if (CLOUD.on) signOpen = false; const a = document.activeElement; if (a && a.closest && a.closest('.tx-sign')) a.blur(); renderNotes(); }, 0);
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && CLOUD.on) cloudLoad().then(renderNotes, () => {}); });
  }
  renderNotes();
})();

/* ---------- 4. When each pitcher came in (Pitchers tab) ----------
   Relief entries are bucketed by innings left in the game (final inning played - entry inning + 1),
   so 7- and 9-inning games line up. A second view shows the raw inning, split by game length. */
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
.en-ctl{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 10px}
.en-ctl button{appearance:none;cursor:pointer;font:inherit;font-size:12.5px;font-weight:700;padding:5px 10px;border-radius:4px;border:1px solid rgba(255,255,255,.22);background:transparent;color:#C9D4EE}
.en-ctl button.on{background:var(--gold);border-color:var(--gold);color:var(--on-gold,#fff)}
.en-ctl .sp{flex:1}
.en-ctl label{font-size:12px;color:#AEB9D3;display:flex;gap:6px;align-items:center}
.en-ctl select{font:inherit;font-size:12.5px;color:#EEF2FA;background:#0B1430;border:1px solid rgba(255,255,255,.22);border-radius:4px;padding:4px 6px}
table.en-grid{border-collapse:separate;border-spacing:3px;width:100%;font-size:13px}
table.en-grid th{font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:#AEB9D3;font-weight:700;padding:4px 6px;text-align:center;white-space:nowrap;vertical-align:bottom}
table.en-grid th button{appearance:none;background:none;border:0;padding:0;font:inherit;color:inherit;letter-spacing:inherit;text-transform:inherit;cursor:pointer}
table.en-grid th.pl,table.en-grid td.pl{text-align:left}
table.en-grid td{text-align:center;padding:6px 6px;border-radius:4px;color:#EEF2FA;font-variant-numeric:tabular-nums;white-space:nowrap}
table.en-grid td.pl{padding-left:2px;cursor:pointer}
table.en-grid td.pl:hover{text-decoration:underline}
table.en-grid td.c{background:rgba(255,213,74,calc(var(--a) * .85));color:var(--fg,#EEF2FA);font-weight:700}
table.en-grid td.z{color:rgba(255,255,255,.22)}
table.en-grid td.tot{color:#C9D4EE}
table.en-grid td.st{background:rgba(120,160,255,calc(var(--a) * .7));font-weight:700}
table.en-grid .dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:6px;background:rgba(255,255,255,.25);vertical-align:1px}
table.en-grid .dot.ok{background:#54C882}
table.en-grid .dot.no{background:#FF6E6E}
.en-note{font-size:12px;color:#AEB9D3;margin-top:6px}
`}));
  const V = { mode: 'left', len: '7', sort: 'app' };
  const BUCKETS = [['start', 'Started'], ['early', 'Early relief', '4+ innings left'], ['mid', 'Middle', '3 left'], ['setup', 'Setup', '2 left'], ['last', 'Last inning', '1 left'], ['fin', 'Finished game', 'last pitcher, in relief']];
  const back = (s) => s === 'Returning' || s === 'Eligible by class';
  draw('entry', (box) => {
    const GP = rowsOf('game_pit'), PA = rowsOf('pa_log'), P = rowsOf('pit_adv');
    if (!GP || !PA) { box.textContent = '—'; return; }
    const ok = (g) => (typeof seen === 'function' ? seen(g) : true);
    // per game: last inning played, first inning for each of our pitchers, and who threw last
    const final = {}, first = {}, lastP = {};
    PA.forEach((r) => {
      final[r.g] = Math.max(final[r.g] || 0, r.inn);
      if (r.side !== 'P') return;
      const k = r.g + '|' + r.player;
      if (!(k in first) || r.inn < first[k]) first[k] = r.inn;
      lastP[r.g] = r.player;
    });
    const status = {}; (P || []).forEach((p) => { status[p.player] = p.status; });
    const by = {};
    let unknown = 0;
    GP.forEach((r) => {
      if (!ok(r.g)) return;
      const a = by[r.player] = by[r.player] || { player: r.player, app: 0, start: 0, early: 0, mid: 0, setup: 0, last: 0, fin: 0, raw7: {}, raw9: {}, rel: 0 };
      a.app++;
      if (r.start) { a.start++; return; }
      a.rel++;
      const ent = first[r.g + '|' + r.player], F = final[r.g];
      if (!ent || !F) { unknown++; return; }
      const left = F - ent + 1;
      a[left >= 4 ? 'early' : left === 3 ? 'mid' : left === 2 ? 'setup' : 'last']++;
      if (lastP[r.g] === r.player) a.fin++;
      const raw = F <= 7 ? a.raw7 : F >= 9 ? a.raw9 : null; // 8-inning games fit neither length cleanly
      if (raw) { const key = ent >= (F <= 7 ? 8 : 10) ? 'x' : String(ent); raw[key] = (raw[key] || 0) + 1; }
    });
    let rows = Object.values(by);
    const len7 = Object.keys(final).filter((g) => ok(+g) && final[g] <= 7).length, len9 = Object.keys(final).filter((g) => ok(+g) && final[g] >= 9).length;
    const len8 = Object.keys(final).filter((g) => ok(+g) && final[g] === 8).length;
    // columns for this view
    let cols;
    if (V.mode === 'left') cols = BUCKETS.map(([k, t, sub]) => ({ k, t, sub, get: (a) => a[k] }));
    else {
      const n = V.len === '7' ? 7 : 9, raw = V.len === '7' ? 'raw7' : 'raw9';
      cols = [{ k: 'start', t: 'Started', get: (a) => a.start }]
        .concat(Array.from({ length: n - 1 }, (_, i) => ({ k: 'i' + (i + 2), t: ordInn(i + 2), get: (a) => a[raw][String(i + 2)] || 0 })))
        .concat([{ k: 'ix', t: 'Extras', get: (a) => a[raw].x || 0 }]);
      rows = rows.filter((a) => a.start || cols.slice(1).some((c) => c.get(a)));
    }
    const sortKey = V.sort;
    rows.sort((a, b) => sortKey === 'player' ? a.player.localeCompare(b.player)
      : sortKey === 'app' ? b.app - a.app || b.rel - a.rel
      : ((cols.find((c) => c.k === sortKey) || cols[0]).get(b) - (cols.find((c) => c.k === sortKey) || cols[0]).get(a)) || b.app - a.app);
    const max = Math.max(1, ...rows.flatMap((a) => cols.map((c) => c.get(a))));
    const seg = (key, opts) => opts.map(([v, t]) => el('button', { type: 'button', class: V[key] === v ? 'on' : '', text: t, onclick: () => { V[key] = v; if (key === 'mode' || key === 'len') V.sort = 'app'; draw('entry'); } }));
    const ctl = el('div', { class: 'en-ctl' },
      ...seg('mode', [['left', 'By innings left'], ['raw', 'By inning number']]),
      V.mode === 'raw' ? el('span', { class: 'sp' }) : null,
      ...(V.mode === 'raw' ? seg('len', [['7', '7-inning games (' + len7 + ')'], ['9', '9-inning games (' + len9 + ')']]) : []));
    const th = (k, t, sub) => el('th', { class: k === 'player' ? 'pl' : '', title: sub || null, 'aria-sort': V.sort === k ? 'descending' : null },
      el('button', { type: 'button', onclick: () => { V.sort = k; draw('entry'); } }, t + (V.sort === k ? ' ↓' : '')), sub ? el('div', { style: 'font-weight:400;text-transform:none;letter-spacing:0;font-size:10.5px;color:#8E9AB8', text: sub }) : null);
    const table = el('table', { class: 'en-grid' },
      el('thead', {}, el('tr', {}, th('player', 'Pitcher'), th('app', 'APP'), ...cols.map((c) => th(c.k, c.t, c.sub)))),
      el('tbody', {}, ...rows.map((a) => {
        const s = status[a.player];
        return el('tr', {},
          el('td', { class: 'pl', title: s || null, onclick: () => { view.player = a.player; show('players'); try { dash.setLink(pid('players')); } catch (e) {} draw('plist'); draw('pcard'); } },
            el('span', { class: 'dot ' + (s ? (back(s) ? 'ok' : 'no') : '') }), a.player),
          el('td', { class: 'tot', text: a.app }),
          ...cols.map((c) => { const v = c.get(a); const td = el('td', { class: v ? (c.k === 'start' ? 'st' : 'c') : 'z', text: v || '·' }); if (v) { const al = 0.18 + 0.82 * (v / max); td.style.setProperty('--a', al.toFixed(2)); if (c.k !== 'start' && al > 0.6) td.style.setProperty('--fg', '#1A1A1A'); } return td; }));
      })));
    const notes = [];
    if (V.mode === 'raw') notes.push('Only games that went 7 innings or fewer (' + len7 + ') or 9 or more (' + len9 + ') are shown here' + (len8 ? '; ' + len8 + ' game' + (len8 === 1 ? '' : 's') + ' that went 8 innings fit neither and are left out of this view' : '') + '. Extras counts entries after the 7th or 9th.');
    if (unknown) notes.push(unknown + ' relief outing' + (unknown === 1 ? ' has' : 's have') + ' no play-by-play, so ' + (unknown === 1 ? 'it isn\'t' : 'they aren\'t') + ' placed.');
    notes.push('Green dot: can return in 2027. Red: listed senior or not on the 2027 roster. Click a name for his card.');
    box.replaceChildren(ctl, el('div', { class: 'md-scroll' }, table), el('p', { class: 'en-note', text: notes.join(' ') }));
  });
})();

/* ---------- 5. How much of each partial stat we have ----------
   A meter under each Partial section: the share and the raw volume (e.g. 71% · 1,920 of 2,690 PA).
   The left/right tables keep the "hand not found" row and show what share of PAs the hand is known
   for, with a warning when the unknowns could swing the split. */
(function () {
  if (typeof draw !== 'function' || typeof rowsOf !== 'function') return;
  const el = (t, a = {}, ...kids) => {
    const e = document.createElement(t);
    for (const [k, v] of Object.entries(a)) {
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (v != null && v !== false) e.setAttribute(k, v);
    }
    kids.flat().forEach((k) => { if (k != null && k !== false) e.append(k); });
    return e;
  };
  document.head.appendChild(el('style', { text: `
.tx-cov{display:flex;flex-wrap:wrap;gap:8px 18px;margin:2px 0 10px}
.tx-cov:empty{display:none}
.tx-m{flex:1 1 15rem;min-width:0;background:rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.1);border-radius:6px;padding:7px 10px}
.tx-m .top{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.tx-m .pct{font-family:var(--serif);font-size:22px;font-weight:700;line-height:1;color:#fff}
.tx-m .lab{font-size:12.5px;font-weight:700;color:#DDE4F3}
.tx-m .vol{font-size:12.5px;color:#AEB9D3;margin-left:auto;font-variant-numeric:tabular-nums}
.tx-m .bar{display:flex;height:8px;border-radius:4px;overflow:hidden;background:rgba(255,255,255,.1);margin-top:6px}
.tx-m .bar i{display:block;height:100%}
.tx-m .bar i.k{background:#54C882}
.tx-m .bar i.l{background:#7FA8FF}
.tx-m .bar i.r{background:#FFD54A}
.tx-m .bar i.u{background:rgba(255,110,110,.75)}
.tx-m.lo .pct{color:#FF9B9B}
.tx-m.mid .pct{color:#FFE7A0}
.tx-m .key{display:flex;gap:12px;flex-wrap:wrap;margin-top:5px;font-size:11.5px;color:#C9D4EE}
.tx-m .key span::before{content:'';display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px;vertical-align:0;background:var(--c)}
.tx-warn{flex-basis:100%;font-size:12.5px;line-height:1.4;color:#FFD0D0;background:rgba(231,19,26,.14);border:1px solid rgba(255,110,110,.4);border-radius:6px;padding:6px 10px}
.tx-ok{flex-basis:100%;font-size:12px;color:#AEB9D3}
`}));
  const fmt = (n) => Number(n).toLocaleString('en-US');
  const meter = (label, have, total, unit) => {
    const pct = total ? Math.round((100 * have) / total) : 0;
    const m = el('div', { class: 'tx-m ' + (pct < 50 ? 'lo' : pct < 80 ? 'mid' : '') },
      el('div', { class: 'top' }, el('span', { class: 'pct', text: total ? pct + '%' : '—' }), el('span', { class: 'lab', text: label }),
        el('span', { class: 'vol', text: fmt(have) + ' of ' + fmt(total) + ' ' + unit })),
      el('div', { class: 'bar' }, el('i', { class: 'k', style: 'width:' + pct + '%' })));
    return m;
  };
  const NOBIP = new Set(['BB', 'HBP', 'K', 'CI', 'INT']);
  draw('covstrip', (box) => {
    const pa = rowsOf('pa_log'), gp = rowsOf('game_pit');
    if (!pa || !gp) { box.replaceChildren(); return; }
    const ok = (g) => (typeof seen === 'function' ? seen(g) : true);
    const P = (side) => pa.filter((r) => r.side === side && ok(r.g));
    const k = box.dataset.kind, out = [];
    if (k === 'hpitch' || k === 'ppitch') {
      const rs = P(k === 'hpitch' ? 'H' : 'P');
      out.push(meter('have pitch-by-pitch data', rs.filter((r) => r.t).length, rs.length, 'plate appearances'));
      if (k === 'hpitch') { const bip = rs.filter((r) => !NOBIP.has(r.res)); out.push(meter('have a direction', bip.filter((r) => r.z).length, bip.length, 'balls in play')); }
    } else if (k === 'spray') {
      const bip = P('H').filter((r) => !NOBIP.has(r.res));
      out.push(meter('of balls in play have a location (whole team)', bip.filter((r) => r.z).length, bip.length, 'balls in play'));
    } else if (k === 'count') {
      const h = P('H'), p = P('P');
      out.push(meter('hitters: count known', h.filter((r) => r.t).length, h.length, 'PA'), meter('pitchers: count known', p.filter((r) => r.t).length, p.length, 'PA'));
    } else if (k === 'pcount') {
      const l = gp.filter((r) => ok(r.g));
      out.push(meter('of outings have a pitch count', l.filter((r) => r.np !== null && r.np !== undefined).length, l.length, 'outings'));
    }
    box.replaceChildren(...out);
  });

  // Left/right: known-hand meter per selected player, L / R / unknown rows, and a warning when unknowns could swing it
  const lrDraw = (side, key) => (tb) => {
    const o = typeof lrSum === 'function' ? lrSum(side, state[key]) : null;
    const meterBox = tb.closest('.md-splitbox') && tb.closest('.md-splitbox').querySelector('.tx-cov[data-lr]');
    if (!o) { tb.replaceChildren(); if (meterBox) meterBox.replaceChildren(); return; }
    const L = o.L.pa, R = o.R.pa, U = o.U.pa, T = L + R + U;
    fill(tb, [lrRow(LRLAB[side][0], o.L), lrRow(LRLAB[side][1], o.R), lrRow(LRLAB[side][2], o.U)].filter((r) => r.pa > 0), SPLITCOLS, 'split');
    if (!meterBox) return;
    const pct = T ? Math.round((100 * (L + R)) / T) : 0;
    const w = (n) => (T ? (100 * n) / T : 0).toFixed(1) + '%';
    const lefty = side === 'H' ? 'left-handed pitchers' : 'left-handed batters';
    const m = el('div', { class: 'tx-m ' + (pct < 50 ? 'lo' : pct < 85 ? 'mid' : '') },
      el('div', { class: 'top' }, el('span', { class: 'pct', text: T ? pct + '%' : '—' }), el('span', { class: 'lab', text: 'hand known' }),
        el('span', { class: 'vol', text: fmt(L + R) + ' of ' + fmt(T) + ' PA' })),
      el('div', { class: 'bar' }, el('i', { class: 'l', style: 'width:' + w(L) }), el('i', { class: 'r', style: 'width:' + w(R) }), el('i', { class: 'u', style: 'width:' + w(U) })),
      el('div', { class: 'key' }, el('span', { style: '--c:#7FA8FF', text: 'vs left ' + fmt(L) }), el('span', { style: '--c:#FFD54A', text: 'vs right ' + fmt(R) }), el('span', { style: '--c:rgba(255,110,110,.75)', text: 'unknown ' + fmt(U) })));
    const notes = [m];
    if (U && U >= L) notes.push(el('div', { class: 'tx-warn', text: 'Not reliable yet: ' + fmt(U) + ' PA with an unknown hand vs ' + fmt(L) + ' PA known to be against ' + lefty + '. If the unknowns lean either way they could flip the vs-left line, so treat it as a rough read.' }));
    else if (U && U >= 0.5 * L) notes.push(el('div', { class: 'tx-warn', text: 'Use with care: ' + fmt(U) + ' unknown-hand PA is more than half the ' + fmt(L) + ' PA against ' + lefty + '.' }));
    else if (L && L < 20) notes.push(el('div', { class: 'tx-ok', text: 'Small sample: only ' + fmt(L) + ' PA against ' + lefty + '.' }));
    meterBox.replaceChildren(...notes);
  };
  draw('splits_hl', lrDraw('H', 'shl'));
  draw('splits_pl', lrDraw('P', 'spl'));
})();
