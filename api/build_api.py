"""Build the ScholarSky public API files from data/*.json.

Writes small, pre-split JSON files to api/dist/v1/ so the Cloudflare Worker (worker/) can answer every
request by reading one small file: no large parse, tiny CPU time.

    python3 api/build_api.py            # from the repository root

Layout of api/dist/v1/:
    index.json                    meta, totals, endpoint list
    topics.json                   every topic, one line each
    subjects.json                 every subject in the social sciences and humanities
    facts.json                    the Surprise me facts
    lenses.json                   lens names, country names, UN goal names
    topics/<T-id>.json            one topic: numbers, years, keywords, related topics, layers, research profile
    subjects/<subject-id>.json    one subject, same shape
    entities/<kind>/<bucket>.json journals (S), scholars (A), institutions (I), publishers (P); bucket = id % 64
    search/<prefix>.json          search shards keyed by the first three letters of each word (3+ letters, common words skipped)
"""
import json, os, re, shutil, unicodedata
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data')
OUT = os.path.join(ROOT, 'api', 'dist', 'v1')
SITE = 'https://curios-stuff.org/resources/scholarsky/'
OA = 'https://openalex.org/'
BUCKETS = 64
STOP = {'the', 'and', 'for', 'des', 'les', 'del', 'der', 'die', 'und', 'von', 'with', 'from', 'una', 'los', 'las'}

M = json.load(open(os.path.join(DATA, 'map.json')))
D = json.load(open(os.path.join(DATA, 'deep.json')))
C = json.load(open(os.path.join(DATA, 'cuts.json')))
SC = json.load(open(os.path.join(DATA, 'search-core.json')))
SP = json.load(open(os.path.join(DATA, 'search-people.json')))
YEARS = M['meta']['years']
T, S, F, DOM = M['topics'], M['subs'], M['fields'], M['domains']
J, A, I, P = D['S'], D['A'], D['I'], D['P']
FUND = C['fund']


def norm(s):
    s = unicodedata.normalize('NFKD', str(s)).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def r(x, n=4):
    return None if x is None else round(x, n)


def bucket(eid):
    return int(re.sub(r'\D', '', eid) or 0) % BUCKETS


def write(path, obj):
    p = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))


def ssh_topic(i):
    return str(i) in D['g']['t']


def subj_brief(si):
    s = S[si]
    return {'id': s['id'], 'name': s['n'], 'field': F[s['f']]['n']}


def journal(j, cnt=None, si=None):
    x = J[j]
    o = {'id': x['id'], 'name': x['n'], 'publisher': x.get('pub') or None, 'h_index': x.get('h'),
         'citations_per_paper_2yr': x.get('c2'), 'works': x.get('w'), 'cited_by': x.get('ci'),
         'open_access': bool(x.get('oa')), 'doaj': bool(x.get('doaj')), 'issn': x.get('issn'),
         'country': x.get('cc'), 'apc_usd': x.get('apc'), 'homepage': x.get('url'), 'openalex': OA + x['id']}
    if cnt is not None: o['papers'] = cnt
    if si is not None:
        q = (x.get('q') or {}).get(str(si))
        o['atlas_quartile'] = None if (x.get('nq') or not q) else {'quartile': 'Q%d' % q[0], 'position': q[1], 'of': q[2], 'note': 'Calculated by ScholarSky from OpenAlex citations; not an official Scimago or Clarivate quartile'}
    return o


def scholar(a, cnt=None):
    x = A[a]
    o = {'id': x['id'], 'name': x['n'], 'institution': x.get('inst'), 'country': x.get('cc'), 'orcid': x.get('orcid'),
         'h_index': x.get('h'), 'works': x.get('w'), 'cited_by': x.get('ci'), 'openalex': OA + x['id']}
    if cnt is not None: o['papers'] = cnt
    return o


