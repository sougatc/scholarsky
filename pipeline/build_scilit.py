"""Turn the Scilit cache (pipeline/pull_scilit.py) into two outputs. Run after build2.py.

  python3 pipeline/build_scilit.py

1. data/scilit-links.json: OpenAlex journal and scholar ids mapped to Scilit page ids, for the
   "Check in Scilit" links on journal and scholar cards. Ids only: no Scilit figures are stored, so
   ScholarSky's numbers stay OpenAlex-only. A link is kept only when the ISSN or ORCID matches
   exactly and the name agrees (journal titles share most words; a scholar's family name appears in
   the Scilit name), so a wrong record is never linked.
2. work/scilit-crosscheck.csv: private, not committed (work/ is ignored). OpenAlex and Scilit figures
   side by side for every matched record, with large gaps and name disagreements flagged, as input
   for the human check before a data release. Scilit's figures are not published anywhere.

Scilit asks that any public use of its data credits it; the card links say "Scilit".
"""
import os, json, csv, re, unicodedata, datetime

CACHE = 'work/cache-scilit'


def norm_issn(s):
    return (s or '').replace('-', '').strip().upper()


def norm_orcid(s):
    s = (s or '').strip()
    return s.rsplit('/', 1)[-1] if s else ''


def words(s):
    """Lower-case words without accents, in any script (Cyrillic, Arabic and Chinese titles too)."""
    s = ''.join(c for c in unicodedata.normalize('NFKD', s or '') if not unicodedata.combining(c)).casefold().replace('ı', 'i')  # Turkish dotless i
    return [w for w in re.findall(r'[^\W_]+', s) if w not in {'the', 'of', 'and', 'for', 'in', 'on', 'a', 'an', 'de', 'la', 'le', 'des', 'du', 'et', 'journal'}]


def title_match(a, b):
    A, B = set(words(a)), set(words(b))
    if not A or not B:
        return False
    return len(A & B) / min(len(A), len(B)) >= 0.6


def name_match(openalex_name, scilit_name):
    """The OpenAlex family name (last word, or any word of 3+ letters) appears in the Scilit name."""
    A, B = words(openalex_name), set(words(scilit_name))
    if not A or not B:
        return False
    if A[-1] in B:
        return True
    return sum(1 for w in A if len(w) >= 3 and w in B) >= 2


def page_id(rec, field):
    """The id in Scilit's own page address (source_url or author_url), not the API's numeric id."""
    m = re.fullmatch(r'https://www\.scilit\.com/(?:sources|scholars)/([0-9A-Za-z-]+)', rec.get(field) or '')
    return m.group(1) if m else None


def load(kind, key):
    f = os.path.join(CACHE, kind, key + '.json')
    if not os.path.exists(f):
        return None
    return json.load(open(f))


def pulled_on():
    """Date (IST) of the newest cached Scilit answer."""
    t = max((e.stat().st_mtime for k in ('sources', 'scholars') if os.path.isdir(os.path.join(CACHE, k))
             for e in os.scandir(os.path.join(CACHE, k))), default=0)
    d = datetime.datetime.fromtimestamp(t, datetime.timezone(datetime.timedelta(hours=5, minutes=30)))
    return f"{d.day} {d.strftime('%b %Y')}"


def ratio(a, b):
    if not a or not b:
        return ''
    return round(b / a, 2)


def flag(r):
    return r != '' and (r > 2 or r < 0.5)


def main():
    deep = json.load(open('data/deep.json'))
    links = {'S': {}, 'A': {}}
    rows = []
    stats = {'S': [0, 0, 0, 0], 'A': [0, 0, 0, 0]}  # with key, looked up, linked, name disagrees

    for s in deep['S']:
        k = norm_issn(s.get('issn'))
        if not k:
            continue
        stats['S'][0] += 1
        d = load('sources', k)
        if d is None:
            continue
        stats['S'][1] += 1
        hits = [x for x in d['data'] if k in (norm_issn(x.get('issn')), norm_issn(x.get('eissn')))]
        best = next((x for x in hits if title_match(s['n'], x.get('title')) and page_id(x, 'source_url')), None)
        if best:
            links['S'][s['id']] = page_id(best, 'source_url')
            stats['S'][2] += 1
        elif hits:
            stats['S'][3] += 1
        x = best or (hits[0] if hits else None)
        if x:
            r = ratio(s.get('ci'), x.get('total_citations_edy'))
            rows.append(['journal', s['id'], s['n'], k, x.get('id'), x.get('title'), 'yes' if best else 'NO: title differs',
                         s.get('h'), '', s.get('w'), '', s.get('ci'), x.get('total_citations_edy'), r,
                         'check' if (not best or flag(r)) else ''])

    for a in deep['A']:
        k = norm_orcid(a.get('orcid'))
        if not k:
            continue
        stats['A'][0] += 1
        d = load('scholars', k)
        if d is None:
            continue
        stats['A'][1] += 1
        hits = [x for x in d['data'] if norm_orcid(x.get('orcid')) == k]
        best = next((x for x in hits if name_match(a['n'], x.get('full_name')) and page_id(x, 'author_url')), None)
        if best:
            links['A'][a['id']] = page_id(best, 'author_url')
            stats['A'][2] += 1
        elif hits:
            stats['A'][3] += 1
        x = best or (hits[0] if hits else None)
        if x:
            rh = ratio(a.get('h'), x.get('h_index'))
            rw = ratio(a.get('w'), x.get('total_publications'))
            rows.append(['scholar', a['id'], a['n'], k, x.get('id'), x.get('full_name'), 'yes' if best else 'NO: name differs',
                         a.get('h'), x.get('h_index'), a.get('w'), x.get('total_publications'), a.get('ci'), '', rw,
                         'check' if (not best or flag(rh) or flag(rw)) else ''])

    out = {'source': 'Scilit (scilit.com, run by MDPI): page ids only, matched by ISSN and ORCID',
           'pulled': pulled_on(), 'S': links['S'], 'A': links['A']}
    with open('data/scilit-links.json', 'w') as fh:
        json.dump(out, fh, separators=(',', ':'), sort_keys=True)

    os.makedirs('work', exist_ok=True)
    with open('work/scilit-crosscheck.csv', 'w', newline='') as fh:
        w = csv.writer(fh)
        w.writerow(['kind', 'openalex_id', 'openalex_name', 'key', 'scilit_id', 'scilit_name', 'linked',
                    'openalex_h', 'scilit_h', 'openalex_works', 'scilit_works', 'openalex_citations',
                    'scilit_citations', 'ratio_scilit_to_openalex', 'flag'])
        w.writerows(sorted(rows, key=lambda r: (r[0], r[-1] != 'check', r[2])))

    for k, label in (('S', 'Journals'), ('A', 'Scholars')):
        n, looked, linked, bad = stats[k]
        print(f'{label}: {n} with a key, {looked} looked up, {linked} linked, {bad} found but name disagrees')
    print('Flagged for a check:', sum(1 for r in rows if r[-1] == 'check'), 'of', len(rows), 'matched records')
    print('Wrote data/scilit-links.json and work/scilit-crosscheck.csv (private; keep it out of the repo)')


if __name__ == '__main__':
    main()
