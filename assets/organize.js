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
.og-wsecs{display:flex;flex-wrap:wrap;gap:6px;width:100%}
html.phone .og-wsecs{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}
html.phone .og-wsecs::-webkit-scrollbar{display:none}
html.phone .og-wsecs>button{flex:0 0 auto;white-space:nowrap}
html.phone .md-wnav .og-wviews{flex-wrap:nowrap}
html.phone .og-group{font-size:14px;padding:9px 14px;min-height:40px}
html.phone .md-wnav .og-wview{font-size:14px;padding:8px 12px;flex:1 1 auto}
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
    ['season', '2026 season', ['w-tiles', 'w-stand', 'w-leaders', 'w-field', 'w-post', 'w-h2h', 'w-cmp', 'w-vs', 'w-pyth', 'w-close', 'w-hon']],
    ['field', '2027 field', ['w-caps', 'w-retbar', 'w-ret', 'w-ser', 'w-cal', 'w-watch']],
    ['recruit', 'Recruiting', ['w-rmap', 'w-rfoot', 'w-rhs', 'w-rcoll']],
  ];
  const ALWAYS = new Set(['w-teams', 'w-meth']);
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
  const LIMIT = 15, OVER = 25;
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
  const isShut = (id) => (id in folded ? folded[id] : DEFAULT_SHUT.includes(id));
  const foldCards = () => {
    root.querySelectorAll('.md-card').forEach((c) => {
      const h = c.firstElementChild;
      if (!h || !h.classList.contains('md-h') || h.classList.contains('og-fold')) return;
      h.classList.add('og-fold');
      h.setAttribute('role', 'button');
      h.setAttribute('tabindex', '0');
      const key = c.id || '';
      if (key && isShut(key)) c.classList.add('og-shut');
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