def inst(i, cnt=None):
    x = I[i]
    o = {'id': x['id'], 'name': x['n'], 'country': x.get('cc'), 'type': x.get('ty'), 'works': x.get('w'),
         'cited_by': x.get('ci'), 'h_index': x.get('h'), 'openalex': OA + x['id']}
    if cnt is not None: o['papers'] = cnt
    return o


def pub(p, cnt=None):
    x = P[p]
    o = {'id': x['id'], 'name': x['n'], 'openalex': OA + x['id']}
    if cnt is not None: o['papers'] = cnt
    return o


def profile(cu):
    if not cu: return None
    out = {'papers_2015_2025': cu.get('n'), 'papers_with_known_affiliation': cu.get('aff')}
    for k, lab in [('ne', 'share_not_in_english'), ('bk', 'share_books_and_chapters'), ('top', 'share_top_10pct_cited'),
                   ('top1', 'share_top_1pct_cited'), ('gs', 'share_global_south_institution'), ('intl', 'share_international_collaboration'),
                   ('ind', 'share_industry_author'), ('gov', 'share_government_author'), ('ngo', 'share_nonprofit_author'),
                   ('solo', 'share_single_author'), ('dia', 'share_diamond_open_access'), ('team', 'mean_authors_per_paper'), ('ai', 'papers_disclosing_ai_use')]:
        if k in cu: out[lab] = cu[k]
    if cu.get('oa'): out['open_access_routes'] = cu['oa']
    if cu.get('cc'):
        out['author_countries'] = [{'country': k, 'name': C['cn'].get(k, k), 'share': v} for k, v in sorted(cu['cc'].items(), key=lambda z: -z[1])[:25]]
        out['author_countries_note'] = 'Share of papers with a known affiliation that have at least one author in the country'
    if cu.get('sdg'):
        out['un_goals'] = [{'goal': int(k), 'name': C['sdg'].get(k, k), 'share': v} for k, v in sorted(cu['sdg'].items(), key=lambda z: -z[1])]
    if cu.get('des'):
        out['study_designs'] = [{'design': C['des'].get(k, k), 'papers': n} for k, n in cu['des']]
    return out


def brief(o, keep):
    return {k: o[k] for k in keep if o.get(k) is not None}


def layers(g, cu, si=None):
    if not g: return None
    JK = ('id', 'name', 'publisher', 'papers', 'h_index', 'atlas_quartile', 'open_access')
    AK = ('id', 'name', 'institution', 'country', 'papers', 'h_index', 'combined_profiles')
    IK = ('id', 'name', 'country', 'type', 'papers')
    return {
        'window': '2015-2025',
        'note': 'The most active in this topic or subject by papers recorded in OpenAlex. Recognised, not ranked: lists show activity, not quality.',
        'journals': [brief(journal(j, n, si), JK) for j, n, *_ in g.get('j', [])],
        'scholars': [brief(dict(scholar(a, n), **({'combined_profiles': rest[0]} if rest else {})), AK) for a, n, *rest in g.get('a', [])],
        'institutions': [brief(inst(i, n), IK) for i, n, *_ in g.get('i', [])],
        'publishers': [{'id': P[p]['id'], 'name': P[p]['n'], 'papers': n} for p, n, *_ in g.get('p', [])],
        'funders': [{'id': fid, 'name': FUND.get(fid, fid), 'papers': n} for fid, n in (cu or {}).get('fund', [])],
        'profiles': 'Full profiles: /v1/journals/{id}, /v1/scholars/{id}, /v1/institutions/{id}, /v1/publishers/{id}',
    }


def years(y):
    return {str(yr): v for yr, v in zip(YEARS, y)}


def bulk(b):
    return [{'year': x[0], 'papers_that_year': x[1], 'source': x[2], 'source_papers': x[3]} for x in b] if b else None


# related topics from the link list
rel = defaultdict(list)
for a, b, w in M['tl']:
    rel[a].append((b, w)); rel[b].append((a, w))

