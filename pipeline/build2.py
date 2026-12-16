"""Pack work/deep.json into data/deep.json for the atlas (lazy-loaded)."""
import json, math, collections, re
R = json.load(open('work/deep.json')); M = json.load(open('data/map.json'))
G, P = R['groups'], R['prof']
S, A, I, PUB = [], [], [], []; si, ai, ii, pi = {}, {}, {}, {}
def first_url(u):
    """D11: a few homepages arrive as a set literal '{http://a,http://b}'; keep the first address."""
    u = (u or '').strip()
    if u.startswith('{'): u = u.strip('{}').split(',')[0].strip().strip('"')
    return u if u.startswith('http') else ''
# Sources typed "journal" by OpenAlex that are not journals: conference abstracts, encyclopedia sections,
# news outlets, review digests, working-paper series and repositories. Left out of journal lists and quartiles.
NOTJOURNAL = re.compile(r'(?i)annual meeting|annual cong|world congress|international congress|congress of\b|congressional research|\bconference\b|symposium|encyclop|\| .*\blaw\b|'
                        r'working papers?\b|discussion papers?\b|\bwp\b|repositor|\bnews\b|^(?!ieee).*magazine|newspaper|\bfox\d|'
                        r'reviews online|choice reviews|civil war book review|^the \d+(st|nd|rd|th) |\bcongress[oi]|^anais do ')
def sidx(k):
    if k in si: return si[k]
    p = P.get(k);
    if not p or NOTJOURNAL.search(p['display_name']): return None
    st = p.get('summary_stats') or {}
    si[k] = len(S); S.append({'id': k, 'n': p['display_name'], 'pub': p.get('host_organization_name') or '', 'h': st.get('h_index'), 'c2': round(st.get('2yr_mean_citedness') or 0, 2), 'c2raw': st.get('2yr_mean_citedness') or 0, 'w': p.get('works_count'), 'ci': p.get('cited_by_count'),
        'oa': 1 if p.get('is_oa') else 0, 'doaj': 1 if p.get('is_in_doaj') else 0, 'issn': p.get('issn_l') or '', 'url': first_url(p.get('homepage_url')), 'apc': p.get('apc_usd'), 'cc': p.get('country_code') or ''})
    return si[k]
import re
# D8 and entity quality. Stems that start a word (universit…, institut…) match as prefixes; short words need a
# boundary on both sides, so "Banks", "İnce", "Presser", "Staffan" or "Tausendpfund" are kept as people.
NOTPERSON = re.compile(r"(?i)\b(universit|universidad|universidade|institut|colegio|escuela|faculdade|facultad|hochschule|minist[eèé]?r|"
    r"departament|department|organi[sz]a|associa[tç]|foundation|fundaci|corporation|committee|comit[eé]|council|societ[yéà]|"
    r"editorial|redac|reda[cç][aã]o|anonym|directorat|legislat|parliament|secretar|statisti|commissariat|congres|tribunal|"
    r"conselh|consejo|rectorad|defensor|catalog)"
    r"|\b(college|school|academy|academia|ecole|école|centre|center|librar(y|ies)|press|museum|museo|museoa|hospital|bank|banco|banca|"
    r"agency|group|team|staff|editors?|journal|company|ltd|inc|gmbh|llc|pty|unknown|office|bureau|senate|assembly|authors|"
    r"government|gobierno|commission|board|united nations|nations unies|naciones unidas|na[cç][oõ]es unidas|un|oecd|imf|monetary fund|eurostat|unesco|unicef|cedefop|nasa|npm|the fed|defence|"
    r"court of|auditors|attorney|oireachtas|health service|consulting|archives?|collections?|website|media services|danchurchaid|"
    r"opencitations|sin autor|autors varis|various|exam question|equip[eo]|equipe|propylaeum|fachredaktion|daily|news|e\.\s?v|s\.a)\b"
    r"|trainee|университет|університет|институт|інститут|академ|ліга|редакц|статья|研究所|研究院|大学|機構|協会|学会|委員会|センター|通信|연구원|대학|위원회")
def is_org(name):
    n = name.strip()
    return bool(NOTPERSON.search(n) or re.search(r'\([A-Z]{2,}\)', n) or re.search(r'ontology', n, re.I) or
                (re.fullmatch(r'[A-Z0-9&\.\- ]{2,}', n) and ' ' not in n.strip('. ')) or  # bare acronyms: IFAO, EFA, OECD
                (' ' not in n and re.search(r'[a-z]', n) and n == n.lower()))  # a single lower-case word ("bishop", "nasa") is not a display name
# Historical writers whose names collect editions and reprints (profiles with an ORCID or under 2,000 works,
# which the merged-profile rule below misses).
HISTORICAL = {'charles dickens', 'william shakespeare', 'francois-marie arouet', 'voltaire', 'a. w. n. pugin', 'george meredith',
              'thomas duffus hardy', 'frances fanny burney', 'fanny burney', 'james hogg', 'richard cobden', 'nathan dane',
              'john c. jay', 'walther holtzmann', 'jane austen', 'karl marx', 'friedrich engels', 'immanuel kant', 'sigmund freud',
              'friedrich nietzsche', 'johann wolfgang von goethe', 'leo tolstoy', 'mark twain', 'walt whitman', 'thomas hobbes',
              'jean-jacques rousseau', 'david hume', 'edmund burke', 'thomas carlyle', 'john ruskin', 'claiborne de b. pell'}
import unicodedata
def norm(name):
    """Case- and accent-insensitive name key; keeps non-Latin letters."""
    t = ''.join(ch for ch in unicodedata.normalize('NFKD', name) if not unicodedata.combining(ch)).casefold()
    return re.sub(r'\s+', ' ', re.sub(r'[^\w\. -]', ' ', t)).strip()
