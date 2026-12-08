/* Organize: makes the site easier to move around without changing any data.
   1. Team pages: the 11 tabs sit under 4 headings (Team, 2027, Players, Scouting);
      Gaps and sources moves to a link at the bottom of each team page.
   2. WHAC home: three views (2026 season, 2027 field, Recruiting) instead of one long scroll.
      The team logo grid and the notes stay on every view.
   3. Long tables show their first 10 rows with a "Show all" button.
   4. Any section can be folded by clicking its title; the choice is remembered on that device.
   Runs after the page script and shares its scope (show, cur, draw...). */
(function () {
  const root = document.querySelector('.md');
  if (!root) return;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const el = (t, a = {}, ...kids) => {
    const e = document.createElement(t);
    for (const [k, v] of Object.entries(a)) {
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v != null) e.setAttribute(k, v);
    }
    kids.flat().forEach((k) => { if (k != null && k !== false) e.append(k); });
    return e;
  };
  const debounce = (fn, ms) => { let t = null; return () => { clearTimeout(t); t = setTimeout(fn, ms); }; };

  const CSS = `
.og-nav{position:sticky;top:0;z-index:30;background:#08122A;border-bottom:3px solid var(--gold);box-shadow:0 6px 12px rgba(0,0,0,.35)}
.og-nav .md-tabs{border-bottom:0;padding-top:0;background:transparent}
.og-groups{display:flex;gap:4px;padding:6px 4px 4px;overflow-x:auto;scrollbar-width:none}
.og-groups::-webkit-scrollbar{display:none}
.og-group{appearance:none;cursor:pointer;flex:0 0 auto;border:1px solid rgba(255,255,255,.22);background:transparent;color:#fff;font-family:var(--serif);font-weight:700;font-size:var(--cds-font-size-body);letter-spacing:.02em;padding:7px 16px;border-radius:4px}
.og-group:hover{background:rgba(255,255,255,.08)}
.og-group.on{background:var(--gold);border-color:var(--gold);color:var(--on-gold,#fff)}
.og-nav .md-tab.og-out{display:none!important}
.og-nav .md-tab{font-size:var(--cds-font-size-caption);padding:6px 12px;border-radius:3px}
.md.whac-on .og-nav,.md.whac-on .og-foot{display:none!important}
.og-foot{display:flex;justify-content:center;margin:18px 0 8px}
.og-foot button{appearance:none;cursor:pointer;background:transparent;border:1px solid rgba(255,255,255,.25);color:var(--m-lab,#C9D4EE);font-family:var(--serif);font-weight:700;font-size:var(--cds-font-size-caption);padding:8px 14px;border-radius:4px}
.og-foot button:hover{background:rgba(255,255,255,.08)}
.og-wviews{display:flex;gap:4px;flex-wrap:wrap;width:100%;padding-bottom:6px;margin-bottom:2px;border-bottom:1px solid rgba(255,255,255,.18)}
.md-wnav .og-wview{appearance:none;cursor:pointer;background:transparent;color:#fff;border:1px solid rgba(255,255,255,.35);padding:7px 16px;font-family:var(--serif);font-size:var(--cds-font-size-body);font-weight:700;border-radius:4px}
.md-wnav .og-wview:hover{background:rgba(255,255,255,.08)}
.md-wnav .og-wview.on{background:#E7131A;border-color:#E7131A}
#whac .og-off{display:none!important}
.md-wnav button.og-off{display:none!important}
.md-table.og-trunc tbody tr.og-cut{display:none}
.og-more{appearance:none;cursor:pointer;display:block;margin:6px 0 0;background:transparent;border:1px dashed rgba(255,255,255,.3);color:var(--m-lab,#C9D4EE);font-family:inherit;font-weight:700;font-size:13px;padding:6px 12px;border-radius:4px}
.og-more:hover{background:rgba(255,255,255,.08)}
.md-card>.md-h.og-fold{cursor:pointer;user-select:none;display:flex;align-items:center;gap:8px}
.md-card>.md-h.og-fold::after{content:'';margin-left:auto;width:8px;height:8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);opacity:.6;flex:0 0 auto;transition:transform .15s}
.md-card.og-shut>.md-h.og-fold::after{transform:rotate(-45deg)}
.md-card.og-shut>*:not(.md-h){display:none!important}
.md-card.og-shut>.md-h{margin-bottom:0;border-bottom:0;padding-bottom:0}
html.phone .og-nav .md-tabs{position:static;box-shadow:none}
html.phone #filter-bar{position:static!important}
html .md.mod #filter-bar{background:var(--m-th,#08122A)!important;box-shadow:0 6px 10px rgba(0,0,0,.35)}
.og-wsecs{display:flex;flex-wrap:wrap;gap:6px;width:100%}
html.phone .og-wsecs{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}
html.phone .og-wsecs::-webkit-scrollbar{display:none}
html.phone .og-wsecs>button{flex:0 0 auto;white-space:nowrap}
html.phone .md-wnav .og-wviews{flex-wrap:nowrap}
html.phone .og-group{font-size:14px;padding:9px 14px;min-height:40px}
html.phone .md-wnav .og-wview{font-size:14px;padding:8px 12px;flex:1 1 auto}
/* logos sit on the dark background, no white boxes; a soft light edge keeps dark logos readable */
.md .md-logo,.md .md-wlogo{background:transparent!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important}
.md .r3-tlogo,.md .w2-logo,#w-leaders img,.md .r3-chip.on img{background:transparent!important;box-shadow:none!important}
.md .md-logo,.md .md-wlogo,.md-wteam img,.og-cap .lg,.md .r3-tlogo,.md .w2-logo img,#w-leaders img{filter:drop-shadow(0 0 1px rgba(255,255,255,.85)) drop-shadow(0 0 6px rgba(255,255,255,.22))}
/* The 10 teams for 2027 */
.md-wcaps:has(.og-caps){display:block!important}
.og-caps-ctl{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 10px;font-size:13px;color:var(--m-muted,#AEB9D3)}
.og-caps-ctl select{font:inherit;font-weight:700;color:#EEF2FA;background:#0B1430;border:1px solid rgba(255,255,255,.25);border-radius:4px;padding:5px 8px}
.og-caps{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,24rem),1fr));gap:12px}
.og-cap{position:relative;border-radius:10px;overflow:hidden;border:1px solid rgba(255,255,255,.10);border-top:4px solid var(--tc);background:linear-gradient(160deg,color-mix(in srgb,var(--tc) 55%,#0B1430) 0%,#0B1430 62%);padding:12px 14px 10px;display:flex;flex-direction:column;gap:10px;min-width:0;color:#EEF2FA}
.og-cap .top{display:flex;gap:12px;align-items:center}
.og-cap .lg{width:52px;height:44px;object-fit:contain;flex:0 0 52px}
.og-cap .nm{appearance:none;background:none;border:0;padding:0;cursor:pointer;color:#fff;font-family:var(--serif);font-weight:700;font-size:19px;text-align:left;line-height:1.15}
.og-cap .nm:hover{text-decoration:underline}
.og-cap .sub{font-size:13px;color:#C9D4EE;margin-top:2px}
.og-cap .pl{margin-left:auto;text-align:right;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#C9D4EE;line-height:1.2}
.og-cap .pl b{display:block;text-transform:none;font-size:22px;letter-spacing:0;color:#fff;font-family:var(--serif)}
.og-cap .bars{display:grid;grid-template-columns:1fr 1fr;gap:8px 14px}
.og-cap .bar span{display:flex;justify-content:space-between;font-size:12px;color:#C9D4EE}
.og-cap .bar span b{color:#fff;font-size:14px}
.og-cap .bar i{display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.12);margin-top:3px;overflow:hidden}
.og-cap .bar i::before{content:'';display:block;height:100%;width:var(--w);background:#FFD54A;border-radius:3px}
.og-cap .tags{display:flex;flex-wrap:wrap;gap:6px}
.og-cap .tag{font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:999px;border:1px solid rgba(255,255,255,.22);color:#C9D4EE;white-space:nowrap}
.og-cap .tag.yes{background:rgba(46,160,90,.22);border-color:rgba(84,200,130,.55);color:#BFF0D0}
.og-cap .tag.part{background:rgba(255,213,74,.14);border-color:rgba(255,213,74,.5);color:#FFE7A0}
.og-cap .tag.new{background:rgba(120,160,255,.16);border-color:rgba(140,175,255,.5);color:#D3E0FF}
.og-cap dl{margin:0;display:grid;grid-template-columns:6.2rem minmax(0,1fr);gap:5px 10px;font-size:13.5px;line-height:1.4}
.og-cap dt{color:#AEB9D3;font-size:12px;font-weight:700;padding-top:1px}
.og-cap dd{margin:0}
.og-cap details{font-size:13px;border-top:1px solid rgba(255,255,255,.12);padding-top:6px}
.og-cap summary{cursor:pointer;color:#C9D4EE;font-weight:700;font-size:12.5px}
.og-cap details p{margin:6px 0 0;line-height:1.45}
.og-cap details p b{color:#AEB9D3;font-size:12px}
html.phone .og-cap dl{grid-template-columns:minmax(0,1fr)}
html.phone .og-cap dt{padding-top:4px}
@media print{.og-more,.og-foot{display:none!important}.md-table.og-trunc tbody tr.og-cut{display:table-row}}`;
  document.head.appendChild(el('style', { text: CSS }));

  /* ---------- 1. Team page tabs under four headings ---------- */
  const GROUPS = [
    ['Team', ['overview', 'season', 'staff']],
    ['2027', ['outlook', 'recruiting']],
    ['Players', ['players', 'hitters', 'pitchers']],
    ['Scouting', ['tendencies', 'cleary-tab', 'matchups']],
  ];
  const tabRow = root.querySelector('.md-tabs');
  if (tabRow) {
    const btn = (id) => tabRow.querySelector('.md-tab[data-tab="' + id + '"]');
    // put the tab buttons in group order
    GROUPS.forEach(([, ids]) => ids.forEach((id) => { const b = btn(id); if (b) tabRow.append(b); }));
    const gaps = btn('gaps');
    if (gaps) { tabRow.append(gaps); }
    const nav = el('div', { class: 'og-nav' });
    tabRow.before(nav);
    const groupRow = el('div', { class: 'og-groups', role: 'tablist', 'aria-label': 'Section groups' });
    nav.append(groupRow, tabRow);
    const groupOf = (id) => (GROUPS.find(([, ids]) => ids.includes(id)) || [null])[0];
    const gbtns = GROUPS.map(([name, ids]) => el('button', {
      class: 'og-group', type: 'button', role: 'tab', text: name,
      onclick: () => {
        const now = (tabRow.querySelector('.md-tab.on') || {}).dataset;
        if (now && groupOf(now.tab) === name) return;
        const first = ids.map(btn).find((b) => b && !b.hidden);
        if (first) first.click();
      },
    }));
    groupRow.append(...gbtns);
    const sync = () => {
      const on = tabRow.querySelector('.md-tab.on');
      const id = on ? on.dataset.tab : 'overview';
      const g = groupOf(id);
      gbtns.forEach((b) => { const yes = b.textContent === g; b.classList.toggle('on', yes); b.setAttribute('aria-selected', String(yes)); });
      tabRow.querySelectorAll('.md-tab').forEach((t) => {
        const tg = groupOf(t.dataset.tab);
        t.classList.toggle('og-out', tg ? tg !== g : t.dataset.tab !== id);
      });
    };
    new MutationObserver(sync).observe(tabRow, { attributes: true, subtree: true, attributeFilter: ['class'] });
    sync();
    // the game filter bar sticks just under the section bar instead of behind it
    const fb = document.getElementById('filter-bar');
    const place = () => { if (fb) fb.style.top = nav.offsetHeight + 'px'; };
    place();
    window.addEventListener('resize', debounce(place, 150));

    // Gaps and sources: a link at the bottom of each team page
    if (gaps) {
      const foot = el('div', { class: 'og-foot' }, el('button', {
        type: 'button', text: 'Gaps and sources for this team',
        onclick: () => { gaps.click(); if (nav.scrollIntoView) nav.scrollIntoView({ block: 'start' }); },
      }));
      const pages = [...root.querySelectorAll('.md-page')];
      (pages[pages.length - 1] || tabRow).after(foot);
    }
    // a new heading or tab should land at the top of its content
    root.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('.og-nav .md-tab, .og-nav .og-group');
      if (!b) return;
      if (nav.getBoundingClientRect().top <= 1) window.scrollTo({ top: Math.max(0, nav.offsetTop - 2) });
    });
  }

  /* ---------- 2. WHAC home in three views ---------- */
  const W = document.getElementById('whac');
  const VIEWS = [
    ['season', '2026 season', ['w-tiles', 'w-stand', 'w-leaders', 'w-field', 'w-post', 'w-cmp', 'w-vs', 'w-pyth', 'w-close', 'w-hon']],
    ['field', '2027 field', ['w-caps', 'w-retbar', 'w-ret', 'w-ser', 'w-cal', 'w-watch', 'w-new']],
    ['recruit', 'Recruiting', ['w-rmap', 'w-rfoot', 'w-rhs', 'w-rcoll']],
  ];
  const ALWAYS = new Set(['w-teams', 'w-nonconf', 'w-meth']);
  const VKEY = 'whac-home-view';
  let view = VIEWS.some(([k]) => k === store.get(VKEY)) ? store.get(VKEY) : 'season';
  const idOf = (c) => c.id || (c.classList && (c.classList.contains('r3-tiles') || c.classList.contains('md-tiles')) ? 'w-tiles' : '');
  const applyW = () => {
    if (!W) return;
    const navEl = W.querySelector('.md-wnav');
    const want = new Set(VIEWS.find(([k]) => k === view)[2]);
    // team logo grid first, then the 2026 highlight tiles
    const grid = document.getElementById('w-teams'), tiles = W.querySelector(':scope > .r3-tiles, :scope > .md-tiles');
    if (grid && tiles && (tiles.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING)) grid.after(tiles);
    // non-conference opponents sit right under the WHAC team grid
    const nc = document.getElementById('w-nonconf');
    if (grid && nc && grid.nextElementSibling !== nc) grid.after(nc);
    [...W.children].forEach((c) => {
      const id = idOf(c);
      if (!id || ALWAYS.has(id)) return;
      if (!/^w-/.test(id)) return;
      c.classList.toggle('og-off', !want.has(id));
    });
    if (!navEl) return;
    let bar = navEl.querySelector('.og-wviews');
    if (!bar) {
      bar = el('div', { class: 'og-wviews', role: 'tablist', 'aria-label': 'WHAC views' },
        ...VIEWS.map(([k, label]) => el('button', {
          type: 'button', class: 'og-wview', role: 'tab', 'data-view': k, text: label,
          onclick: () => {
            if (view === k) return;
            view = k; store.set(VKEY, k); applyW();
            const top = W.querySelector('.md-wnav');
            if (top && top.getBoundingClientRect().top <= 1) window.scrollTo({ top: Math.max(0, top.offsetTop - 2) });
          },
        })));
      navEl.prepend(bar);
    }
    // section jump buttons sit in their own row (one swipeable line on phones)
    // (only once the recruiting script has added its buttons, since it places them next to Notes)
    if (navEl.querySelector('[data-wgo="w-rmap"]')) {
      let secs = navEl.querySelector('.og-wsecs');
      if (!secs) { secs = el('div', { class: 'og-wsecs' }); bar.after(secs); }
      const loose = [...navEl.children].filter((c) => c.matches && c.matches('button[data-wgo]'));
      if (loose.length) secs.append(...loose);
    }
    bar.querySelectorAll('.og-wview').forEach((b) => { const on = b.dataset.view === view; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
    navEl.querySelectorAll('button[data-wgo]').forEach((b) => { const id = b.dataset.wgo; b.classList.toggle('og-off', !(ALWAYS.has(id) || want.has(id))); });
    // keep the recruiting filter bar just under the section bar
    W.querySelectorAll('.r3-bar').forEach((r) => { r.style.top = navEl.offsetHeight + 'px'; });
  };
  if (W) {
    const again = debounce(applyW, 60);
    new MutationObserver(again).observe(W, { childList: true });
    // the section bar is rebuilt by later scripts; put the view buttons back when that happens
    const watchNav = () => { const n = W.querySelector('.md-wnav'); if (n && !n.__og) { n.__og = 1; new MutationObserver(again).observe(n, { childList: true }); } };
    watchNav();
    new MutationObserver(watchNav).observe(W, { childList: true });
    window.addEventListener('resize', debounce(applyW, 150));
    applyW();
  }

  /* ---------- 3. Long tables: first 10 rows, then Show all ---------- */
  const LIMIT = 25, OVER = 60; // only the very long tables (matchups) get cut
  const trimTables = () => {
    root.querySelectorAll('table.md-table').forEach((t) => {
      if (t.closest('#st-print')) return;
      const tb = t.tBodies[0];
      const rows = tb ? [...tb.rows] : [];
      const holder = t.closest('.md-scroll') || t;
      let more = holder.nextElementSibling && holder.nextElementSibling.classList.contains('og-more') ? holder.nextElementSibling : null;
      if (rows.length <= OVER) {
        t.classList.remove('og-trunc');
        rows.forEach((r) => r.classList.remove('og-cut'));
        if (more && !more.hidden) more.hidden = true;
        return;
      }
      const all = t.dataset.ogAll === '1';
      t.classList.toggle('og-trunc', !all);
      rows.forEach((r, i) => r.classList.toggle('og-cut', i >= LIMIT));
      if (!more) {
        more = el('button', { type: 'button', class: 'og-more' });
        more.addEventListener('click', () => {
          const open = t.dataset.ogAll === '1';
          t.dataset.ogAll = open ? '0' : '1';
          trimTables();
          if (open) { const r = holder.getBoundingClientRect(); if (r.top < 0) holder.scrollIntoView({ block: 'start' }); }
        });
        holder.after(more);
      }
      if (more.hidden) more.hidden = false;
      const label = all ? 'Show first ' + LIMIT + ' only' : 'Show all ' + rows.length + ' rows';
      if (more.textContent !== label) more.textContent = label;
    });
  };

  /* ---------- 4. Fold any section by clicking its title ---------- */
  const FKEY = 'whac-folded';
  const DEFAULT_SHUT = ['w-meth', 'outlets'];
  let folded;
  try { folded = JSON.parse(store.get(FKEY) || 'null'); } catch (e) { folded = null; }
  if (!folded || typeof folded !== 'object') folded = {};
  // on the WHAC home, sections built around a table start closed (the team grid stays open)
  const tableCard = (c) => !!(c.closest('#whac') && c.id !== 'w-teams' && c.id !== 'w-cmp' && c.querySelector('table') && !c.querySelector('svg, [class*="chart"]'));
  const isShut = (id, c) => (id in folded ? folded[id] : DEFAULT_SHUT.includes(id) || tableCard(c));
  const foldCards = () => {
    root.querySelectorAll('.md-card').forEach((c) => {
      const h = c.firstElementChild;
      if (!h || !h.classList.contains('md-h')) return;
      if (h.classList.contains('og-fold')) {
        // a section whose table was drawn after we first saw it: close it now if the user hasn't chosen
        if (!c.dataset.ogDef && c.id && !(c.id in folded) && tableCard(c)) { c.dataset.ogDef = '1'; c.classList.add('og-shut'); h.setAttribute('aria-expanded', 'false'); }
        return;
      }
      h.classList.add('og-fold');
      h.setAttribute('role', 'button');
      h.setAttribute('tabindex', '0');
      const key = c.id || '';
      if (key && isShut(key, c)) { c.classList.add('og-shut'); c.dataset.ogDef = '1'; }
      h.setAttribute('aria-expanded', String(!c.classList.contains('og-shut')));
      const toggle = () => {
        const shut = c.classList.toggle('og-shut');
        h.setAttribute('aria-expanded', String(!shut));
        if (key) { folded[key] = shut; store.set(FKEY, JSON.stringify(folded)); }
      };
      h.addEventListener('click', toggle);
      h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    });
  };


  /* ---------- 5. The 10 teams for 2027: compact team cards ---------- */
  let capSort = 'place';
  const pct = (v) => { const n = parseFloat(String(v || '').replace('%', '')); return Number.isFinite(n) ? n : -1; };
  const head = (txt) => String(txt || '').split(':')[0].trim();
  const rest = (txt) => { const t = String(txt || ''); const i = t.indexOf(':'); return i > 0 ? t.slice(i + 1).trim() : t; };
  const ord = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
  if (typeof draw === 'function') draw('w_caps', (box) => {
    const rows = (typeof rowsOf === 'function' && rowsOf('w_teams')) || [];
    const info = {}; ((rowsOf('w_teaminfo') || [])).forEach((r) => { info[r.tid] = r; info[r.team] = r; });
    const small = {}; ((rowsOf('w_logos') || [])).forEach((r) => { small[r.id] = r.src; });
    const logoOf = (r) => {
      const T = (typeof TEAMS !== 'undefined') && TEAMS.find((x) => x.id === r.tid);
      if (T) { const d = dash.data(T.p + 'ui'); if (d && d.status === 'ok') { const lg = (d.data.find((x) => x.id === 'logo') || {}).detail; if (lg) return lg; } }
      const I = info[r.tid] || info[r.team]; return I ? small[I.logo] : '';
    };
    const sorted = rows.slice().sort((a, b) => capSort === 'pa' ? pct(b.pa_back) - pct(a.pa_back)
      : capSort === 'ip' ? pct(b.ip_back) - pct(a.ip_back) : capSort === 'name' ? a.team.localeCompare(b.team) : (a.place || 99) - (b.place || 99));
    const sel = el('select', { 'aria-label': 'Sort the teams', onchange: (e) => { capSort = e.target.value; draw('w_caps'); } },
      ...[['place', '2026 WHAC finish'], ['pa', 'Plate appearances that can return'], ['ip', 'Innings that can return'], ['name', 'Team name']]
        .map(([v, t]) => { const o = el('option', { value: v, text: t }); if (v === capSort) o.selected = true; return o; }));
    const card = (r) => {
      const I = info[r.tid] || info[r.team] || {};
      const lg = logoOf(r);
      const rosterPosted = /^posted/i.test(r.basis || '');
      const sh = head(r.sched27); const shTag = /^not/i.test(sh) ? ['Schedule not posted', ''] : /^part/i.test(sh) ? ['Schedule partly posted', 'part'] : ['Schedule posted', 'yes'];
      const st = head(r.staff); const stTag = /^changed/i.test(st) ? ['Staff changed', 'new'] : ['No staff change', ''];
      const bar = (label, v) => el('div', { class: 'bar' }, el('span', {}, label, el('b', { text: v || '—' })), (() => { const i = el('i'); i.style.setProperty('--w', Math.max(0, pct(v)) + '%'); return i; })());
      const row = (k, v) => v ? [el('dt', { text: k }), el('dd', { text: v })] : [];
      const c = el('article', { class: 'og-cap' });
      c.style.setProperty('--tc', I.color || '#223C81');
      c.append(
        el('div', { class: 'top' },
          lg ? el('img', { class: 'lg', src: lg, alt: '' }) : null,
          el('div', {}, el('button', { type: 'button', class: 'nm md-wlink', 'data-tid': r.tid, title: 'Open the ' + r.team + ' page', text: r.team }),
            el('div', { class: 'sub', text: '2026: ' + r.record + ' overall · ' + r.conf + ' WHAC' })),
          r.place ? el('div', { class: 'pl' }, 'WHAC finish', el('b', { text: ord(r.place) })) : null),
        el('div', { class: 'bars' }, bar('Plate appearances back', r.pa_back), bar('Innings back', r.ip_back)),
        el('div', { class: 'tags' },
          el('span', { class: 'tag ' + (rosterPosted ? 'yes' : ''), text: rosterPosted ? '2027 roster posted' : 'No 2027 roster yet' }),
          el('span', { class: 'tag ' + shTag[1], text: shTag[0] }),
          el('span', { class: 'tag ' + stTag[1], text: stTag[0] })),
        el('dl', {}, ...row('Head coach', String(r.coach || '').replace(/, head coach$/i, '')), ...row('Top bats back', r.top_bat), ...row('Top arms back', r.top_arm), ...row('Leaving', r.gone)),
        el('details', {}, el('summary', { text: 'Postseason, staff and schedule details' }),
          el('p', {}, el('b', { text: 'Postseason 2026: ' }), r.post || '—'),
          el('p', {}, el('b', { text: 'Staff: ' }), rest(r.staff) || '—'),
          el('p', {}, el('b', { text: '2027 schedule: ' }), rest(r.sched27) || '—'),
          el('p', {}, el('b', { text: 'Who counts as back: ' }), rosterPosted ? 'players on the posted 2027 roster.' : 'by class, since no 2027 roster is posted.')));
      return c;
    };
    box.replaceChildren(el('div', { class: 'og-caps-ctl' }, 'Sort by', sel), el('div', { class: 'og-caps' }, ...sorted.map(card)));
  });

  // run soon after changes settle, but never wait longer than half a second
  let tTimer = null, tFirst = 0;
  const tidyNow = () => { clearTimeout(tTimer); tTimer = null; tFirst = 0; trimTables(); foldCards(); };
  const tidy = () => {
    const now = Date.now();
    if (!tFirst) tFirst = now;
    clearTimeout(tTimer);
    tTimer = now - tFirst > 500 ? (tidyNow(), null) : setTimeout(tidyNow, 120);
  };
  new MutationObserver(tidy).observe(root, { childList: true, subtree: true });
  tidy();
})();
