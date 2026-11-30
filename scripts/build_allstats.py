"""Build data/w_allstats.json: every team-level stat the site can work out, for the Compare stats tool.

Run from the repo root:  python3 scripts/build_allstats.py
Inputs are the per-team files already in data/ (hitters, pitchers, pa_log, schedule, line_log,
lr_split, team_totals, steal_log) plus w_compare / w_pyth / w_close / w_standings / league for the
WHAC-wide numbers. Partial stats (from play-by-play with pitch data) carry the sample they are based on.
"""
import json, os, re

D = 'data'
TEAMS = [  # site prefix, name as in w_compare
    ('', 'Madonna'), ('c_', 'Cleary'), ('a_', 'Aquinas'), ('cu_', 'Cornerstone'), ('it_', 'Indiana Tech'),
    ('un_', 'Northwestern Ohio'), ('md_', 'Michigan-Dearborn'), ('lt_', 'Lawrence Tech'), ('df_', 'Defiance'),
    ('rc_', 'Rochester Christian'),
]
ALL12 = [r['team'] for r in json.load(open(f'{D}/w_compare.json'))]
LEAGUE_COL = {'Madonna': 'madonna', 'Cleary': 'cleary', 'Aquinas': 'aquinas', 'Cornerstone': 'cornerstone',
              'Indiana Tech': 'indiana_tech', 'Northwestern Ohio': 'northwestern_ohio', 'Michigan-Dearborn': 'michigan_dearborn',
              'Lawrence Tech': 'lawrence_tech', 'Defiance': 'defiance', 'Rochester Christian': 'rochester_christian'}

def load(name):
    p = f'{D}/{name}.json'
    return json.load(open(p)) if os.path.exists(p) else None

def num(v):
    try:
        return float(str(v).replace('%', '').replace('+', ''))
    except (TypeError, ValueError):
        return None

def ip_outs(ip):
    w, _, f = str(ip or '0').partition('.')
    return int(w or 0) * 3 + int(f or 0)

def rec(txt):
    m = re.match(r'^(\d+)-(\d+)', str(txt or ''))
    return (int(m.group(1)), int(m.group(2))) if m else None

STATS = []      # {id,label,group,low,fmt,partial,note}
VALUES = {}     # team -> id -> {v, n?, of?}

def stat(sid, label, group, fmt, low=False, partial=False, note=''):
    STATS.append(dict(id=sid, label=label, group=group, fmt=fmt, low=low, partial=partial, note=note))

def put(team, sid, v, n=None, of=None, cov=None):
    """v = value; n = how many it is based on; of = the season total it comes from;
    cov = share of the season the underlying data covers (partial stats)."""
    if v is None:
        return
    x = {'v': round(v, 4)}
    if n is not None: x['n'] = n
    if of is not None: x['of'] = of
    if cov is not None: x['cov'] = round(cov, 3)
    VALUES.setdefault(team, {})[sid] = x

HITS = {'1B', '2B', '3B', 'HR'}
NOT_AB = {'BB', 'HBP', 'SF', 'SAC', 'CI', 'INT'}
NOBIP = {'BB', 'HBP', 'K', 'CI', 'INT'}

def slash(rs):
    """AVG/OBP/SLG/OPS from play-by-play rows."""
    pa = len(rs)
    h = sum(r['res'] in HITS for r in rs)
    d2 = sum(r['res'] == '2B' for r in rs); d3 = sum(r['res'] == '3B' for r in rs); hr = sum(r['res'] == 'HR' for r in rs)
    bb = sum(r['res'] == 'BB' for r in rs); hbp = sum(r['res'] == 'HBP' for r in rs); sf = sum(r['res'] == 'SF' for r in rs)
    ab = pa - sum(r['res'] in NOT_AB for r in rs)
    tb = h + d2 + 2 * d3 + 3 * hr
    od = ab + bb + hbp + sf
    avg = h / ab if ab else None; obp = (h + bb + hbp) / od if od else None; slg = tb / ab if ab else None
    return dict(pa=pa, ab=ab, avg=avg, obp=obp, slg=slg, ops=(obp + slg) if obp is not None and slg is not None else None,
                k=sum(r['res'] == 'K' for r in rs), bb=bb)