def not_person(p):
    """Why an author profile is left out of scholar lists, or None to keep it."""
    name = p['display_name']; st = p.get('summary_stats') or {}
    w = p.get('works_count') or 0; ci = p.get('cited_by_count') or 0
    if is_org(name): return 'organisation'
    if norm(name) in HISTORICAL: return 'historical'
    if w >= 2000 and ci / max(1, w) < 0.3 and not p.get('orcid'): return 'merged'  # thousands of works, almost no citations
    if (st.get('h_index') or 0) < 2 and ci < 10: return 'low'
    return None
def aidx(k):
    if k in ai: return ai[k]
    p = P.get(k)
    if not p or not_person(p): return None
    st = p.get('summary_stats') or {}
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
def inst_of(k):
    p = P.get(k) or {}; li = p.get('last_known_institutions') or [{}]
    return ((li[0] if li else {}) or {}).get('id') or ''
def scholars(g):
    """D7: up to 10 scholars from the 12 pulled, after filtering (no longer cut to 10 first).
    Same-name profiles in one list are merged when they share an institution, or one has no ORCID or no
    institution: counts are added and the extra OpenAlex IDs kept as a third element [index, papers, [ids]]."""
    out = []  # [OpenAlex id, papers, merged ids]
    for k, _, c in g:
        p = P.get(k)
        if not p or not_person(p): continue
        twin = next((e for e in out if norm(P[e[0]]['display_name']) == norm(p['display_name']) and
                     (inst_of(e[0]) == inst_of(k) or not P[e[0]].get('orcid') or not p.get('orcid') or not inst_of(k) or not inst_of(e[0]))), None)
        if twin: twin[1] += c; twin[2].append(k); continue
        out.append([k, c, []])
    out.sort(key=lambda e: -e[1])
    out = [[aidx(k), c] + ([m] if m else []) for k, c, m in out[:10]]  # register only the 10 kept
    return out[:10]
FIX4 = json.load(open('work/fix4.json')) if __import__('os').path.exists('work/fix4.json') else {}
PUBJ = FIX4.get('pubj') or {}
A50 = FIX4.get('a50') or {}  # top 50 authors for lists still short after filtering (pull4.py authors)
for k, v in (FIX4.get('aprof') or {}).items(): P.setdefault(k, v)
def pack(o, kind=None, i=None):
    out = {'n': o['a']['n'], 'nj': o['j']['n']}
    ok = {'j': lambda k: P.get(k) and not NOTJOURNAL.search(P[k]['display_name']), 'i': lambda k: P.get(k)}
    for key, fn in (('j', sidx), ('i', iidx)):  # back-fill from the 12 pulled; register only the 10 kept
        out[key] = [[fn(k), c] for k, _, c in [e for e in o[key]['g'] if ok[key](e[0])][:10]]
    a50 = (A50.get(kind) or {}).get(str(i))
    out['a'] = scholars(a50['g'] if a50 else o['a']['g'])
    # D6: publishers of the journals only (pull4.py), when available; else the old venue-publisher list
    pg = (PUBJ.get(kind) or {}).get(str(i))
    out['p'] = [[pidx(k, nm), c] for k, nm, c in (pg['g'] if pg else o['p']['g'])[:10]]
    if pg: out['np'] = pg['n']
    return out
out = {'t': {}, 's': {}}
for kind in ('s', 't'):
    for i, o in G[kind].items(): out[kind][i] = pack(o, kind, i)
# atlas quartile: within each subject, among journals listed for the subject or any of its topics, by 2-year mean citedness
sub_of = {i: t['s'] for i, t in enumerate(M['topics'])}
pool = collections.defaultdict(set)
for i, o in out['s'].items(): pool[int(i)].update(x for x, _ in o['j'])
for i, o in out['t'].items(): pool[sub_of[int(i)]].update(x for x, _ in o['j'])
quart = {}
# D4: journals with no 2-year citation figure (no papers or no citations in the last two years: renamed, ceased
# or paused titles) are not ranked; they get 'nq': 1 ("not enough recent papers") instead of a forced Q4.
# Ranking uses the unrounded figure, and equal figures share a rank and a quartile.
for x in range(len(S)):
    if not S[x]['c2raw']: S[x]['nq'] = 1
for s, js in pool.items():
    js = sorted((x for x in js if S[x]['c2raw'] > 0), key=lambda x: -S[x]['c2raw'])
    n = len(js)
    if n < 8: continue
    r0 = 0
    for r, x in enumerate(js):
        if r and S[x]['c2raw'] != S[js[r - 1]]['c2raw']: r0 = r
        quart.setdefault(x, {})[s] = [1 + (4 * r0) // n, r0 + 1, n]
for x, q in quart.items(): S[x]['q'] = q
for x in S: x.pop('c2raw', None)
cover = len(out['t']) / sum(1 for t in M['topics'] if sum(t['y']) > 0)
D = {'S': S, 'A': A, 'I': I, 'P': PUB, 'g': out, 'cover': round(cover, 3), 'pulled': '16 Dec 2026', 'years': '2015–2025'}
s = json.dumps(D, separators=(',', ':'), ensure_ascii=False)
open('data/deep.json', 'w').write(s)
print('journals', len(S), 'scholars', len(A), 'inst', len(I), 'publishers', len(PUB), 'topics', len(out['t']), 'subjects', len(out['s']), 'cover', round(cover, 3), 'size MB', round(len(s) / 1e6, 2))
