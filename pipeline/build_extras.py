"""Pack the cache from pipeline/pull_extras.py into data/extras.json and a private cross-check. Run after build2.py.

  python3 pipeline/build_extras.py

data/extras.json holds small, clearly labelled additions for journal and institution cards. It is NOT part of
ScholarSky's CC0 data: the Norwegian Register part is CC BY 4.0 and must be credited; the retraction counts
(OpenAlex) and ROR parts are CC0. Every number ScholarSky ranks, counts or charts stays OpenAlex-only, and the API
and MCP server do not serve this file.

  S.<OpenAlex source id>.nr = [register journal id, level, level year]   Norwegian Register, matched by ISSN
  S.<id>.rt = [papers flagged as retracted]                             OpenAlex (from Retraction Watch), any year
  I.<OpenAlex institution id> = {ror, types, est, parent}                ROR, via the ROR id OpenAlex records
  S.<id>.oag / I.<id>.oag = OpenAIRE Graph id                         OpenAIRE (CC BY), matched by ISSN / ROR + name

work/extras-crosscheck.csv (private, not committed): OpenAlex citations against OpenCitations' venue counts, and
OpenAlex works against the research products OpenAIRE says each journal hosts.
"""
import os, sys, csv, json, io, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pull_extras import (cached, NORWAY_CSV, retraction_url, openalex_ror_url, OA_API,  # noqa: E402
                         openaire_journal_ids, openaire_org_url, openaire_count_url, RW_CSV)


def load(source, url):
    f = cached(source, url)
    if not os.path.exists(f):
        return None
    with open(f, encoding='utf-8') as fh:
        return fh.read() if source == 'norway' else json.load(fh)


def norm_issn(s):
    s = (s or '').replace('-', '').strip().upper()
    return s if re.fullmatch(r'\d{7}[\dX]', s) else ''


def norway(deep, out):
    body = load('norway', NORWAY_CSV)
    if not body:
        print('Norwegian Register: not pulled, skipped')
        return None
    rows = list(csv.reader(io.StringIO(body, newline=''), delimiter=';'))
    head, rows = rows[0], rows[1:]
    col = {h: i for i, h in enumerate(head)}
    years = sorted((int(h.split()[-1]) for h in head if re.fullmatch(r'Level \d{4}', h)), reverse=True)
    # The newest year with levels for most journals (next year's column fills in only for level 2 early on).
    year = next(y for y in years if sum(1 for r in rows if len(r) > col[f'Level {y}'] and r[col[f'Level {y}']]) > len(rows) / 2)
    li = col[f'Level {year}']
    by_issn = {}
    for r in rows:
        if len(r) <= li:
            continue
        for c in ('Print ISSN', 'Online ISSN'):
            k = norm_issn(r[col[c]])
            if k:
                by_issn.setdefault(k, (r[col['journal_id']], r[li]))
    n = 0
    for s in deep['S']:
        hit = by_issn.get(norm_issn(s.get('issn')))
        if hit and hit[1] in ('0', '1', '2', 'X'):
            out['S'].setdefault(s['id'], {})['nr'] = [hit[0], hit[1], year]
            n += 1
    print(f'Norwegian Register: {len(rows)} journals in the list, level year {year}; {n} of {len(deep["S"])} ScholarSky journals matched')
    return year


def retractions(deep, out):
    ids = [s['id'] for s in deep['S']]
    got = n = 0
    for k in range(0, len(ids), 50):
        d = load('openalex', retraction_url(ids[k:k + 50]))
        if d is None:
            continue
        got += len(ids[k:k + 50])
        for g in d.get('group_by') or []:
            oid = (g.get('key') or '').rsplit('/', 1)[-1]
            if oid in ids[k:k + 50] and g.get('count'):
                out['S'].setdefault(oid, {})['rt'] = [g['count']]
                n += 1
    print(f'Retractions: {got} journals looked up; {n} with papers flagged as retracted in OpenAlex')
    return got


def ror(deep, out):
    ids = [i['id'] for i in deep['I']]
    to_ror = {}
    for k in range(0, len(ids), 50):
        d = load('openalex', openalex_ror_url(ids[k:k + 50]))
        for r in (d or {}).get('results', []):
            if r.get('ror'):
                to_ror[r['id'].rsplit('/', 1)[-1]] = r['ror'].rsplit('/', 1)[-1]
    n = 0
    for oid, rid in to_ror.items():
        if not os.path.exists(cached('ror', f'https://api.ror.org/v2/organizations/{rid}')):
            continue
        d = load('ror', f'https://api.ror.org/v2/organizations/{rid}')
        if not d or d.get('status') not in (None, 'active'):
            e = {'ror': rid}
        else:
            parent = next((r.get('label') for r in d.get('relationships') or [] if r.get('type') == 'parent'), None)
            e = {'ror': rid, 'types': d.get('types') or [], 'est': d.get('established')}
            if parent:
                e['parent'] = parent
        out['I'][oid] = e
        n += 1
    print(f'ROR: {len(to_ror)} of {len(ids)} institutions have a ROR id in OpenAlex; {n} written')
    return n, to_ror


