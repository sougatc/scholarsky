"""Lens cuts per SSH topic and subject: countries, language, type, SDGs, top-10% cited (2015-2025).
Cached in work/cache3. CAP limits new requests. Writes work/cuts.json."""
import os, json, time, threading, hashlib, urllib.request
from concurrent.futures import ThreadPoolExecutor
KEY = os.environ['OPENALEX_KEY']; CACHE = 'work/cache3'; os.makedirs(CACHE, exist_ok=True)
CAP = int(os.environ.get('CAP', '100000')); NEW = [0]; lock = threading.Lock(); last = [0.0]
class Skip(Exception): pass
def get(url):
    url += '&api_key=' + KEY
    f = os.path.join(CACHE, hashlib.md5(url.encode()).hexdigest() + '.json')
    if os.path.exists(f): return json.load(open(f))
    with lock:
        if NEW[0] >= CAP: raise Skip()
        NEW[0] += 1
    for a in range(6):
        with lock:
            w = last[0] + 0.05 - time.time()
            if w > 0: time.sleep(w)
            last[0] = time.time()
        try:
            with urllib.request.urlopen(url, timeout=60) as r: d = json.load(r)
            json.dump(d, open(f, 'w')); return d
        except urllib.error.HTTPError as e:
            if e.code == 429: raise Skip()
            time.sleep(1.5 * (a + 1)); err = e
        except Exception as e:
            time.sleep(1.5 * (a + 1)); err = e
    raise err
M = json.load(open('data/map.json'))
SSH = {i for i, f in enumerate(M['fields']) if M['domains'][f['d']]['n'] == 'Social Sciences'}
jobs = [('s', i, 'primary_topic.subfield.id:' + str(s['id'])) for i, s in enumerate(M['subs']) if s['f'] in SSH]
jobs += [('t', i, 'primary_topic.id:' + t['id']) for i, t in enumerate(M['topics']) if sum(t['y']) > 0]
G = {'cc': 'authorships.countries', 'lang': 'language', 'type': 'type', 'sdg': 'sustainable_development_goals.id', 'top': 'citation_normalized_percentile.is_in_top_10_percent',
     'fund': 'funders.id', 'sector': 'authorships.institutions.type', 'gs': 'institutions.is_global_south', 'oa': 'open_access.oa_status', 'ncc': 'countries_distinct_count',
     'design': 'study_designs.id', 'team': 'authors_count', 'top1': 'citation_normalized_percentile.is_in_top_1_percent', 'ai': 'has_ai_disclosure'}
def run(job):
    kind, i, flt = job; out = {}
    try:
        for k, by in G.items():
            d = get(f'https://api.openalex.org/works?per_page=200&filter={flt},publication_year:2015-2025&group_by={by}')
            out['n'] = d['meta']['count']
            out[k] = {x['key'].split('/')[-1]: x['count'] for x in d['group_by'][:60 if k == 'fund' else 400] if x['key'] and x['key'] != 'unknown'}
            if k in ('sdg', 'cc', 'fund', 'design'): out[k + 'names'] = {x['key'].split('/')[-1]: x['key_display_name'] for x in d['group_by'] if x['key']}
        return kind, i, out
    except Skip: return kind, i, None
res = {'t': {}, 's': {}}
with ThreadPoolExecutor(16) as ex:
    for kind, i, out in ex.map(run, jobs):
        if out: res[kind][i] = out
print('subjects', len(res['s']), 'topics', len(res['t']), 'new requests', NEW[0])
json.dump(res, open('work/cuts.json', 'w'))
