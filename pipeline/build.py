"""Turn work/raw.json into the compact data/map.json the page loads. Prints checks."""
import json, time

R = json.load(open('work/raw.json'))
YEARS = list(range(2000, 2026))
KYEARS = list(range(2010, 2026))
sid = lambda u: str(u or '').rsplit('/', 1)[-1]

def series(d, years):
    d = d or {}
    return [int(d.get(str(y), d.get(y, 0)) or 0) for y in years]

def growth(ys, years):
    """Average yearly papers 2022-2025 vs 2015-2018, as a ratio minus 1 (0.5 = +50%)."""
    a = sum(ys[years.index(y)] for y in range(2015, 2019)) / 4
    b = sum(ys[years.index(y)] for y in range(2022, 2026)) / 4
    if a < 5: return None
    return round(b / a - 1, 3)

domains = [{'id': sid(d['id']), 'n': d['display_name']} for d in R['domains']]
di = {d['id']: i for i, d in enumerate(domains)}
fields = [{'id': sid(f['id']), 'n': f['display_name'], 'd': di[sid(f['domain']['id'])]} for f in R['fields']]
fields.sort(key=lambda f: (f['d'], f['n']))
fi = {f['id']: i for i, f in enumerate(fields)}

subs = []
for s in R['subfields']:
    i = sid(s['id']); y = series(R['sub_year'].get(i), YEARS)
    subs.append({'id': i, 'n': s['display_name'], 'f': fi[sid(s['field']['id'])], 'y': y, 'g': growth(y, YEARS),
                 'c': round((s.get('cited_by_count') or 0) / max(1, s.get('works_count') or 1), 2),
                 'oa': round(R['soa'].get(i, 0) / R['stot'][i], 3) if R['stot'].get(i) else None})
subs.sort(key=lambda s: (s['f'], s['n']))
si = {s['id']: i for i, s in enumerate(subs)}

# keyword vocabulary
vocab = R['vocab']
ki = {k[0]: i for i, k in enumerate(vocab)}
kws = []
for k, name, cnt in vocab:
    y = series(R['kw_year'].get(k), KYEARS)
    a = sum(y[KYEARS.index(x)] for x in range(2015, 2019)) / 4
    b = sum(y[KYEARS.index(x)] for x in range(2022, 2026)) / 4
    tot = sum(y) or 1
    spike = max(y) / tot > 0.6  # one-off bulk loads (e.g. an archive deposited in a single year)
    kws.append({'id': k, 'n': name, 'c': cnt, 'y': y, 'g': round(b / a - 1, 3) if a >= 100 and not spike else None, 'sp': 1 if spike else 0})

topics = []
for t in R['topics']:
    i = sid(t['id']); y = series(R['top_year'].get(i), YEARS)
    kwl = [ki[k] for k, _, _ in R['topic_kw'].get(i, []) if k in ki][:10]
    extra = [k['display_name'] for k in (t.get('keywords') or [])[:6]]
    topics.append({'id': i, 'n': t['display_name'], 's': si[sid(t['subfield']['id'])], 'y': y, 'g': growth(y, YEARS),
                   'c': round((t.get('cited_by_count') or 0) / max(1, t.get('works_count') or 1), 2),
                   'oa': round(R['oa'].get(i, 0) / R['tot'][i], 3) if R['tot'].get(i) else None,
                   'desc': (t.get('description') or '').strip(), 'kw': kwl, 'tags': extra,
                   'wiki': (t.get('ids') or {}).get('wikipedia') or ''})
ti = {t['id']: i for i, t in enumerate(topics)}

# links: keep each node's strongest partners, undirected, de-duplicated
def links(src, index, keep):
    best = {}
    for a, lst in src.items():
        if a not in index: continue
        for b, w in sorted([x for x in lst if x[0] in index], key=lambda x: -x[1])[:keep]:
            key = tuple(sorted((index[a], index[b])))
            best[key] = max(best.get(key, 0), w)
    return [[a, b, w] for (a, b), w in best.items()]
tl = links(R['topic_links'], ti, 6)
sl = links(R['sub_links'], si, 4)

# keyword -> topics (from each topic's top keywords; covers the whole vocabulary that appears)
kt = {}
for t in topics:
    for k in t['kw']: kt.setdefault(k, []).append(ti[t['id']])
for k, i in ki.items():
    for tid, w in R['kw_topics'].get(k, []):
        if tid in ti and ti[tid] not in kt.setdefault(i, []): kt[i].append(ti[tid])
for i, k in enumerate(kws): k['t'] = kt.get(i, [])[:12]

# layouts and facts
import layout, facts
for t in topics: t['i'] = ti[t['id']]; t['tot'] = sum(t['y'])
for j, k in enumerate(kws): k['i'] = j
LD = {'domains': domains, 'fields': fields, 'subs': subs, 'topics': topics, 'kws': kws, 'tl': tl, 'sl': sl}
t0 = time.time(); POS = layout.all_layouts(LD); print('layouts', round(time.time() - t0), 's')
FACTS = facts.make(LD, R['topic_links'])
for t in topics: t.pop('i', None); t.pop('tot', None)
for k in kws: k.pop('i', None)
out = {'pos': POS, 'facts': FACTS, 'meta': {'built': '16 Dec 2026', 'pulled': '16 Dec 2026, 01:50 to 02:15 IST', 'years': YEARS, 'kyears': KYEARS,
                'source': 'OpenAlex (openalex.org), CC0', 'version': '1.0'},
       'domains': domains, 'fields': fields, 'subs': subs, 'topics': topics, 'kws': kws, 'tl': tl, 'sl': sl}
json.dump(out, open('data/map.json', 'w'), separators=(',', ':'), ensure_ascii=False)

# checks
import os
print('map.json', round(os.path.getsize('data/map.json') / 1024), 'KB')
print(len(domains), 'domains', len(fields), 'fields', len(subs), 'subfields', len(topics), 'topics', len(kws), 'keywords', len(tl), 'topic links', len(sl), 'subfield links')
print('topics with no yearly data:', sum(1 for t in topics if not sum(t['y'])))
print('topics with no links:', len(set(range(len(topics))) - {a for a, b, w in tl} - {b for a, b, w in tl}))
g = sorted([t for t in topics if t['g'] is not None and sum(t['y'][-4:]) > 2000], key=lambda t: -t['g'])
print('fastest growing topics:', [(t['n'], t['g']) for t in g[:5]])
print('fastest shrinking topics:', [(t['n'], t['g']) for t in g[-5:]])
kg = sorted([k for k in kws if k['g'] is not None], key=lambda k: -k['g'])
print('rising keywords:', [(k['n'], k['g']) for k in kg[:8]])
print('fading keywords:', [(k['n'], k['g']) for k in kg[-8:]])
print('spike keywords:', sum(k['sp'] for k in kws))
