"""Pull OpenAlex data for the 3D research map. Caches every response in work/cache so reruns are free."""
import json, os, sys, time, hashlib, threading, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor

KEY = os.environ['OPENALEX_KEY']
API = 'https://api.openalex.org'
CACHE = 'work/cache'
os.makedirs(CACHE, exist_ok=True)
Y0, Y1 = 2000, 2025
spent = [0.0]; lock = threading.Lock(); last = [0.0]

def get(path, params):
    params = dict(params); params['api_key'] = KEY
    q = urllib.parse.urlencode(params, safe=':,|*-')
    url = f'{API}{path}?{q}'
    h = hashlib.sha1(url.replace(KEY, 'K').encode()).hexdigest()
    f = f'{CACHE}/{h}.json'
    if os.path.exists(f):
        return json.load(open(f))
    for attempt in range(9):
        with lock:  # stay under ~20 requests/second
            wait = last[0] + 0.05 - time.time()
            if wait > 0: time.sleep(wait)
            last[0] = time.time()
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                d = json.load(r)
            with lock: spent[0] += (d.get('meta') or {}).get('cost_usd') or 0
            json.dump(d, open(f, 'w'))
            return d
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(min(30, 2 ** attempt)); continue
            raise RuntimeError(f'{e.code} {url.replace(KEY, "K")}: {e.read()[:300]}')
        except Exception:
            time.sleep(min(60, 2 ** attempt))
    raise RuntimeError('gave up ' + url.replace(KEY, 'K'))

def pages(path, params, per=200):
    """All results of a list endpoint (cursor paging)."""
    out, cur = [], '*'
    while cur:
        d = get(path, {**params, 'per_page': per, 'cursor': cur})
        out += d.get('results') or []
        cur = d['meta'].get('next_cursor') if d.get('results') else None
    return out

def groups(params, per=200):
    """All groups of a works group_by (cursor paging)."""
    out, cur = [], '*'
    while cur:
        d = get('/works', {**params, 'per_page': per, 'cursor': cur})
        gs = d.get('group_by') or []
        out += gs
        cur = d['meta'].get('next_cursor') if gs else None
    return out

sid = lambda u: str(u or '').rsplit('/', 1)[-1]
par = lambda fn, xs, n=16: list(ThreadPoolExecutor(n).map(fn, xs))
def step(msg): print(f'[{time.strftime("%H:%M:%S")}] {msg}  (spent ${spent[0]:.3f})', flush=True)

# 1. Hierarchy ----------------------------------------------------------------
step('hierarchy')
domains = get('/domains', {'per_page': 10})['results']
fields = get('/fields', {'per_page': 50})['results']
subfields = pages('/subfields', {})
topics = pages('/topics', {'filter': 'domain.id:2'})
step(f'{len(domains)} domains, {len(fields)} fields, {len(subfields)} subfields, {len(topics)} SSH topics')

# 2. Yearly counts ---------------------------------------------------------------
step('yearly counts: subfields (all domains) and SSH topics')
YEARS = list(range(Y0, Y1 + 1))
sub_year = {}
def sy(y): return y, groups({'filter': f'publication_year:{y}', 'group_by': 'primary_topic.subfield.id'})
for y, gs in par(sy, YEARS):
    for g in gs: sub_year.setdefault(sid(g['key']), {})[y] = g['count']
top_year = {}
def ty(y): return y, groups({'filter': f'publication_year:{y},primary_topic.domain.id:2', 'group_by': 'primary_topic.id'})
for y, gs in par(ty, YEARS):
    for g in gs: top_year.setdefault(sid(g['key']), {})[y] = g['count']

# 3. Open-access share and citations, 2020-2025 -----------------------------------
step('open-access share')
W = f'publication_year:2020-{Y1}'
tot = {sid(g['key']): g['count'] for g in groups({'filter': f'{W},primary_topic.domain.id:2', 'group_by': 'primary_topic.id'})}
oa = {sid(g['key']): g['count'] for g in groups({'filter': f'{W},primary_topic.domain.id:2,open_access.is_oa:true', 'group_by': 'primary_topic.id'})}
stot = {sid(g['key']): g['count'] for g in groups({'filter': W, 'group_by': 'primary_topic.subfield.id'})}
soa = {sid(g['key']): g['count'] for g in groups({'filter': f'{W},open_access.is_oa:true', 'group_by': 'primary_topic.subfield.id'})}

