"""Build the lazily loaded search files for the atlas: data/search-core.json and data/search-people.json.

Run from the repository root after build.py, build2.py and build3.py:
    python3 pipeline/build_search.py [path/to/raw.json]
raw.json is the pull written by pull.py (default work/raw.json). It supplies each topic's top keywords
(2015 to 2025) and the topic entity's own keyword list, which together give about 34,000 searchable keywords.
Without it, the keywords come from map.json only (the topics' OpenAlex tags).

No API calls. The page fetches both files on the first focus of the search box, never at page load.

search-core.json   {"v":1, "w": {"n": [keyword names], "t": [[topic index, ...] up to 3], "p": "popularity digits"}}
                   Topics, subjects, fields and the 2,000 atlas keywords are already in map.json, so they are not repeated.
search-people.json {"v":1, "S"/"A"/"I"/"P": {"n": [names aligned with deep.json], "p": "digits", "s": [secondary index]},
                    "sec": [secondary strings], "u": {"n": [funder names], "t": [[topic index, ...]], "p": "digits"}}
                   S journal (secondary: publisher), A scholar (secondary: institution), I institution (country code
                   in "c"), P publisher. Popularity digit = log10 of works (0-9) and orders ties.
"""
import json, math, os, re, sys, unicodedata

RAW = sys.argv[1] if len(sys.argv) > 1 else 'work/raw.json'
M = json.load(open('data/map.json'))
D = json.load(open('data/deep.json'))
C = json.load(open('data/cuts.json'))
R = json.load(open(RAW)) if os.path.exists(RAW) else None
FUNDER_MIN = 100  # funders named in fewer papers than this across the atlas's topics are left out


def fold(s):
    s = unicodedata.normalize('NFKD', s)
    s = ''.join(ch for ch in s if not unicodedata.combining(ch)).lower().replace('&', ' and ')
    for a, b in (('ß', 'ss'), ('æ', 'ae'), ('œ', 'oe'), ('ø', 'o'), ('ł', 'l'), ('đ', 'd'), ('ı', 'i'), ('ʻ', ''), ('ʼ', ''), ('’', ''), ("'", '')):
        s = s.replace(a, b)
    return re.sub(r'[\W_]+', ' ', s).strip()


def pop(n):
    return str(max(0, min(9, int(math.log10(n))))) if n and n >= 1 else '0'


live = {i for i, t in enumerate(M['topics']) if sum(t['y'])}
tidx = {t['id']: i for i, t in enumerate(M['topics'])}
seen = {fold(x['n']) for x in M['topics'] + M['subs'] + M['fields']} | {fold(k['n']) for k in M['kws'] if not k['sp']}

# 1. wider keywords, each with the 1 to 3 topics that use it most
wk = {}
def addk(name, ti, c):
    if ti is None or ti not in live or not name: return
    e = wk.setdefault(name.strip(), {}); e[ti] = e.get(ti, 0) + c
if R:
    for tid, L in R['topic_kw'].items():
        for kid, name, c in L: addk(name, tidx.get(tid), c)
    for t in R['topics']:
        ti = tidx.get(t['id'].rsplit('/', 1)[-1])
        for k in t.get('keywords') or []: addk(k['display_name'], ti, 1)
else:
    for i, t in enumerate(M['topics']):
        for name in t.get('tags') or []: addk(name, i, 1)
core = {'n': [], 't': [], 'p': ''}
for name, e in sorted(wk.items(), key=lambda x: -sum(x[1].values())):
    f = fold(name)
    if not f or f in seen: continue
    seen.add(f)
    core['n'].append(name); core['t'].append(sorted(e, key=lambda t: -e[t])[:3]); core['p'] += pop(sum(e.values()))

# 2. journals, scholars, institutions, publishers: names aligned with deep.json so the page can open the card directly
sec, secix = [], {}
def S(x):
    if not x: return -1
    if x not in secix: secix[x] = len(sec); sec.append(x)
    return secix[x]
people = {'v': 1}
for k, key2 in (('S', 'pub'), ('A', 'inst'), ('I', None), ('P', None)):
    arr = D[k]
    o = {'n': [x['n'] for x in arr], 'p': ''.join(pop(x.get('w') or 0) if k != 'P' else '5' for x in arr)}
    if key2: o['s'] = [S(x.get(key2)) for x in arr]
    if k == 'I': o['c'] = [x.get('cc') or '' for x in arr]
    people[k] = o
people['sec'] = sec

# 3. funders, with the topics that name them most
ft = {}
for i, o in C['g']['t'].items():
    for fid, c in o.get('fund') or []: ft.setdefault(fid, []).append((c, int(i)))
u = {'n': [], 't': [], 'p': ''}
for fid, name in C['fund'].items():
    v = sorted(ft.get(fid, []), reverse=True); tot = sum(c for c, _ in v)
    if tot < FUNDER_MIN or not v: continue
    u['n'].append(name); u['t'].append([t for _, t in v[:3]]); u['p'] += pop(tot)
people['u'] = u

out = {'search-core.json': {'v': 1, 'w': core}, 'search-people.json': people}
for f, o in out.items():
    s = json.dumps(o, separators=(',', ':'), ensure_ascii=False)
    open(os.path.join('data', f), 'w').write(s)
    print(f, f'{len(s.encode()) / 1024:.0f} KB raw')
print('wider keywords', len(core['n']), '| journals', len(D['S']), 'scholars', len(D['A']), 'institutions', len(D['I']),
      'publishers', len(D['P']), 'funders', len(u['n']), '| secondary strings', len(sec), '| raw.json', 'yes' if R else 'no (map.json tags only)')
