"""Pack work/cuts.json into data/cuts.json (lazy-loaded lenses and research profile)."""
import json
R = json.load(open('work/cuts.json')); M = json.load(open('data/map.json'))
CN, SDG, FUND, DES = {}, {}, {}, {}
out = {'t': {}, 's': {}}
r4 = lambda x: None if x is None else round(x, 4)
for kind in ('t', 's'):
    for i, o in R[kind].items():
        n = max(1, o['n']); CN.update(o.get('ccnames', {})); SDG.update(o.get('sdgnames', {})); FUND.update(o.get('fundnames', {})); DES.update(o.get('designnames', {}))
        en = o['lang'].get('en', 0); known = sum(o['lang'].values())
        books = sum(v for k, v in o['type'].items() if k in ('book', 'book-chapter'))
        top = o['top'].get('true', 0); tk = top + o['top'].get('false', 0)
        # D3: author-country shares use the same base as the other affiliation-based shares (papers with a known
        # affiliation), keep 5 decimals and drop no small share. 'cclo' (only when OpenAlex's group-by stopped at 200
        # countries) is the smallest share listed: a country not listed is below it, not zero.
        ccb = max(1, n - int((o.get('ncc') or {}).get('0', 0))) if 'ncc' in o else n
        e = {'n': o['n'], 'cc': {k: round(v / ccb, 5) for k, v in o['cc'].items() if v > 0},
             'cclo': round(min(o['cc'].values()) / ccb, 5) if len(o['cc']) >= 200 else None,
             'ne': r4(1 - en / known) if known else None, 'bk': r4(books / n), 'top': r4(top / tk) if tk else None,
             'sdg': {k: round(v / n, 4) for k, v in o['sdg'].items()}}
        if 'ncc' in o:
            ncc = {int(k): v for k, v in o['ncc'].items()}; aff = max(1, n - ncc.get(0, 0))
            team = {int(k): v for k, v in o['team'].items()}; named = sum(v for k, v in team.items() if k >= 1)
            sec = o['sector']; t1 = o['top1'].get('true', 0); t1k = t1 + o['top1'].get('false', 0)
            e.update({'gs': r4(o['gs'].get('true', 0) / aff), 'intl': r4(sum(v for k, v in ncc.items() if k >= 2) / aff),
                      'ind': r4(sec.get('company', 0) / aff), 'gov': r4(sec.get('government', 0) / aff), 'ngo': r4(sec.get('nonprofit', 0) / aff),
                      'solo': r4(team.get(1, 0) / named) if named else None, 'team': round(sum(min(k, 40) * v for k, v in team.items() if k >= 1) / named, 2) if named else None,
                      'top1': r4(t1 / t1k) if t1k else None, 'ai': o['ai'].get('true', 0), 'aff': aff,
                      'oa': {k: r4(v / n) for k, v in o['oa'].items()},
                      'dia': r4(o['oa'].get('diamond', 0) / n),
                      'des': sorted(([k, v] for k, v in o['design'].items()), key=lambda x: -x[1])[:6],
                      'fund': sorted(([k, v] for k, v in o['fund'].items()), key=lambda x: -x[1])[:10]})
        out[kind][i] = e
# D9: keep names only for funders that appear in a list (the raw dictionary also names every co-funder seen)
shown = {k for kind in out for e in out[kind].values() for k, _ in e.get('fund', [])}
FUND = {k: v for k, v in FUND.items() if k in shown}
total = sum(1 for t in M['topics'] if sum(t['y']) > 0)
cover = sum(1 for e in out['t'].values() if 'gs' in e) / total
s = json.dumps({'g': out, 'cn': CN, 'sdg': SDG, 'fund': FUND, 'des': DES, 'cover': round(cover, 3)}, separators=(',', ':'), ensure_ascii=False)
open('data/cuts.json', 'w').write(s); print('topics', len(out['t']), 'subjects', len(out['s']), 'countries', len(CN), 'funders', len(FUND), 'cover', round(cover, 3), 'MB', round(len(s) / 1e6, 2))