STOP = {'of', 'the', 'and', 'for', 'de', 'la', 'des', 'du', 'et', 'in', 'university', 'universidad', 'universite',
        'universitat', 'universita', 'institute', 'national', 'centre', 'center'}


def words(s):
    import unicodedata
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower()
    return {w for w in re.findall(r'[a-z0-9]+', s) if w not in STOP}


def same_text(a, b):
    """Exact match after case and spacing are ignored; words() drops non-Latin scripts, so this catches
    identical Cyrillic, Chinese or Arabic titles."""
    norm = lambda x: ' '.join(re.findall(r'\w+', (x or '').casefold()))
    return bool(norm(a)) and norm(a) == norm(b)


def name_agrees(a, names):
    if any(same_text(a, b) for b in names):
        return True
    wa = words(a)
    for b in names:
        wb = words(b)
        if wa and wb and len(wa & wb) / min(len(wa), len(wb)) >= 0.6:
            return True
    return False


def name_score(a, names):
    """Best word-set Jaccard between a and any of names, after dropping generic words."""
    if any(same_text(a, b) for b in names):
        return 1.0
    wa, best = words(a), 0.0
    for b in names:
        wb = words(b)
        if wa and wb:
            best = max(best, len(wa & wb) / len(wa | wb))
    return best


def openaire(deep, out, to_ror):
    """Ids only. A pid search by ROR also returns loosely related records (for CNRS it returned 14, the first a
    different lab), so a record counts only if it lists that exact ROR and its name agrees with OpenAlex's."""
    names = {i['id']: i['n'] for i in deep['I']}
    ni = nj = looked = 0
    for oid, rid in to_ror.items():
        d = load('openaire', openaire_org_url(rid))
        if d is None:
            continue
        looked += 1
        want = 'https://ror.org/' + rid
        # The same ROR can sit on several records (a system and its campuses, a sister lab), so take the record
        # whose name is closest to OpenAlex's and keep it only if the names nearly coincide (Jaccard >= 0.75).
        best, score = None, 0.0
        for r in d.get('results') or []:
            if not r['id'].startswith('openorgs'):
                continue  # pending_org_ records are unreviewed duplicates
            if not any(p.get('scheme') == 'ROR' and p.get('value') == want for p in r.get('pids') or []):
                continue
            sc = name_score(names.get(oid), [r.get('legalName'), r.get('legalShortName')] + (r.get('alternativeNames') or []))
            if sc > score:
                best, score = r, sc
        if best and score >= 0.75:
            out['I'].setdefault(oid, {'ror': rid})['oag'] = best['id']
            ni += 1
    counts = []
    for s in deep['S']:
        if not s.get('issn'):
            continue
        for jid in openaire_journal_ids(s['issn']):
            d = load('openaire', f'{OA_API}/datasources/{jid}')
            if d:
                if name_agrees(s['n'], [d.get('officialName'), d.get('englishName')]):
                    out['S'].setdefault(s['id'], {})['oag'] = jid
                    nj += 1
                    c = load('openaire', openaire_count_url('ds', jid))
                    if c:
                        counts.append((s, c['header']['numFound']))
                break
    print(f'OpenAIRE: {looked} institutions looked up, {ni} matched; {nj} journals matched')
    return (ni or nj) and True, counts


def rw_rows(deep):
    """Retraction Watch (full CSV) against OpenAlex's retraction flag, per journal. The CSV has no ISSN, so
    journals match by normalised title, and only titles that are unique among ScholarSky journals count."""
    if not os.path.exists(RW_CSV):
        return []
    norm = lambda t: re.sub(r'[^a-z0-9]+', ' ', (t or '').lower().replace('&', ' and ')).strip()
    seen = {}
    for s in deep['S']:
        seen.setdefault(norm(s['n']), []).append(s)
    count = {}
    with open(RW_CSV, encoding='utf-8', errors='replace', newline='') as fh:
        for r in csv.DictReader(fh):
            if r.get('RetractionNature') == 'Retraction':
                k = norm(r.get('Journal'))
                count[k] = count.get(k, 0) + 1
    prev = json.load(open('data/extras.json')) if os.path.exists('data/extras.json') else {'S': {}}
    rows = []
    for k, n in count.items():
        if len(seen.get(k, [])) != 1:
            continue
        s = seen[k][0]
        oa = ((prev.get('S') or {}).get(s['id'], {}).get('rt') or [0])[0]
        r = round(n / oa, 2) if oa else ''
        rows.append([s['id'], s['n'], s.get('issn') or '', 'retraction_watch_vs_openalex_retracted', oa, n, r,
                     'check' if r == '' or r > 2 or r < 0.5 else ''])
    print(f'Retraction Watch: {len(count)} journal titles, {len(rows)} matched to ScholarSky journals')
    return rows