if os.path.exists(OUT): shutil.rmtree(OUT)
os.makedirs(OUT)

# inverse index: entity -> where it is active
where = {k: defaultdict(list) for k in 'SAIP'}
for scope, store in (('topic', D['g']['t']), ('subject', D['g']['s'])):
    for key, g in store.items():
        node = T[int(key)] if scope == 'topic' else S[int(key)]
        ref = {'type': scope, 'id': node['id'], 'name': node['n']}
        for code, lk in (('S', 'j'), ('A', 'a'), ('I', 'i'), ('P', 'p')):
            for e in g.get(lk, []):
                where[code][e[0]].append(dict(ref, papers=e[1]))

topic_rows, subj_rows = [], []
for i, t in enumerate(T):
    if not ssh_topic(i): continue
    s = S[t['s']]
    base = round(sum(t['y'][YEARS.index(y)] for y in range(2015, 2019)) / 4)
    row = {'id': t['id'], 'name': t['n'], 'subject': s['n'], 'field': F[s['f']]['n'], 'papers_2025': t['y'][-1], 'papers_a_year_2015_2018': base,
           'growth': t.get('g'), 'citations_per_paper': t.get('c'), 'open_access_share': t.get('oa')}
    topic_rows.append(row)
    full = dict(row)
    full.update({
        'description': t.get('desc'), 'wikipedia': t.get('wiki'), 'subject_id': s['id'], 'papers_by_year': years(t['y']),
        'growth_definition': 'Average papers a year in 2022-25 against 2015-18, leaving out one-off bulk additions',
        'one_off_bulk_additions': bulk(t.get('bulk')),
        'keywords': [M['kws'][k]['n'] for k in t.get('kw', [])][:12], 'tags': t.get('tags'),
        'related_topics': [{'id': T[b]['id'], 'name': T[b]['n'], 'shared_papers': w} for b, w in sorted(rel[i], key=lambda z: -z[1])[:8]],
        'layers': layers(D['g']['t'].get(str(i)), C['g']['t'].get(str(i)), t['s']),
        'research_profile': profile(C['g']['t'].get(str(i))),
        'links': {'scholarsky': SITE + '#s=t%d' % i, 'openalex': OA + t['id']},
    })
    write('topics/%s.json' % t['id'], full)

for si, s in enumerate(S):
    if str(si) not in D['g']['s']: continue
    row = {'id': s['id'], 'name': s['n'], 'field': F[s['f']]['n'], 'papers_2025': s['y'][-1], 'growth': s.get('g'),
           'citations_per_paper': s.get('c'), 'open_access_share': s.get('oa'),
           'topics': sum(1 for i, t in enumerate(T) if t['s'] == si and ssh_topic(i))}
    subj_rows.append(row)
    full = dict(row)
    full.update({'papers_by_year': years(s['y']), 'one_off_bulk_additions': bulk(s.get('bulk')),
                 'topic_list': [{'id': t['id'], 'name': t['n'], 'papers_2025': t['y'][-1]} for i, t in enumerate(T) if t['s'] == si and ssh_topic(i)],
                 'layers': layers(D['g']['s'].get(str(si)), C['g']['s'].get(str(si)), si),
                 'research_profile': profile(C['g']['s'].get(str(si))),
                 'links': {'scholarsky': SITE + '#s=s%d' % si, 'openalex': 'https://openalex.org/subfields/' + s['id']}})
    write('subjects/%s.json' % s['id'], full)

# entity shards
for code, arr, fn in (('S', J, journal), ('A', A, scholar), ('I', I, inst), ('P', P, pub)):
    shards = defaultdict(dict)
    for k, x in enumerate(arr):
        o = fn(k); o['active_in'] = sorted(where[code][k], key=lambda z: -z['papers'])
        shards[bucket(x['id'])][x['id']] = o
    for b, d in shards.items():
        write('entities/%s/%d.json' % (code, b), d)

