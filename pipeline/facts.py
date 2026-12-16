"""Generate 'Surprise me' facts from the atlas data. Every number is computed here from map data,
and every fact carries the view settings that show it."""
import math

YEARS = list(range(2000, 2026)); KY = list(range(2010, 2026))
N = lambda x: f'{int(round(x)):,}'
P = lambda g: f'{round(g * 100):,}%'
avg = lambda ys, yrs, a, b: sum(ys[yrs.index(y)] for y in range(a, b + 1)) / (b - a + 1)

def make(D, raw_topic_links):
    T, S, F, K = D['topics'], D['subs'], D['fields'], D['kws']
    fname = lambda f: F[f]['n']
    tf = lambda t: S[t['s']]['f']
    out = []
    def add(text, kind, **v):
        out.append({'t': text, 'k': kind, **v})

    live = [t for t in T if sum(t['y'])]
    subjects = sorted({t['s'] for t in live})
    # A. per subject
    for s in subjects:
        ts = [t for t in live if t['s'] == s]
        sn = S[s]['n']; f = S[s]['f']
        big = max(ts, key=lambda t: t['y'][-1])
        if big['y'][-1] >= 200:
            add(f'The biggest topic in {sn} is "{big["n"]}", with {N(big["y"][-1])} papers in 2025.', 'Biggest', v='topics', c='subject', f=f, s=s, focus=f't{big["i"]}')
        grow = [t for t in ts if t['g'] is not None and avg(t['y'], YEARS, 2022, 2025) >= 300]
        if len(grow) >= 3:
            g = max(grow, key=lambda t: t['g'])
            if g['g'] > 0.25:
                add(f'"{g["n"]}" is the fastest-growing topic in {sn}: from about {N(avg(g["y"], YEARS, 2015, 2018))} papers a year in 2015–18 to {N(avg(g["y"], YEARS, 2022, 2025))} in 2022–25.', 'Growing', v='topics', c='growth', f=f, s=s, focus=f't{g["i"]}')
        shr = [t for t in ts if t['g'] is not None and avg(t['y'], YEARS, 2015, 2018) >= 300]
        if len(shr) >= 3:
            g = min(shr, key=lambda t: t['g'])
            if g['g'] < -0.1:
                add(f'"{g["n"]}" is shrinking fastest in {sn}: from about {N(avg(g["y"], YEARS, 2015, 2018))} papers a year in 2015–18 to {N(avg(g["y"], YEARS, 2022, 2025))} in 2022–25.', 'Shrinking', v='topics', c='growth', f=f, s=s, focus=f't{g["i"]}')
    # B. per field
    for f in sorted({tf(t) for t in live}):
        ts = [t for t in live if tf(t) == f]
        c = [t for t in ts if t['tot'] >= 5000]
        if c:
            m = max(c, key=lambda t: t['c'])
            add(f'In {fname(f)}, "{m["n"]}" has the most citations per paper: {m["c"]} on average, across all years.', 'Most cited', v='topics', c='cites', f=f, focus=f't{m["i"]}')
        o = [t for t in ts if t['oa'] is not None and sum(t['y'][-6:]) >= 3000]
        if o:
            hi = max(o, key=lambda t: t['oa']); lo = min(o, key=lambda t: t['oa'])
            add(f'In {fname(f)}, "{hi["n"]}" is the most open topic: {round(hi["oa"] * 100)}% of its 2020–25 papers are free to read.', 'Open access', v='topics', c='oa', f=f, focus=f't{hi["i"]}')
            add(f'In {fname(f)}, "{lo["n"]}" is the least open topic: only {round(lo["oa"] * 100)}% of its 2020–25 papers are free to read.', 'Open access', v='topics', c='oa', f=f, focus=f't{lo["i"]}')
        new = [t for t in ts if sum(t['y'][:15]) < 0.05 * sum(t['y']) and t['y'][-1] >= 300]
        if new:
            m = max(new, key=lambda t: t['y'][-1])
            add(f'"{m["n"]}" barely existed before 2015, yet had {N(m["y"][-1])} papers in 2025, the largest new topic in {fname(f)}.', 'New', v='topics', c='growth', f=f, tr='new', focus=f't{m["i"]}')
    # C. long-run change and peaks
    lr = [t for t in live if t['y'][0] >= 150 and t['y'][-1] > 0]
    for t in sorted(lr, key=lambda t: -t['y'][-1] / t['y'][0])[:15]:
        add(f'"{t["n"]}" grew from {N(t["y"][0])} papers in 2000 to {N(t["y"][-1])} in 2025, about {round(t["y"][-1] / t["y"][0])} times as many.', 'Since 2000', v='topics', c='growth', focus=f't{t["i"]}')
    pk = []
    for t in live:
        m = max(t['y'][:-1]); yr = YEARS[t['y'].index(m)]
        if yr <= 2016 and m >= 800 and t['y'][-1] < 0.6 * m: pk.append((t['y'][-1] / m, t, yr, m))
    for _, t, yr, m in sorted(pk, key=lambda x: x[0])[:20]:
        add(f'"{t["n"]}" peaked in {yr} with {N(m)} papers; in 2025 it had {N(t["y"][-1])}.', 'Peaked', v='topics', c='growth', y=yr, focus=f't{t["i"]}')
    # D. bridges between fields (directed: papers whose main topic is a, also tagged b)
    idx = {t['id']: t for t in T}
    br = []
    for a, lst in raw_topic_links.items():
        ta = idx.get(a)
        if not ta: continue
        for b, w in lst:
            tb = idx.get(b)
            if tb and tf(ta) != tf(tb): br.append((w, ta, tb))
    seen = set()
    for w, ta, tb in sorted(br, key=lambda x: -x[0]):
        key = tuple(sorted((ta['i'], tb['i'])))
        if key in seen: continue
        seen.add(key)
        add(f'{N(w)} papers about "{ta["n"]}" ({fname(tf(ta))}) are also tagged "{tb["n"]}" ({fname(tf(tb))}), one of the strongest bridges between fields.', 'Bridge', v='topics', c='field', focus=f't{ta["i"]}', hl=[f't{ta["i"]}', f't{tb["i"]}'])
        if len(seen) >= 30: break
    # E. keywords
    ks = [k for k in K if not k.get('sp') and k['t']]
    rise = sorted([k for k in ks if k['g'] is not None and k['y'][-1] >= 300], key=lambda k: -k['g'])
    for k in rise[:25]:
        add(f'Papers tagged "{k["n"]}" went from about {N(avg(k["y"], KY, 2015, 2018))} a year in 2015–18 to {N(avg(k["y"], KY, 2022, 2025))} in 2022–25.', 'Keyword rising', v='keywords', c='growth', focus=f'k{k["i"]}')
    for k in sorted([k for k in ks if k['g'] is not None], key=lambda k: k['g'])[:15]:
        add(f'Papers tagged "{k["n"]}" fell from about {N(avg(k["y"], KY, 2015, 2018))} a year in 2015–18 to {N(avg(k["y"], KY, 2022, 2025))} in 2022–25.', 'Keyword fading', v='keywords', c='growth', focus=f'k{k["i"]}')
    kp = []
    for k in ks:
        m = max(k['y'][:-1]); yr = KY[k['y'].index(m)]
        if yr <= 2023 and m >= 1500 and k['y'][-1] < 0.7 * m: kp.append((k['y'][-1] / m, k, yr, m))
    for _, k, yr, m in sorted(kp, key=lambda x: x[0])[:15]:
        add(f'The keyword "{k["n"]}" peaked in {yr} with {N(m)} papers and was down to {N(k["y"][-1])} in 2025.', 'Keyword peak', v='keywords', c='growth', y=max(yr, 2010), focus=f'k{k["i"]}')
    # F. universe
    dom_sum = lambda d, j: sum(s['y'][j] for s in S if F[s['f']]['d'] == d)
    for d, dd in enumerate(D['domains']):
        a = dom_sum(d, 0) / max(1, sum(dom_sum(x, 0) for x in range(len(D['domains']))))
        b = dom_sum(d, -1) / max(1, sum(dom_sum(x, -1) for x in range(len(D['domains']))))
        add(f'{dd["n"]} made up {round(a * 100)}% of all papers in 2000 and {round(b * 100)}% in 2025.', 'Universe', v='universe', c='field', focus=f'd{d}')
    sg = [s for s in S if s['g'] is not None and avg(s['y'], YEARS, 2022, 2025) >= 2000]
    for s in sorted(sg, key=lambda s: -s['g'])[:10]:
        add(f'{s["n"]} ({fname(s["f"])}) is one of the fastest-growing subjects in all research: from about {N(avg(s["y"], YEARS, 2015, 2018))} papers a year in 2015–18 to {N(avg(s["y"], YEARS, 2022, 2025))} in 2022–25.', 'Universe', v='universe', c='growth', focus=f's{S.index(s)}')
    for s in sorted([s for s in S if s['g'] is not None and avg(s['y'], YEARS, 2015, 2018) >= 2000], key=lambda s: s['g'])[:5]:
        add(f'{s["n"]} ({fname(s["f"])}) shrank: from about {N(avg(s["y"], YEARS, 2015, 2018))} papers a year in 2015–18 to {N(avg(s["y"], YEARS, 2022, 2025))} in 2022–25.', 'Universe', v='universe', c='growth', focus=f's{S.index(s)}')
    for d, dd in enumerate(D['domains']):
        ss = [s for s in S if F[s['f']]['d'] == d]
        b = max(ss, key=lambda s: s['y'][-1])
        add(f'The largest subject in {dd["n"]} is {b["n"]}, with {N(b["y"][-1])} papers in 2025.', 'Universe', v='universe', c='size', focus=f's{S.index(b)}')
    for s in sorted([s for s in S if sum(s['y']) >= 50000], key=lambda s: -s['c'])[:5]:
        add(f'{s["n"]} has among the most citations per paper of any subject: {s["c"]} on average.', 'Universe', v='universe', c='cites', focus=f's{S.index(s)}')
    for i, f in enumerate(out): f['id'] = i
    return out
