"""Data fixes pull (Dec 2026 audit). Cached in work/cache4, so reruns are free. Uses OPENALEX_KEY.
Stops making new requests when the key's remaining daily budget falls under MIN_USD.

  python3 pipeline/pull4.py spikes     # D1: which source fills each suspicious topic or subject year
  python3 pipeline/pull4.py keywords   # D5: exact yearly counts for keywords with zero cells
  python3 pipeline/pull4.py publishers # D6: publishers of journal papers only (one request per node)
  python3 pipeline/pull4.py authors    # D7: top 50 authors for scholar lists still under 10, and their profiles
  python3 pipeline/pull4.py oa         # D1: open papers by year for nodes with a candidate spike in 2020-25

Writes work/fix4.json (merged across runs)."""
import os, sys, json, time, hashlib, threading, urllib.request
from concurrent.futures import ThreadPoolExecutor
KEY = os.environ['OPENALEX_KEY']; CACHE = 'work/cache4'; os.makedirs(CACHE, exist_ok=True)
MIN_USD = float(os.environ.get('MIN_USD', '0.05'))
MAX_SPEND = float(os.environ.get('MAX_SPEND', '1.00'))  # most this run may spend, free and prepaid together
lock = threading.Lock(); last = [0.0]; NEW = [0]; LEFT = [None]; START = [None]
class Budget(Exception): pass

def get(path):
    """path like '/works?filter=...'. Cached by path (the key is never part of the cache name)."""
    f = os.path.join(CACHE, hashlib.md5(path.encode()).hexdigest() + '.json')
    if os.path.exists(f): return json.load(open(f))
    with lock:
        if LEFT[0] is not None and LEFT[0] < MIN_USD: raise Budget()
    url = 'https://api.openalex.org' + path + ('&' if '?' in path else '?') + 'api_key=' + KEY
    err = None
    for a in range(6):
        with lock:
            w = last[0] + 0.06 - time.time()
            if w > 0: time.sleep(w)
            last[0] = time.time()
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                rem = r.headers.get('x-ratelimit-remaining-usd'); pre = r.headers.get('x-ratelimit-prepaid-remaining-usd'); d = json.load(r)
            with lock:
                NEW[0] += 1
                if rem is not None: LEFT[0] = float(rem) + float(pre or 0)  # free daily allowance plus prepaid credit
                if START[0] is None: START[0] = LEFT[0]
                if START[0] - LEFT[0] > MAX_SPEND: LEFT[0] = -1  # spend cap reached: no more new requests
            json.dump(d, open(f, 'w')); return d
        except urllib.error.HTTPError as e:
            err = e
            if e.code in (429, 500, 502, 503, 504): time.sleep(2 * (a + 1)); continue
            raise
        except Exception as e:
            err = e; time.sleep(2 * (a + 1))
    raise err

sid = lambda u: str(u or '').rsplit('/', 1)[-1]
OUT = 'work/fix4.json'
R = json.load(open(OUT)) if os.path.exists(OUT) else {}
M = json.load(open('data/map.json')); YEARS = M['meta']['years']; KY = M['meta']['kyears']

