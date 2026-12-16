"""Deep layers: top journals, publishers, scholars and institutions for every SSH topic and subject,
then journal / scholar / institution profiles. Uses OPENALEX_KEY. Cached in work/cache2."""
import os, json, time, threading, hashlib, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
KEY = os.environ['OPENALEX_KEY']; CACHE = 'work/cache2'; os.makedirs(CACHE, exist_ok=True)
lock = threading.Lock(); last = [0.0]; NEW = [0]; CAP = int(os.environ.get('CAP', '100000'))
class Skip(Exception): pass
def get(url):
    url += ('&' if '?' in url else '?') + 'api_key=' + KEY
    f = os.path.join(CACHE, hashlib.md5(url.encode()).hexdigest() + '.json')
    if os.path.exists(f): return json.load(open(f))
    if cap_on[0]:
        with lock:
            if NEW[0] >= CAP: raise Skip()
            NEW[0] += 1
    for a in range(8):
        with lock:
            w = last[0] + 0.05 - time.time()
            if w > 0: time.sleep(w)
            last[0] = time.time()
        try:
            with urllib.request.urlopen(url, timeout=60) as r: d = json.load(r)
            json.dump(d, open(f, 'w')); return d
        except Exception as e:
            time.sleep(1.5 * (a + 1)); err = e
    raise err
cap_on = [False]
M = json.load(open('data/map.json'))
SSH = {i for i, f in enumerate(M['fields']) if M['domains'][f['d']]['n'] == 'Social Sciences'}
for i, t in enumerate(M['topics']): t['i'] = i
for i, s_ in enumerate(M['subs']): s_['i'] = i
topics = [t for t in M['topics'] if sum(t['y']) > 0]
subs = [s for s in M['subs'] if s['f'] in SSH]
W = 'https://api.openalex.org/works?per_page=12&filter='
G = {'j': ('primary_location.source.id', ',primary_location.source.type:journal'),
     'p': ('primary_location.source.host_organization', ''),
     'a': ('authorships.author.id', ''),
     'i': ('authorships.institutions.id', '')}
jobs = []
for s in subs: jobs.append(('s', s['i'], 'primary_topic.subfield.id:' + str(s['id']).split('/')[-1]))
for t in topics: jobs.append(('t', t['i'], 'primary_topic.id:' + t['id']))
def run(job):
    try: return run1(job)
    except Skip: return job[0], job[1], None
def run1(job):
    kind, i, flt = job; out = {}
    cap_on[0] = kind == 't'
    for g, (by, extra) in G.items():
        d = get(W + flt + ',publication_year:2015-2025' + extra + '&group_by=' + by)
        out[g] = {'n': d['meta']['count'], 'g': [[x['key'].split('/')[-1], x['key_display_name'], x['count']] for x in d['group_by'] if x['key'] and x['key'] != 'unknown' and (g != 'p' or x['key'].split('/')[-1][0] == 'P')][:12]}
    return kind, i, out
res = {'t': {}, 's': {}}; done = [0]
with ThreadPoolExecutor(1) as ex0: pass
for kind, i, out in map(run, jobs[:len(subs)]):
    res[kind][i] = out
print('subjects done', flush=True)
with ThreadPoolExecutor(16) as ex:
    for kind, i, out in ex.map(run, jobs[len(subs):]):
        if out is not None: res[kind][i] = out
        done[0] += 1
        if done[0] % 200 == 0: print('groups', done[0], '/', len(jobs), flush=True)
# entity profiles
cap_on[0] = False
ids = {'S': set(), 'A': set(), 'I': set()}
for kind in res:
    for out in res[kind].values():
        for x in out['j']['g']: ids['S'].add(x[0])
        for x in out['a']['g']: ids['A'].add(x[0])
        for x in out['i']['g']: ids['I'].add(x[0])
print({k: len(v) for k, v in ids.items()}, flush=True)
SEL = {'S': ('sources', 'id,display_name,host_organization_name,summary_stats,works_count,cited_by_count,is_oa,is_in_doaj,issn_l,homepage_url,country_code,apc_usd'),
       'A': ('authors', 'id,display_name,orcid,summary_stats,works_count,cited_by_count,last_known_institutions'),
       'I': ('institutions', 'id,display_name,country_code,type,works_count,cited_by_count,summary_stats,homepage_url')}
prof = {}
def batch(args):
    ent, chunk = args; ep, sel = SEL[ent]
    d = get(f'https://api.openalex.org/{ep}?per_page=50&select={sel}&filter=openalex:' + '|'.join(chunk))
    return d['results']
tasks = []
for ent, s in ids.items():
    s = sorted(s)
    for k in range(0, len(s), 50): tasks.append((ent, s[k:k + 50]))
with ThreadPoolExecutor(12) as ex:
    for rs in ex.map(batch, tasks):
        for r in rs: prof[r['id'].split('/')[-1]] = r
print('profiles', len(prof), 'topics with layers', len(res['t']), 'new topic requests', NEW[0])
json.dump({'groups': res, 'prof': prof}, open('work/deep.json', 'w'))
