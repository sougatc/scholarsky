"""Pack work/deep.json into data/deep.json for the atlas (lazy-loaded)."""
import json, math, collections
R = json.load(open('work/deep.json')); M = json.load(open('data/map.json'))
G, P = R['groups'], R['prof']
S, A, I, PUB = [], [], [], []; si, ai, ii, pi = {}, {}, {}, {}
def sidx(k):
    if k in si: return si[k]
    p = P.get(k);
    if not p: return None
    st = p.get('summary_stats') or {}
    si[k] = len(S); S.append({'id': k, 'n': p['display_name'], 'pub': p.get('host_organization_name') or '', 'h': st.get('h_index'), 'c2': round(st.get('2yr_mean_citedness') or 0, 2), 'w': p.get('works_count'), 'ci': p.get('cited_by_count'),
        'oa': 1 if p.get('is_oa') else 0, 'doaj': 1 if p.get('is_in_doaj') else 0, 'issn': p.get('issn_l') or '', 'url': p.get('homepage_url') or '', 'apc': p.get('apc_usd'), 'cc': p.get('country_code') or ''})
    return si[k]
import re
NOTPERSON = re.compile(r'\b(universit|universidad|universidade|università|universität|université|instituto|colegio|escuela|faculdade|facultad|ciencias|ecole|école|hochschule|institut|college|school|academy|ministry|department|centre|center|council|society|association|foundation|library|press|museum|hospital|bank|agency|organi[sz]ation|committee|group|team|editor|anonymous|unknown|journal|corporation|company|ltd|inc|gmbh|s\.a\.)', re.I)
def aidx(k):
    if k in ai: return ai[k]
    p = P.get(k)
    if not p or NOTPERSON.search(p['display_name']) or re.search(r'\([A-Z]{2,}\)|ontology', p['display_name'], re.I): return None
    st = p.get('summary_stats') or {}
    if (st.get('h_index') or 0) < 2 and (p.get('cited_by_count') or 0) < 10: return None
    inst = (p.get('last_known_institutions') or [{}])
    inst = inst[0] if inst else {}
    ai[k] = len(A); A.append({'id': k, 'n': p['display_name'], 'orcid': (p.get('orcid') or '').replace('https://orcid.org/', ''), 'h': st.get('h_index'), 'w': p.get('works_count'), 'ci': p.get('cited_by_count'),
        'inst': (inst or {}).get('display_name') or '', 'cc': (inst or {}).get('country_code') or ''})
    return ai[k]
def iidx(k):
    if k in ii: return ii[k]
    p = P.get(k)
    if not p: return None
    st = p.get('summary_stats') or {}
    ii[k] = len(I); I.append({'id': k, 'n': p['display_name'], 'cc': p.get('country_code') or '', 'ty': p.get('type') or '', 'w': p.get('works_count'), 'ci': p.get('cited_by_count'), 'h': st.get('h_index')})
    return ii[k]
def pidx(k, name):
    if k not in pi: pi[k] = len(PUB); PUB.append({'id': k, 'n': name})
    return pi[k]
def pack(o):
    out = {'n': o['a']['n'], 'nj': o['j']['n']}
    for key, fn in (('j', sidx), ('a', aidx), ('i', iidx)):
        out[key] = [[x, c] for x, c in ((fn(k), c) for k, _, c in o[key]['g'][:10]) if x is not None]
    out['p'] = [[pidx(k, nm), c] for k, nm, c in o['p']['g'][:10]]
    return out
out = {'t': {}, 's': {}}
for kind in ('s', 't'):
    for i, o in G[kind].items(): out[kind][i] = pack(o)
# atlas quartile: within each subject, among journals listed for the subject or any of its topics, by 2-year mean citedness
sub_of = {i: t['s'] for i, t in enumerate(M['topics'])}
pool = collections.defaultdict(set)
for i, o in out['s'].items(): pool[int(i)].update(x for x, _ in o['j'])
for i, o in out['t'].items(): pool[sub_of[int(i)]].update(x for x, _ in o['j'])
quart = {}
for s, js in pool.items():
    js = sorted(js, key=lambda x: -S[x]['c2'])
    n = len(js)
    if n < 8: continue
    for r, x in enumerate(js): quart.setdefault(x, {})[s] = [1 + (4 * r) // n, r + 1, n]
for x, q in quart.items(): S[x]['q'] = q
cover = len(out['t']) / sum(1 for t in M['topics'] if sum(t['y']) > 0)
D = {'S': S, 'A': A, 'I': I, 'P': PUB, 'g': out, 'cover': round(cover, 3), 'pulled': '16 Dec 2026', 'years': '2015–2025'}
s = json.dumps(D, separators=(',', ':'), ensure_ascii=False)
open('data/deep.json', 'w').write(s)
print('journals', len(S), 'scholars', len(A), 'inst', len(I), 'publishers', len(PUB), 'topics', len(out['t']), 'subjects', len(out['s']), 'cover', round(cover, 3), 'size MB', round(len(s) / 1e6, 2))