# search shards: [type, id, name, extra]
entries = []
for i, t in enumerate(T):
    if ssh_topic(i): entries.append(('topic', t['id'], t['n'], S[t['s']]['n']))
for si, s in enumerate(S):
    if str(si) in D['g']['s']: entries.append(('subject', s['id'], s['n'], F[s['f']]['n']))
seen_kw = set()
for k in M['kws']:
    if k['t']:
        seen_kw.add(norm(k['n'])); entries.append(('keyword', T[k['t'][0]]['id'], k['n'], 'main topic: ' + T[k['t'][0]]['n']))
for n, ts in zip(SC['w']['n'], SC['w']['t']):
    if norm(n) in seen_kw or not ts: continue
    entries.append(('keyword', T[ts[0]]['id'], n, 'main topic: ' + T[ts[0]]['n']))
for x in J: entries.append(('journal', x['id'], x['n'], x.get('pub') or ''))
for x in A: entries.append(('scholar', x['id'], x['n'], x.get('inst') or ''))
for x in I: entries.append(('institution', x['id'], x['n'], x.get('cc') or ''))
for x in P: entries.append(('publisher', x['id'], x['n'], ''))
fseen = set()
for g in list(C['g']['t'].values()) + list(C['g']['s'].values()):
    for fid, _ in g.get('fund', []):
        if fid not in fseen: fseen.add(fid); entries.append(('funder', fid, FUND.get(fid, fid), ''))
shards = defaultdict(list)
for e in entries:
    toks = set(w[:3] for w in norm(e[2]).split() if len(w) >= 3 and w not in STOP)
    for p in toks: shards[p].append(list(e) if e[3] else list(e[:3]))
for p, lst in shards.items():
    write('search/%s.json' % p, lst)

write('topics.json', topic_rows)
write('subjects.json', subj_rows)
write('facts.json', [{'id': f['id'], 'kind': f['k'], 'text': f['t']} for f in M['facts']])
write('lenses.json', {'countries': C['cn'], 'un_goals': C['sdg'], 'study_designs': C['des']})
index = {
    'name': 'ScholarSky API', 'version': 'v1', 'data_retrieved': M['meta']['built'], 'source': 'OpenAlex (CC0)',
    'licence': 'Data CC0 1.0. Please credit OpenAlex and ScholarSky (curios-stuff.org).',
    'docs': 'https://github.com/sougatc/scholarsky/blob/main/docs/API.md',
    'totals': {'topics': len(topic_rows), 'subjects': len(subj_rows), 'journals': len(J), 'scholars': len(A),
               'institutions': len(I), 'publishers': len(P), 'funders': len(fseen), 'facts': len(M['facts']), 'search_entries': len(entries)},
    'endpoints': ['/v1/topics', '/v1/topics/{topic_id}', '/v1/subjects', '/v1/subjects/{subject_id}',
                  '/v1/journals/{id}', '/v1/scholars/{id}', '/v1/institutions/{id}', '/v1/publishers/{id}',
                  '/v1/search?q=', '/v1/rank?metric=&field=&subject=&order=&limit=', '/v1/compare?topics=', '/v1/facts', '/v1/lenses',
                  '/v1/files/{map|deep|cuts}.json', '/mcp'],
    'disclaimer': 'For exploring, not for judging: lists show activity, not merit, and must not be used to rank, hire, promote, fund or evaluate people or organisations. https://github.com/sougatc/scholarsky/blob/main/DISCLAIMER.md',
}
write('index.json', index)
nfiles = sum(len(fs) for _, _, fs in os.walk(OUT)); size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(OUT) for f in fs)
big = max(((os.path.getsize(os.path.join(d, f)), os.path.join(d, f)) for d, _, fs in os.walk(OUT) for f in fs))
print('files', nfiles, 'MB', round(size / 1e6, 1), 'largest', big[0] // 1024, 'KB', os.path.relpath(big[1], OUT), '| totals', index['totals'])