def crosscheck(deep, oa_counts=()):
    rows = []
    for s in deep['S']:
        if not s.get('issn'):
            continue
        d = load('opencitations', f'https://api.opencitations.net/index/v2/venue-citation-count/issn:{s["issn"]}')
        if not d:
            continue
        try:
            oc = int(d[0]['count'])
        except (KeyError, IndexError, ValueError, TypeError):
            continue
        ci = s.get('ci') or 0
        r = round(oc / ci, 2) if ci and oc else ''
        rows.append([s['id'], s['n'], s['issn'], 'opencitations_vs_openalex_citations', ci, oc, r, 'check' if r != '' and (r > 2 or r < 0.25) else ''])
    rows += rw_rows(deep)
    for s, n in oa_counts:
        w = s.get('w') or 0
        r = round(n / w, 2) if w and n else ''
        rows.append([s['id'], s['n'], s['issn'], 'openaire_products_vs_openalex_works', w, n, r,
                     'check' if r != '' and (r > 2 or r < 0.5) else ''])
    if rows:
        os.makedirs('work', exist_ok=True)
        with open('work/extras-crosscheck.csv', 'w', newline='') as fh:
            w = csv.writer(fh)
            w.writerow(['openalex_id', 'journal', 'issn', 'check', 'openalex', 'other_source', 'ratio', 'flag'])
            w.writerows(sorted(rows, key=lambda x: (x[-1] != 'check', x[1])))
    print(f'Cross-check: {len(rows)} rows (work/extras-crosscheck.csv, private)')


def carry(out, have):
    """Keep a source's entries from the committed data/extras.json when this machine has no cache for it,
    so one source (say OpenAIRE) can be pulled again on its own without the others."""
    if not os.path.exists('data/extras.json'):
        return
    prev = json.load(open('data/extras.json'))
    for key, got in have.items():
        if got or key not in (prev.get('sources') or {}):
            continue
        for kind in ('S', 'I'):
            for oid, e in (prev.get(kind) or {}).items():
                if key == 'ror' and kind == 'I':
                    vals = {k: v for k, v in e.items() if k != 'oag'}
                else:
                    vals = {key: e[key]} if key in e else {}
                if vals:
                    out[kind].setdefault(oid, {}).update(vals)
        out.setdefault('_kept', {})[key] = prev['sources'][key]
        print(f'{key}: no cache here, kept the entries from the committed data/extras.json')


def main():
    deep = json.load(open('data/deep.json'))
    out = {'S': {}, 'I': {}}
    year = norway(deep, out)
    rt = retractions(deep, out)
    rr, to_ror = ror(deep, out)
    oa, oa_counts = openaire(deep, out, to_ror)
    crosscheck(deep, oa_counts)
    carry(out, {'nr': year, 'rt': rt, 'ror': rr, 'oag': oa})
    out['pulled'] = deep.get('pulled')
    kept = out.pop('_kept', {})
    out['sources'] = {k: v for k, v in {
        'nr': year and {'name': 'Norwegian Register for Scientific Journals, Series and Publishers (HK-dir)',
                        'licence': 'CC BY 4.0', 'level_year': year,
                        'url': 'https://kanalregister.hkdir.no/en/informasjonsartikler/download-current-list'},
        'rt': rt and {'name': 'OpenAlex is_retracted flag, drawn from the Retraction Watch database',
                      'licence': 'CC0', 'window': 'papers of any year',
                      'url': 'https://retractionwatch.com/retraction-watch-database-user-guide/'},
        'ror': rr and {'name': 'Research Organization Registry (ROR)', 'licence': 'CC0', 'url': 'https://ror.org'},
        'oag': oa and {'name': 'OpenAIRE Graph', 'licence': 'CC BY 4.0', 'url': 'https://graph.openaire.eu'},
    }.items() if v}
    out['sources'].update(kept)
    with open('data/extras.json', 'w') as fh:
        json.dump(out, fh, separators=(',', ':'), sort_keys=True, ensure_ascii=False)
    print(f'Wrote data/extras.json ({os.path.getsize("data/extras.json") // 1024} KB)')


if __name__ == '__main__':
    main()