def pitches(r):
    s = r['seq']
    if r['res'] in ('K', 'BB'):
        return len(s)
    if r['res'] == 'HBP':
        return len(s) + (0 if s.endswith('H') else 1)
    return len(s) + 1

def first_pitch(r):
    """'B' ball, 'K' called strike, 'S'/'F' swing, 'X' put in play, 'H' hit by pitch."""
    if r['seq']:
        return r['seq'][0]
    return 'H' if r['res'] == 'HBP' else 'X'

def swings(r):
    s = r['seq'].count('S') + r['seq'].count('F')
    return s + (1 if r['res'] not in NOBIP else 0)

# ---------------- definitions ----------------
F3, F2, F1, PCT, INT = 'avg', '2', '1', 'pct', 'int'
# hitting, season totals
for sid, lab, fmt, low in [
    ('h_avg', 'Batting average', F3, False), ('h_obp', 'On-base percentage', F3, False), ('h_slg', 'Slugging percentage', F3, False),
    ('h_ops', 'OPS', F3, False), ('h_iso', 'Isolated power (ISO)', F3, False), ('h_babip', 'BABIP (average on balls in play)', F3, False),
    ('h_rg', 'Runs per game', F2, False), ('h_hg', 'Hits per game', F2, False), ('h_2bg', 'Doubles per game', F2, False),
    ('h_3bg', 'Triples per game', F2, False), ('h_hrg', 'Home runs per game', F2, False), ('h_rbig', 'RBI per game', F2, False),
    ('h_tbg', 'Total bases per game', F2, False), ('h_xbhp', 'Extra-base hits per hit', PCT, False),
    ('h_bbp', 'Walk rate (BB%)', PCT, False), ('h_kp', 'Strikeout rate (K%)', PCT, True), ('h_bbk', 'Walks per strikeout (BB/K)', F2, False),
    ('h_hbpg', 'Hit by pitch per game', F2, False), ('h_sbg', 'Stolen bases per game', F2, False), ('h_sbp', 'Stolen-base success rate', PCT, False),
    ('h_csg', 'Caught stealing per game', F2, True), ('h_shg', 'Sacrifice bunts per game', F2, False), ('h_sfg', 'Sacrifice flies per game', F2, False),
    ('h_gdpg', 'Grounded into double plays per game', F2, True),
]:
    stat(sid, lab, 'Hitting', fmt, low)
# pitching, season totals
for sid, lab, fmt, low in [
    ('p_era', 'ERA', F2, True), ('p_whip', 'WHIP', F2, True), ('p_baa', 'Opponent batting average', F3, True),
    ('p_h9', 'Hits allowed per 9', F2, True), ('p_bb9', 'Walks per 9', F2, True), ('p_hbp9', 'Hit batters per 9', F2, True),
    ('p_free9', 'Walks + hit batters per 9', F2, True), ('p_k9', 'Strikeouts per 9', F2, False), ('p_hr9', 'Home runs allowed per 9', F2, True),
    ('p_kp', 'Pitching strikeout rate (K%)', PCT, False), ('p_bbp', 'Pitching walk rate (BB%)', PCT, True), ('p_kbbp', 'K% minus BB%', PCT, False),
    ('p_kbb', 'Strikeouts per walk (K/BB)', F2, False), ('p_wp9', 'Wild pitches per 9', F2, True), ('p_uer', 'Unearned share of runs allowed', PCT, False),
    ('p_cg', 'Complete games', INT, False), ('p_sv', 'Saves', INT, False), ('p_ipgs', 'Innings per start', F1, False),
]:
    stat(sid, lab, 'Pitching', fmt, low)
