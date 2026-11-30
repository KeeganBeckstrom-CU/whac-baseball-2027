// "Check for updates": opens every watched roster, schedule, staff and news page and reports which ones changed
// since the last check. Runs when Keegan taps the button on the site (GitHub Actions > Check for updates > Run workflow).
// It only reports changes; it never edits rosters or stats. Writes data/watch_check.json (shown on the site) and
// data/watch_state.json (what each page said last time). Node 20+, no packages.
import fs from 'node:fs';
import crypto from 'node:crypto';

const D = 'data/';
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(D + f, 'utf8')); } catch { return d; } };
const PREFIX = { '': 'Madonna', c_: 'Cleary', a_: 'Aquinas', cu_: 'Cornerstone', it_: 'Indiana Tech', un_: 'Northwestern Ohio',
  md_: 'Michigan-Dearborn', lt_: 'Lawrence Tech', df_: 'Defiance', rc_: 'Rochester Christian' };

// Every URL in the watch files, with the team and what it is.
const pages = new Map();
const addPage = (url, team, item) => {
  if (typeof url !== 'string' || !/^https:\/\//.test(url)) return;
  if (!pages.has(url)) pages.set(url, { url, team, item });
};
for (const [p, team] of Object.entries(PREFIX)) {
  for (const r of read(p + 'watch.json', [])) addPage(r.url, team, r.item || 'Page');
}
for (const r of read('w_watch.json', [])) {
  for (const k of ['roster', 'schedule', 'staff', 'commits']) addPage(r[k + '_url'], r.team, k === 'commits' ? 'Commits / news' : '2027 ' + k);
}

// Page text without menus, scripts, ads and dates that change on every load.
const textOf = (html) => {
  let h = html.replace(/<!--[\s\S]*?-->/g, ' ');
  const main = h.match(/<main[\s\S]*?<\/main>/i);
  if (main) h = main[0];
  h = h.replace(/<(script|style|noscript|svg|nav|header|footer|iframe|form|select)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(br|\/p|\/div|\/li|\/tr|\/h\d|\/td|\/th)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"');
  const skip = /^(©|copyright|skip to|share|tweet|print|close|menu|search|loading|advertisement|cookie)/i;
  return h.split('\n').map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 1 && !skip.test(l) && !/^\d{1,2}:\d{2}\s?(am|pm)?$/i.test(l))
    .map((l) => l.slice(0, 160));
};

const old = read('watch_state.json', {});
const state = {};
const results = [];
const now = new Date().toISOString();
for (const pg of pages.values()) {
  const row = { team: pg.team, item: pg.item, url: pg.url };
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 25000);
    const res = await fetch(pg.url, { signal: ctl.signal, redirect: 'follow',
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; WHAC-2027-site-check; +https://keeganbeckstrom-cu.github.io/whac-baseball-2027/)' } });
    clearTimeout(t);
    row.http = res.status;
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const lines = textOf(await res.text());
    const hash = crypto.createHash('sha1').update(lines.join('\n')).digest('hex').slice(0, 16);
    const prev = old[pg.url];
    state[pg.url] = { hash, lines: lines.slice(0, 400), seen: now };
    if (!prev) row.status = 'first look';
    else if (prev.hash === hash) row.status = 'same';
    else {
      row.status = 'changed';
      const before = new Set(prev.lines || []), after = new Set(lines);
      row.added = lines.filter((l) => !before.has(l)).slice(0, 6);
      row.removed = (prev.lines || []).filter((l) => !after.has(l)).slice(0, 6);
    }
  } catch (e) {
    row.status = 'could not open';
    row.error = String(e.message || e).slice(0, 80);
    if (old[pg.url]) state[pg.url] = old[pg.url];
  }
  results.push(row);
  await new Promise((r) => setTimeout(r, 800));
}

const order = { changed: 0, 'could not open': 1, 'first look': 2, same: 3 };
results.sort((a, b) => order[a.status] - order[b.status] || a.team.localeCompare(b.team));
const count = (s) => results.filter((r) => r.status === s).length;
fs.writeFileSync(D + 'watch_state.json', JSON.stringify(state));
fs.writeFileSync(D + 'watch_check.json', JSON.stringify([{ ran_at: now, pages: results.length, changed: count('changed'),
  failed: count('could not open'), first: count('first look'), results }], null, 1));
console.log(`Checked ${results.length} pages: ${count('changed')} changed, ${count('could not open')} could not open, ${count('first look')} first look.`);
for (const r of results.filter((x) => x.status === 'changed')) console.log(`CHANGED ${r.team} · ${r.item} · ${r.url}`);
