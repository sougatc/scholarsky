"""Turn work/raw.json into the compact data/map.json the page loads. Prints checks."""
import json, time

R = json.load(open('work/raw.json'))
YEARS = list(range(2000, 2026))
KYEARS = list(range(2010, 2026))
sid = lambda u: str(u or '').rsplit('/', 1)[-1]

def series(d, years):
    d = d or {}
    return [int(d.get(str(y), d.get(y, 0)) or 0) for y in years]

def growth(ys, years, skip=()):
    """Average yearly papers 2022-2025 vs 2015-2018, as a ratio minus 1 (0.5 = +50%).
    Years in `skip` (one-off bulk additions, see BULK below) are left out of each window's average."""
    wa = [y for y in range(2015, 2019) if y not in skip] or list(range(2015, 2019))
    wb = [y for y in range(2022, 2026) if y not in skip] or list(range(2022, 2026))
    a = sum(ys[years.index(y)] for y in wa) / len(wa)
    b = sum(ys[years.index(y)] for y in wb) / len(wb)
    if a < 5: return None
    return round(b / a - 1, 3)

# Data fixes (Dec 2026 audit), from pipeline/pull4.py -> work/fix4.json. Optional: without it the build is as before.
import os, glob
FIX = json.load(open('work/fix4.json')) if os.path.exists('work/fix4.json') else {}

# D1: one-off bulk additions. A year is a bulk addition when it is more than twice the median of the three
# years either side (and 200+ papers above it), its largest source holds at least 25% of that year, and its
# three largest sources account for at least half of the excess (e.g. 282,897 of 286,808 Lexicography papers
# in 2023 are "Oxford University Press eBooks"). The yearly series is kept as it is; growth leaves the year out.
BULK = {}
for x in FIX.get('spike_checks', []):
    top = x.get('top') or ([[x['src'], x['src_name'], x['src_n']]] if x.get('src') else [])
    excess = x['n'] - x['nb_median']
    if top and top[0][2] >= 0.25 * max(1, x['count']) and sum(t[2] for t in top[:3]) >= 0.5 * excess:
        BULK.setdefault(x['id'], []).append([x['year'], x['n'], top[0][1], top[0][2]])
for v in BULK.values(): v.sort()

def bulk_fields(i, y):
    """Extra fields for a node with bulk years: bulk = [[year, papers that year, largest source, its papers]],
    g0 = growth without the bulk guard (only when a bulk year falls in a growth window)."""
    b = BULK.get(i)
    if not b: return {}
    out = {'bulk': b}
    if any(2015 <= r[0] <= 2018 or 2022 <= r[0] <= 2025 for r in b): out['g0'] = growth(y, YEARS)
    return out

def oa_share(i, y, tot, oa):
    """Open-access share of 2020-25 papers; a bulk year in that window is left out when open papers by year are known.
    Returns (share, share before the fix or None)."""
    raw = round(oa.get(i, 0) / tot[i], 3) if tot.get(i) else None
    yrs = [r[0] for r in BULK.get(i, []) if 2020 <= r[0] <= 2025]
    oy = FIX.get('oa_year', {}).get(i)
    if not yrs or oy is None: return raw, None
    keep = [x for x in range(2020, 2026) if x not in yrs]
    den = sum(y[YEARS.index(x)] for x in keep)
    return (round(sum(oy.get(str(x), 0) for x in keep) / den, 3) if den else raw), raw

# D2: citations per paper on the same papers as the counts: works whose primary topic (or subject) it is,
# published 2000-2025 (OQL "get the count and mean citations of works from 2000-2025 ... by topic").
CITE = {}
for f in sorted(glob.glob('work/cache4/oql_*_p*.json')):
    for g in json.load(open(f)).get('group_by') or []: CITE[sid(g['key'])] = g['mean_cited_by_count']
def cites(i, ent):
    if i in CITE: return round(CITE[i], 2)
    return round((ent.get('cited_by_count') or 0) / max(1, ent.get('works_count') or 1), 2)  # old basis (entity record)

# D5: exact yearly counts for keywords whose packed count had a zero (pull.py's OR-ed group-by drops keywords
# outside the top 200 co-occurring groups and records them as 0).
for k, e in FIX.get('kw_year_exact', {}).items(): R['kw_year'][k] = {int(y): v for y, v in e.items()}

domains = [{'id': sid(d['id']), 'n': d['display_name']} for d in R['domains']]
di = {d['id']: i for i, d in enumerate(domains)}
fields = [{'id': sid(f['id']), 'n': f['display_name'], 'd': di[sid(f['domain']['id'])]} for f in R['fields']]
fields.sort(key=lambda f: (f['d'], f['n']))
fi = {f['id']: i for i, f in enumerate(fields)}

subs = []
for s in R['subfields']:
    i = sid(s['id']); y = series(R['sub_year'].get(i), YEARS)
    skip = {b[0] for b in BULK.get(i, [])}
    subs.append({'id': i, 'n': s['display_name'], 'f': fi[sid(s['field']['id'])], 'y': y, 'g': growth(y, YEARS, skip),
                 'c': cites(i, s),
                 **dict(zip(('oa', 'oa0'), oa_share(i, y, R['stot'], R['soa']))), **bulk_fields(i, y)})
    if subs[-1]['oa0'] is None: subs[-1].pop('oa0')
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
    skip = {b[0] for b in BULK.get(i, [])}
    topics.append({'id': i, 'n': t['display_name'], 's': si[sid(t['subfield']['id'])], 'y': y, 'g': growth(y, YEARS, skip),
                   'c': cites(i, t), **bulk_fields(i, y),
                   **dict(zip(('oa', 'oa0'), oa_share(i, y, R['tot'], R['oa']))),
                   'desc': (t.get('description') or '').strip(), 'kw': kwl, 'tags': extra,
                   'wiki': (t.get('ids') or {}).get('wikipedia') or ''})
for t in topics:
    if t['oa0'] is None: t.pop('oa0')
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
print('bulk years: topics', sum(1 for t in topics if t.get('bulk')), 'subjects', sum(1 for x in subs if x.get('bulk')),
      '| growth changed:', sum(1 for t in topics + subs if 'g0' in t), '| citations from OQL:', sum(1 for t in topics + subs if t['id'] in CITE))