def candidates(y, k=2.0):
    """Years more than k times the median of the three years either side (and at least 200 papers above it)."""
    out = []
    for j in range(len(y)):
        nb = sorted(y[max(0, j - 3):j] + y[j + 1:j + 4]); m = nb[len(nb) // 2]
        if y[j] > k * max(m, 50) and y[j] - m >= 200: out.append((YEARS[j], m))
    return out

def spikes():
    jobs = [('t', t['id'], yr, m, t['y'][YEARS.index(yr)]) for t in M['topics'] for yr, m in candidates(t['y'])]
    jobs += [('s', s['id'], yr, m, s['y'][YEARS.index(yr)]) for s in M['subs'] for yr, m in candidates(s['y'])]
    def run(j):
        kind, i, yr, m, n = j
        flt = ('primary_topic.id:' if kind == 't' else 'primary_topic.subfield.id:') + i
        try: d = get(f'/works?filter={flt},publication_year:{yr}&group_by=primary_location.source.id&per_page=5')
        except Budget: return None
        gs = [g for g in d.get('group_by') or [] if g['key'] and g['key'] != 'unknown']
        top = gs[0] if gs else {'key': '', 'key_display_name': '', 'count': 0}
        return {'kind': kind, 'id': i, 'year': yr, 'n': n, 'nb_median': m, 'count': d['meta']['count'],
                'src': sid(top['key']), 'src_name': top['key_display_name'], 'src_n': top['count'],
                'top': [[sid(g['key']), g['key_display_name'], g['count']] for g in gs[:5]]}
    out = [x for x in ThreadPoolExecutor(8).map(run, jobs) if x]
    R['spike_checks'] = out
    print('spike candidates', len(jobs), 'checked', len(out))

def keywords():
    # keywords with a zero inside their series (after their first non-zero year), or zeros next to big values
    vocab = {k['id']: k for k in M['kws']}
    todo = []
    for k in M['kws']:
        y = k['y']; nz = [j for j, v in enumerate(y) if v]
        if not nz: continue
        if any(v == 0 for v in y[nz[0]:]) or (nz[0] > 0 and max(y) >= 300): todo.append(k['id'])
    def run(k):
        try: d = get(f'/works?filter=primary_topic.domain.id:2,keywords.id:{k},publication_year:2010-2025&group_by=publication_year&per_page=50')
        except Budget: return None
        return k, {str(g['key']): g['count'] for g in d.get('group_by') or []}
    got = dict(x for x in ThreadPoolExecutor(8).map(run, todo) if x)
    R['kw_year_exact'] = {**R.get('kw_year_exact', {}), **got}
    print('keywords with zero cells', len(todo), 'fetched', len(got))

def publishers():
    SSH = {i for i, f in enumerate(M['fields']) if M['domains'][f['d']]['n'] == 'Social Sciences'}
    jobs = [('s', i, 'primary_topic.subfield.id:' + s['id']) for i, s in enumerate(M['subs']) if s['f'] in SSH]
    jobs += [('t', i, 'primary_topic.id:' + t['id']) for i, t in enumerate(M['topics']) if sum(t['y']) > 0]
    def run(j):
        kind, i, flt = j
        try: d = get(f'/works?per_page=12&filter={flt},publication_year:2015-2025,primary_location.source.type:journal&group_by=primary_location.source.host_organization')
        except Budget: return None
        g = [[sid(x['key']), x['key_display_name'], x['count']] for x in d['group_by'] if x['key'] and x['key'] != 'unknown' and sid(x['key'])[0] == 'P'][:12]
        return kind, str(i), {'n': d['meta']['count'], 'g': g}
    out = R.get('pubj', {'t': {}, 's': {}})
    for x in ThreadPoolExecutor(8).map(run, jobs):
        if x: out[x[0]][x[1]] = x[2]
    R['pubj'] = out
    print('publisher lists', sum(len(v) for v in out.values()), 'of', len(jobs))

def oa():
    """D1: open papers per year 2020-2025 for nodes with a bulk year in that window, so the open-access share
    can leave the bulk year out (build.py). Needs `spikes` first and the bulk rule from build.py."""
    import importlib.util
    todo = sorted({(x['kind'], x['id']) for x in R.get('spike_checks', []) if 2020 <= x['year'] <= 2025})
    def run(j):
        kind, i = j
        flt = ('primary_topic.id:' if kind == 't' else 'primary_topic.subfield.id:') + i
        try: d = get(f'/works?filter={flt},publication_year:2020-2025,open_access.is_oa:true&group_by=publication_year&per_page=50')
        except Budget: return None
        return i, {str(g['key']): g['count'] for g in d.get('group_by') or []}
    got = dict(x for x in ThreadPoolExecutor(8).map(run, todo) if x)
    R['oa_year'] = {**R.get('oa_year', {}), **got}
    print('open-access by year for', len(got), 'of', len(todo), 'nodes')

def authors():
    """D7 back-fill: for scholar lists still under 10 after filtering (data/deep.json), pull the top 50 authors
    (pull2.py pulled 12), then profiles for authors not yet in work/deep.json."""
    D = json.load(open('data/deep.json')); prof = json.load(open('work/deep.json'))['prof']
    jobs = []
    for kind in ('s', 't'):
        for i, o in D['g'][kind].items():
            if len(o['a']) < 10:
                ent = M['subs'][int(i)] if kind == 's' else M['topics'][int(i)]
                jobs.append((kind, i, ('primary_topic.subfield.id:' if kind == 's' else 'primary_topic.id:') + ent['id']))
    def run(j):
        kind, i, flt = j
        try: d = get(f'/works?per_page=50&filter={flt},publication_year:2015-2025&group_by=authorships.author.id')
        except Budget: return None
        return kind, i, {'n': d['meta']['count'], 'g': [[sid(x['key']), x['key_display_name'], x['count']] for x in d['group_by'] if x['key'] and x['key'] != 'unknown']}
    out = R.get('a50', {'t': {}, 's': {}})
    for x in ThreadPoolExecutor(8).map(run, jobs):
        if x: out[x[0]][x[1]] = x[2]
    R['a50'] = out
    print('short scholar lists', len(jobs), 'pulled', sum(len(v) for v in out.values()))
    have = set(prof) | set(R.get('aprof', {}))
    need = sorted({k for v in out.values() for o in v.values() for k, _, _ in o['g']} - have)
    sel = 'id,display_name,orcid,summary_stats,works_count,cited_by_count,last_known_institutions'
    def batch(ch):
        try: d = get(f'/authors?per_page=50&select={sel}&filter=openalex:' + '|'.join(ch))
        except Budget: return []
        return d['results']
    ap = R.get('aprof', {})
    for rs in ThreadPoolExecutor(8).map(batch, [need[k:k + 50] for k in range(0, len(need), 50)]):
        for r in rs: ap[sid(r['id'])] = r
    R['aprof'] = ap
    print('new author profiles needed', len(need), 'have', sum(1 for k in need if k in ap))

for step in sys.argv[1:]: globals()[step]()
json.dump(R, open(OUT, 'w'))
print('new requests', NEW[0], 'budget left', LEFT[0])