stat('p_fip', 'FIP', 'Pitching', F2, True, note='From the stacks-up tables.')
stat('h_woba', 'wOBA', 'Hitting', F3, False, note='From the stacks-up tables.')
stat('f_fld', 'Fielding percentage', 'Fielding', F3, False)
# record and runs
for sid, lab, fmt, low in [
    ('r_wpct', 'Overall win %', F3, False), ('r_cpct', 'WHAC win %', F3, False), ('r_home', 'Home win %', F3, False),
    ('r_away', 'Road win %', F3, False), ('r_neut', 'Neutral-site win %', F3, False),
    ('r_rsg', 'Runs scored per game', F2, False), ('r_rag', 'Runs allowed per game', F2, True), ('r_diff', 'Run differential', INT, False),
    ('r_dpg', 'Run differential per game', F2, False), ('r_pyw', 'Expected wins (from runs)', F1, False), ('r_luck', 'Wins above expected', F1, False),
    ('r_one', 'One-run games win %', F3, False), ('r_big', 'Games decided by 5+ win %', F3, False), ('r_shof', 'Shutouts thrown', INT, False),
    ('r_shov', 'Times shut out', INT, True), ('r_come', 'Comeback wins', INT, False),
    ('r_1st', 'First-inning runs per game', F2, False), ('r_1sta', 'First-inning runs allowed per game', F2, True),
    ('r_late', 'Runs per game, 7th inning on', F2, False), ('r_latea', 'Runs allowed per game, 7th inning on', F2, True),
    ('r_bigi', 'Share of games with a 4+ run inning', PCT, False),
]:
    stat(sid, lab, 'Record and runs', fmt, low)
# by inning and time through the order (complete play-by-play)
for side, who in (('h', 'Hitting'), ('p', 'Opponents')):
    low = side == 'p'
    for k, lab in (('i13', 'innings 1-3'), ('i46', 'innings 4-6'), ('i7', 'innings 7 and later')):
        stat(f'{side}_avg_{k}', f'{who}: AVG, {lab}', 'By inning', F3, low)
        stat(f'{side}_ops_{k}', f'{who}: OPS, {lab}', 'By inning', F3, low)
for k, lab in (('t1', '1st time through the order'), ('t2', '2nd time through'), ('t3', '3rd time or later')):
    stat(f'p_avg_{k}', f'Opponents: AVG, {lab}', 'Times through the order', F3, True)
    stat(f'p_ops_{k}', f'Opponents: OPS, {lab}', 'Times through the order', F3, True)
stat('h_goao', 'Hitting: ground outs per air out', 'Batted balls', F2, False)
stat('p_goao', 'Pitching: ground outs per air out', 'Batted balls', F2, False)
# counts and pitch data (partial)
NOTE_P = 'Partial: only plate appearances with pitch-by-pitch data. Each team shows how many it is based on.'
for side, who, low in (('h', 'Hitting', False), ('p', 'Opponents', True)):
    stat(f'{side}_fp_avg', f'{who}: batting average on the first pitch', 'Counts', F3, low, True, NOTE_P)
    stat(f'{side}_fp_ops', f'{who}: OPS on the first pitch', 'Counts', F3, low, True, NOTE_P)
    stat(f'{side}_ah_avg', f'{who}: AVG when ahead in the count', 'Counts', F3, low, True, NOTE_P)
    stat(f'{side}_ev_avg', f'{who}: AVG in even counts', 'Counts', F3, low, True, NOTE_P)
    stat(f'{side}_bh_avg', f'{who}: AVG when behind in the count', 'Counts', F3, low, True, NOTE_P)
    stat(f'{side}_2s_avg', f'{who}: AVG with two strikes', 'Counts', F3, low, True, NOTE_P)
    stat(f'{side}_2s_ops', f'{who}: OPS with two strikes', 'Counts', F3, low, True, NOTE_P)
    stat(f'{side}_fc_obp', f'{who}: on-base in full counts', 'Counts', F3, low, True, NOTE_P)