# 4. Links: topics that share papers (2015-2025) ------------------------------------
step('topic links')
L = f'publication_year:2015-{Y1}'
def tl(t):
    gs = get('/works', {'filter': f'{L},primary_topic.id:{sid(t["id"])}', 'group_by': 'topics.id', 'per_page': 30}).get('group_by') or []
    return sid(t['id']), [(sid(g['key']), g['count']) for g in gs if sid(g['key']) != sid(t['id'])]
topic_links = dict(par(tl, topics))
step('subfield links')
def sl(s):
    gs = get('/works', {'filter': f'{L},primary_topic.subfield.id:{sid(s["id"])}', 'group_by': 'topics.subfield.id', 'per_page': 30}).get('group_by') or []
    return sid(s['id']), [(sid(g['key']), g['count']) for g in gs if sid(g['key']) != sid(s['id'])]
sub_links = dict(par(sl, subfields))

# 5. Keywords ----------------------------------------------------------------------
step('top keywords per topic')
def tk(t):
    gs = get('/works', {'filter': f'{L},primary_topic.id:{sid(t["id"])}', 'group_by': 'keywords.id', 'per_page': 12}).get('group_by') or []
    return sid(t['id']), [(sid(g['key']), g['key_display_name'], g['count']) for g in gs]
topic_kw = dict(par(tk, topics))
step('SSH keyword vocabulary')
ssh_subs = [sid(s['id']) for s in subfields if sid(s['domain']['id']) == '2']
def sv(s): return get('/works', {'filter': f'{L},primary_topic.subfield.id:{s}', 'group_by': 'keywords.id', 'per_page': 200}).get('group_by') or []
agg = {}
for gs in par(sv, ssh_subs):
    for g in gs:
        a = agg.setdefault(g['key'], {'key': g['key'], 'key_display_name': g['key_display_name'], 'count': 0}); a['count'] += g['count']
vocab = sorted(agg.values(), key=lambda g: -g['count'])[:2000]
vocab_ids = [sid(g['key']) for g in vocab]
step(f'{len(vocab_ids)} keywords; yearly counts')
kw_year = {}
chunks = [vocab_ids[i:i + 25] for i in range(0, len(vocab_ids), 25)]
jobs = [(y, c) for y in range(2010, Y1 + 1) for c in chunks]
def ky(job):
    y, c = job
    gs = get('/works', {'filter': f'publication_year:{y},primary_topic.domain.id:2,keywords.id:{"|".join(c)}', 'group_by': 'keywords.id', 'per_page': 200}).get('group_by') or []
    keep = set(c)
    return y, [g for g in gs if sid(g['key']) in keep]  # the response also lists co-occurring keywords
for y, gs in par(ky, jobs):
    for g in gs: kw_year.setdefault(sid(g['key']), {})[y] = g['count']
step('keyword to topic links')
def kt(c):
    out = {}
    for k in c:
        gs = get('/works', {'filter': f'{L},primary_topic.domain.id:2,keywords.id:{k}', 'group_by': 'primary_topic.id', 'per_page': 5}).get('group_by') or []
        out[k] = [(sid(g['key']), g['count']) for g in gs]
    return out
kw_topics = {}
for d in par(kt, [vocab_ids[i:i + 25] for i in range(0, 600, 25)]): kw_topics.update(d)  # top 600 keywords

json.dump(dict(domains=domains, fields=fields, subfields=subfields, topics=topics, sub_year=sub_year, top_year=top_year,
               tot=tot, oa=oa, stot=stot, soa=soa, topic_links=topic_links, sub_links=sub_links, topic_kw=topic_kw,
               vocab=[(sid(g['key']), g['key_display_name'], g['count']) for g in vocab], kw_year=kw_year, kw_topics=kw_topics),
          open('work/raw.json', 'w'))
step('done')
