"""Precompute 3D positions for every view of the atlas, so the page never simulates live.
Fields become 'galaxies', subjects sit inside them, topics and keywords orbit their subject.
Called by build.py; deterministic (fixed seeds)."""
import math, numpy as np, networkx as nx

def fib_sphere(n, r, seed=0):
    """n evenly spread points on a sphere of radius r."""
    if n == 1: return np.zeros((1, 3))
    i = np.arange(n) + 0.5
    phi = np.arccos(1 - 2 * i / n); th = math.pi * (1 + 5 ** 0.5) * i + seed
    return np.stack([np.cos(th) * np.sin(phi), np.sin(th) * np.sin(phi), np.cos(phi)], 1) * r

def relax(nodes, edges, init, fixed, k, iters=80, seed=7):
    G = nx.Graph(); G.add_nodes_from(nodes)
    for a, b, w in edges: G.add_edge(a, b, weight=w)
    pos = nx.spring_layout(G, dim=3, pos={n: init[n] for n in nodes}, fixed=fixed or None, k=k,
                           iterations=iters, weight='weight', seed=seed, scale=None)
    return pos

def universe(D):
    """Domains, fields, subjects of all research."""
    dom = fib_sphere(len(D['domains']), 520, 0.3)
    init, edges = {}, []
    for i in range(len(D['domains'])): init[f'd{i}'] = dom[i]
    for d in range(len(D['domains'])):
        fs = [i for i, f in enumerate(D['fields']) if f['d'] == d]
        off = fib_sphere(len(fs), 170 + 18 * len(fs), d)
        for j, i in enumerate(fs): init[f'f{i}'] = dom[d] + off[j]; edges.append((f'f{i}', f'd{d}', 3.0))
    for fi in range(len(D['fields'])):
        ss = [s for s in range(len(D['subs'])) if D['subs'][s]['f'] == fi]
        off = fib_sphere(len(ss), 40 + 9 * len(ss), fi)
        for j, s in enumerate(ss): init[f's{s}'] = init[f'f{fi}'] + off[j]; edges.append((f's{s}', f'f{fi}', 2.0))
    mx = max(w for _, _, w in D['sl']) or 1
    edges += [(f's{a}', f's{b}', 0.6 * w / mx) for a, b, w in D['sl']]
    nodes = list(init)
    pos = relax(nodes, edges, init, [f'd{i}' for i in range(len(D['domains']))], k=60, iters=60)
    return {n: pos[n] for n in nodes}

def ssh_frame(D, ssh_fields):
    """Shared centres for SSH fields and subjects, used by the Topics and Keywords views."""
    fc = fib_sphere(len(ssh_fields), 430, 1.1)
    centre = {}
    for j, f in enumerate(ssh_fields):
        ss = [s for s in range(len(D['subs'])) if D['subs'][s]['f'] == f and any(t['s'] == s for t in D['topics'])]
        off = fib_sphere(len(ss), 60 + 14 * len(ss), j)
        centre[f'F{f}'] = fc[j]
        for i, s in enumerate(ss): centre[f'S{s}'] = fc[j] + off[i]
    return centre

def topics(D, centre):
    rng = np.random.default_rng(3)
    init, edges, nodes = dict(centre), [], list(centre)
    for t in D['topics']:
        k = f't{t["i"]}'
        init[k] = centre[f'S{t["s"]}'] + rng.normal(0, 18, 3); nodes.append(k)
        edges.append((k, f'S{t["s"]}', 1.6))
    mx = max(w for _, _, w in D['tl']) or 1
    edges += [(f't{a}', f't{b}', 0.25 + 0.75 * (w / mx) ** 0.5) for a, b, w in D['tl']]
    pos = relax(nodes, edges, init, list(centre), k=14, iters=70)
    return {n: pos[n] for n in nodes if n.startswith('t')}

def keywords(D, centre, kw_idx):
    rng = np.random.default_rng(5)
    out = {}
    for i in kw_idx:
        k = D['kws'][i]
        subs = [D['topics'][t]['s'] for t in k['t'] if f'S{D["topics"][t]["s"]}' in centre]
        if not subs: continue
        c = np.mean([centre[f'S{s}'] for s in subs], 0)
        out[f'k{i}'] = c + rng.normal(0, 26, 3)
    # light repulsion so labels and points do not sit on top of each other
    keys = list(out); P = np.array([out[k] for k in keys])
    for _ in range(40):
        d = P[:, None, :] - P[None, :, :]; dist = np.linalg.norm(d, axis=2) + np.eye(len(P)) * 1e9
        push = (d / dist[..., None] ** 2 * (dist[..., None] < 30)).sum(1) * 40
        P += np.clip(push, -4, 4)
    return {k: P[j] for j, k in enumerate(keys)}

def all_layouts(D):
    ssh_fields = sorted({D['subs'][t['s']]['f'] for t in D['topics']})
    centre = ssh_frame(D, ssh_fields)
    kw_idx = [i for i, k in enumerate(D['kws']) if not k.get('sp') and k['t']][:420]
    r = lambda v: [round(float(x), 1) for x in v]
    U = universe(D); T = topics(D, centre); K = keywords(D, centre, kw_idx)
    return {'u': {k: r(v) for k, v in U.items()}, 't': {k: r(v) for k, v in T.items()},
            'k': {k: r(v) for k, v in K.items()}, 'c': {k: r(v) for k, v in centre.items()}}