stat('h_ppa', 'Hitting: pitches per plate appearance', 'Pitch data', F2, False, True, NOTE_P)
stat('h_fpsw', 'Hitting: first-pitch swing rate', 'Pitch data', PCT, False, True, NOTE_P)
stat('h_fptk', 'Hitting: first-pitch take rate', 'Pitch data', PCT, False, True, NOTE_P)
stat('h_whiff', 'Hitting: whiffs per swing', 'Pitch data', PCT, True, True, NOTE_P)
stat('h_kl', 'Hitting: strikeouts looking share', 'Pitch data', PCT, True, True, NOTE_P)
stat('h_2s_k', 'Hitting: strikeout rate with two strikes', 'Pitch data', PCT, True, True, NOTE_P)
stat('p_ppa', 'Pitching: pitches per batter', 'Pitch data', F2, True, True, NOTE_P)
stat('p_fps', 'Pitching: first-pitch strike rate', 'Pitch data', PCT, False, True, NOTE_P)
stat('p_whiff', 'Pitching: whiffs per swing', 'Pitch data', PCT, False, True, NOTE_P)
stat('p_kl', 'Pitching: strikeouts looking share', 'Pitch data', PCT, False, True, NOTE_P)
stat('p_3b', 'Pitching: share of batters reaching a 3-ball count', 'Pitch data', PCT, True, True, NOTE_P)
NOTE_D = 'Partial: only balls in play with a direction from the scorer.'
for sid, lab in (('h_pull', 'Hitting: pull share'), ('h_cent', 'Hitting: up-the-middle share'), ('h_oppo', 'Hitting: opposite-field share')):
    stat(sid, lab, 'Batted balls', PCT, False, True, NOTE_D)
NOTE_LR = 'Partial: only plate appearances where the other player\'s hand is known.'
for sid, lab, low in (('h_avg_vl', 'Hitting: AVG vs left-handed pitchers', False), ('h_ops_vl', 'Hitting: OPS vs left-handed pitchers', False),
                      ('h_avg_vr', 'Hitting: AVG vs right-handed pitchers', False), ('h_ops_vr', 'Hitting: OPS vs right-handed pitchers', False),
                      ('h_lshare', 'Hitting: share of PA vs lefties', False),
                      ('p_avg_vl', 'Opponents: AVG for left-handed batters', True), ('p_ops_vl', 'Opponents: OPS for left-handed batters', True),
                      ('p_avg_vr', 'Opponents: AVG for right-handed batters', True), ('p_ops_vr', 'Opponents: OPS for right-handed batters', True)):
    stat(sid, lab, 'Left and right', PCT if sid.endswith('lshare') else F3, low, True, NOTE_LR)

# ---------------- WHAC-wide numbers (all 12) ----------------
cm = {r['team']: r for r in load('w_compare')}
py = {r['team']: r for r in load('w_pyth')}
cl = {r['team']: r for r in load('w_close')}
st = {r['team']: r for r in load('w_standings')}
lg = {r['metric']: r for r in load('league')}
for t in ALL12:
    c = cm.get(t, {})
    put(t, 'f_fld', num(c.get('fld')))
    for sid, k in (('h_avg', 'avg'), ('h_obp', 'obp'), ('h_slg', 'slg'), ('h_ops', 'ops'), ('h_rg', 'rg'), ('h_hrg', 'hrg'), ('h_sbg', 'sbg'),
                   ('p_era', 'era'), ('p_whip', 'whip'), ('p_k9', 'k9'), ('p_free9', 'free9')):
        put(t, sid, num(c.get(k)))
    s = st.get(t, {})
    for sid, k in (('r_wpct', 'overall'), ('r_cpct', 'conf')):
        r = rec(s.get(k)); put(t, sid, r[0] / sum(r) if r and sum(r) else None, *(r and (r[0], sum(r)) or (None, None)))
    p = py.get(t)
    if p and p.get('g'):
        put(t, 'r_rsg', p['rs'] / p['g']); put(t, 'r_rag', p['ra'] / p['g']); put(t, 'r_diff', p['diff']); put(t, 'r_dpg', p['dpg'])
        put(t, 'r_pyw', p['pyth_w']); put(t, 'r_luck', p['w'] - p['pyth_w'])
    c2 = cl.get(t)
    if c2:
        if c2.get('one_n'): put(t, 'r_one', c2['one_w'] / c2['one_n'], c2['one_w'], c2['one_n'])
        if c2.get('big_n'): put(t, 'r_big', c2['big_w'] / c2['big_n'], c2['big_w'], c2['big_n'])
        for sid, k in (('r_shof', 'sho_for'), ('r_shov', 'sho_vs'), ('r_come', 'come')):
            put(t, sid, num(c2.get(k)))
    if t in LEAGUE_COL:
        put(t, 'p_fip', num(lg['FIP'][LEAGUE_COL[t]])); put(t, 'h_woba', num(lg['wOBA'][LEAGUE_COL[t]]))

# ---------------- per team, from that team's own files ----------------
for pre, t in TEAMS:
    H = load(pre + 'hitters') or []; P = load(pre + 'pitchers') or []; S = load(pre + 'schedule') or []
    PA = load(pre + 'pa_log') or []; LL = load(pre + 'line_log') or []; LR = load(pre + 'lr_split') or []; TT = load(pre + 'team_totals') or []
    G = len(S)
    sm = lambda rows, k: sum((num(r.get(k)) or 0) for r in rows)
    ab, h, d2, d3, hr, bb, hbp, so, sf, sh, sb, sba, rbi, gdp, runs = (sm(H, k) for k in ('ab', 'h', 'd2', 'd3', 'hr', 'bb', 'hbp', 'so', 'sf', 'sh', 'sb', 'sba', 'rbi', 'gdp', 'r'))
    pa = ab + bb + hbp + sf + sh
    tb = h + d2 + 2 * d3 + 3 * hr
    if G and ab:
        put(t, 'h_iso', (tb - h) / ab); put(t, 'h_babip', (h - hr) / (ab - so - hr + sf) if ab - so - hr + sf else None)
        put(t, 'h_hg', h / G); put(t, 'h_2bg', d2 / G); put(t, 'h_3bg', d3 / G); put(t, 'h_rbig', rbi / G); put(t, 'h_tbg', tb / G)
        put(t, 'h_xbhp', (d2 + d3 + hr) / h if h else None); put(t, 'h_bbp', bb / pa); put(t, 'h_kp', so / pa); put(t, 'h_bbk', bb / so if so else None)
        put(t, 'h_hbpg', hbp / G); put(t, 'h_sbp', sb / sba if sba else None, int(sb), int(sba)); put(t, 'h_csg', (sba - sb) / G)
        put(t, 'h_shg', sh / G); put(t, 'h_sfg', sf / G); put(t, 'h_gdpg', gdp / G)
    outs = sum(ip_outs(r.get('ip')) for r in P); ip = outs / 3
    ph, pbb, phbp, pso, phr, pab, pwp, pr, per = (sm(P, k) for k in ('h', 'bb', 'hbp', 'so', 'hr', 'ab', 'wp', 'r', 'er'))
    bf = pab + pbb + phbp
    if ip:
        put(t, 'p_baa', ph / pab if pab else None); put(t, 'p_h9', 9 * ph / ip); put(t, 'p_bb9', 9 * pbb / ip); put(t, 'p_hbp9', 9 * phbp / ip)
        put(t, 'p_hr9', 9 * phr / ip); put(t, 'p_wp9', 9 * pwp / ip)
        if bf: put(t, 'p_kp', pso / bf); put(t, 'p_bbp', pbb / bf); put(t, 'p_kbbp', (pso - pbb) / bf)
        put(t, 'p_kbb', pso / pbb if pbb else None); put(t, 'p_uer', (pr - per) / pr if pr else None)
        put(t, 'p_cg', sm(P, 'cg')); put(t, 'p_sv', sm(P, 'sv'))
        starts = [r for r in (load(pre + 'game_pit') or []) if r.get('start')]
        if starts: put(t, 'p_ipgs', sum(ip_outs(r.get('ip')) for r in starts) / 3 / len(starts))
    # home / road / neutral from the team's own totals
    tt = {r['key']: r['value'] for r in TT}
    for sid, k in (('r_home', 'home'), ('r_away', 'away'), ('r_neut', 'neutral')):
        r = rec(tt.get(k))
        if r and sum(r): put(t, sid, r[0] / sum(r), r[0], sum(r))
    # inning lines: team 'M' is this team, 'O' the opponent
    if G and LL:
        put(t, 'r_1st', sum(r['runs'] for r in LL if r['team'] == 'M' and r['inn'] == 1) / G)
        put(t, 'r_1sta', sum(r['runs'] for r in LL if r['team'] == 'O' and r['inn'] == 1) / G)
        put(t, 'r_late', sum(r['runs'] for r in LL if r['team'] == 'M' and r['inn'] >= 7) / G)
        put(t, 'r_latea', sum(r['runs'] for r in LL if r['team'] == 'O' and r['inn'] >= 7) / G)
        games = {r['g'] for r in LL if r['team'] == 'M' and r['runs'] >= 4}
        lg_games = len({r['g'] for r in LL}) or G
        put(t, 'r_bigi', len(games) / lg_games, len(games), lg_games)
    # play-by-play splits
    for side, key in (('H', 'h'), ('P', 'p')):
        rs = [r for r in PA if r['side'] == side]
        if not rs: continue
        for k, f in (('i13', lambda r: r['inn'] <= 3), ('i46', lambda r: 4 <= r['inn'] <= 6), ('i7', lambda r: r['inn'] >= 7)):
            sl = slash([r for r in rs if f(r)]); put(t, f'{key}_avg_{k}', sl['avg'], sl['ab']); put(t, f'{key}_ops_{k}', sl['ops'], sl['pa'])
        if side == 'P':
            for k, f in (('t1', lambda r: r.get('tto') == 1), ('t2', lambda r: r.get('tto') == 2), ('t3', lambda r: (r.get('tto') or 0) >= 3)):
                sl = slash([r for r in rs if f(r)]); put(t, f'p_avg_{k}', sl['avg'], sl['ab']); put(t, f'p_ops_{k}', sl['ops'], sl['pa'])
        go = sum(r['res'] == 'GO' for r in rs); ao = sum(r['res'] == 'AO' for r in rs)
        put(t, f'{key}_goao', go / ao if ao else None, go + ao)
        tr = [r for r in rs if r.get('t')]
        N = len(rs)
        if tr:
            def bucket(name, f, fields):
                sl = slash([r for r in tr if f(r)])
                for fld in fields:
                    put(t, f'{key}_{name}_{fld}', sl[fld], sl['pa'], None, len(tr) / N)
            bucket('fp', lambda r: r['b'] == 0 and r['s'] == 0 and r['res'] not in ('BB', 'K', 'HBP'), ('avg', 'ops'))
            bucket('ah', lambda r: r['b'] > r['s'], ('avg',))
            bucket('ev', lambda r: r['b'] == r['s'] and r['b'] > 0, ('avg',))
            bucket('bh', lambda r: r['s'] > r['b'], ('avg',))
            bucket('2s', lambda r: r['s'] == 2, ('avg', 'ops'))
            bucket('fc', lambda r: r['b'] == 3 and r['s'] == 2, ('obp',))
            npitch = sum(pitches(r) for r in tr)
            sw = sum(swings(r) for r in tr); wh = sum(r['seq'].count('S') for r in tr)
            fp = [first_pitch(r) for r in tr]
            ks = [r for r in tr if r['res'] == 'K']; kl = sum(1 for r in ks if r['seq'].endswith('K'))
            if key == 'h':
                put(t, 'h_ppa', npitch / len(tr), len(tr), N)
                put(t, 'h_fpsw', sum(c in 'SFX' for c in fp) / len(fp), len(fp), N)
                put(t, 'h_fptk', sum(c in 'BK' for c in fp) / len(fp), len(fp), N)
                put(t, 'h_whiff', wh / sw if sw else None, len(tr), N)
                put(t, 'h_kl', kl / len(ks) if ks else None, len(ks))
                two = [r for r in tr if r['s'] == 2]
                put(t, 'h_2s_k', sum(r['res'] == 'K' for r in two) / len(two) if two else None, len(two), N)
            else:
                put(t, 'p_ppa', npitch / len(tr), len(tr), N)
                put(t, 'p_fps', sum(c in 'KSFX' for c in fp) / len(fp), len(fp), N)
                put(t, 'p_whiff', wh / sw if sw else None, len(tr), N)
                put(t, 'p_kl', kl / len(ks) if ks else None, len(ks))
                put(t, 'p_3b', sum(r['b'] == 3 or r['seq'].count('B') >= 3 for r in tr) / len(tr), len(tr), N)
    # direction: pull / center / oppo depends on the hitter's side, so use the tendency file's per-hitter shares, weighted
    TH = load(pre + 'tendency_hit') or []
    tot = sum((num(r.get('dir_n')) or 0) for r in TH)
    if tot:
        for sid, k in (('h_pull', 'pull'), ('h_cent', 'center'), ('h_oppo', 'oppo')):
            v = sum((num(r.get('dir_n')) or 0) * (num(r.get(k)) or 0) / 100 for r in TH) / tot
            bip = sum(1 for r in PA if r['side'] == 'H' and r['res'] not in NOBIP)
            put(t, sid, v, int(tot), bip or None)
    # left / right
    if LR:
        def agg(side, vs):
            a = dict(pa=0, ab=0, h=0, d2=0, d3=0, hr=0, bb=0, hbp=0, sf=0)
            for r in LR:
                if r['side'] == side and r['vs'] == vs:
                    for k in a: a[k] += num(r.get(k)) or 0
            od = a['ab'] + a['bb'] + a['hbp'] + a['sf']; tbx = a['h'] + a['d2'] + 2 * a['d3'] + 3 * a['hr']
            avg = a['h'] / a['ab'] if a['ab'] else None; obp = (a['h'] + a['bb'] + a['hbp']) / od if od else None; slg = tbx / a['ab'] if a['ab'] else None
            return a['pa'], avg, (obp + slg) if obp is not None and slg is not None else None
        for side, key in (('H', 'h'), ('P', 'p')):
            tot = sum(num(r['pa']) or 0 for r in LR if r['side'] == side)
            for vs, suf in (('L', 'vl'), ('R', 'vr')):
                n, avg, ops = agg(side, vs)
                known = sum(num(r['pa']) or 0 for r in LR if r['side'] == side and r['vs'] in ('L', 'R'))
                put(t, f'{key}_avg_{suf}', avg, int(n), None, known / tot if tot else None); put(t, f'{key}_ops_{suf}', ops, int(n), None, known / tot if tot else None)
            if side == 'H':
                nl = agg('H', 'L')[0]; nr = agg('H', 'R')[0]
                if nl + nr: put(t, 'h_lshare', nl / (nl + nr), int(nl), int(nl + nr))

# drop stats nobody has
have = {sid for v in VALUES.values() for sid in v}
STATS = [s for s in STATS if s['id'] in have]
out = {'stats': STATS, 'values': VALUES, 'teams': ALL12}
json.dump(out, open(f'{D}/w_allstats.json', 'w'), separators=(',', ':'))
print(len(STATS), 'stats;', {t: len(v) for t, v in VALUES.items()})
