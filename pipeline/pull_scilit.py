"""Scilit lookups for the journals and scholars in data/deep.json (optional, secondary source).

Matches journals by ISSN (POST /v1/sources) and scholars by ORCID (POST /v1/scholars) through the
Scilit Public Metadata API (https://docs.scilit.com/). Nothing here changes map.json, deep.json or
cuts.json: OpenAlex stays the only source of ScholarSky's numbers. pipeline/build_scilit.py turns the
cache into data/scilit-links.json (Scilit page ids only) and a private cross-check report.

  SCILIT_TOKEN=... python3 pipeline/pull_scilit.py            # journals, then scholars
  SCILIT_TOKEN=... python3 pipeline/pull_scilit.py sources    # journals only
  SCILIT_TOKEN=... python3 pipeline/pull_scilit.py scholars   # scholars only
  DRY_RUN=1 python3 pipeline/pull_scilit.py                   # count what would be requested, no calls

Every answer is cached in work/cache-scilit (one file per ISSN or ORCID), so reruns cost nothing.
CAP=n stops after n new requests (default 9000, under the 10,000 a day Individual quota).
The run stops cleanly on HTTP 402 (Scilit's daily limit) or 403 (token problem); run it again the
next day and it carries on where it stopped. The token is read from SCILIT_TOKEN and never written
anywhere. SCILIT_BASE overrides the API address (used by the offline test)."""
import os, sys, json, time, urllib.request, urllib.error

BASE = os.environ.get('SCILIT_BASE', 'https://api.scilit.com/public/v1').rstrip('/')
CACHE = 'work/cache-scilit'
CAP = int(os.environ.get('CAP', '9000'))
GAP = float(os.environ.get('GAP', '0.5'))  # seconds between requests: about 2 a second, gentle on Scilit
DRY = os.environ.get('DRY_RUN') == '1'
UA = 'ScholarSky data pipeline (curios-stuff.org/resources/scholarsky)'


class Stop(Exception):
    pass


def norm_issn(s):
    return (s or '').replace('-', '').strip().upper()


def norm_orcid(s):
    s = (s or '').strip()
    return s.rsplit('/', 1)[-1] if s else ''


def cache_path(kind, key):
    d = os.path.join(CACHE, kind)
    os.makedirs(d, exist_ok=True)
    return os.path.join(d, key + '.json')


last = [0.0]
NEW = [0]


def post(path, body):
    """POST a JSON filter; returns the parsed answer. Raises Stop on quota or token errors."""
    if NEW[0] >= CAP:
        raise Stop(f'CAP of {CAP} new requests reached')
    token = os.environ.get('SCILIT_TOKEN')
    if not token:
        raise Stop('SCILIT_TOKEN is not set')
    wait = last[0] + GAP - time.time()
    if wait > 0:
        time.sleep(wait)
    data = json.dumps(body).encode()
    req = urllib.request.Request(BASE + path, data=data, method='POST', headers={
        'X-Scilit-Token': token, 'Content-Type': 'application/json', 'Accept': 'application/json', 'User-Agent': UA})
    err = None
    for attempt in range(5):
        last[0] = time.time()
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                NEW[0] += 1
                return json.load(r)
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf-8', 'replace')[:200]
            if e.code == 402:
                raise Stop('Scilit daily limit reached (402): ' + msg)
            if e.code == 403:
                raise Stop('Scilit refused the token (403): ' + msg)
            if e.code == 404:
                NEW[0] += 1
                return {'status': 404, 'data': []}
            if e.code == 400:
                NEW[0] += 1
                return {'status': 400, 'msg': msg, 'data': []}
            err = e
        except Exception as e:  # network hiccup or Scilit 5xx: back off and retry
            err = e
        time.sleep(2 * (attempt + 1))
    raise Stop(f'giving up after 5 tries: {err}')


def lookup(kind, key, body):
    f = cache_path(kind, key)
    if os.path.exists(f):
        return False
    d = post('/' + kind, body)
    with open(f, 'w') as fh:
        json.dump({'q': body, 'status': d.get('status'), 'data': d.get('data') or []}, fh)
    return True


def main():
    which = sys.argv[1:] or ['sources', 'scholars']
    deep = json.load(open('data/deep.json'))
    jobs = []
    if 'sources' in which:
        seen = set()
        for s in deep['S']:
            k = norm_issn(s.get('issn'))
            if k and k not in seen:
                seen.add(k)
                jobs.append(('sources', k, {'issn': k, 'page_size': 10}))
    if 'scholars' in which:
        seen = set()
        for a in deep['A']:
            k = norm_orcid(a.get('orcid'))
            if k and k not in seen:
                seen.add(k)
                jobs.append(('scholars', k, {'orcid': k, 'page_size': 10}))
    todo = [j for j in jobs if not os.path.exists(cache_path(j[0], j[1]))]
    print(f'{len(jobs)} lookups in all, {len(jobs) - len(todo)} cached, {len(todo)} to request'
          + (' (dry run, no calls)' if DRY else ''), flush=True)
    if DRY:
        print(f'At CAP={CAP} a day, that is about {-(-len(todo) // CAP) if CAP else 0} day(s) of runs.', flush=True)
        return
    done = 0
    try:
        for kind, key, body in todo:
            lookup(kind, key, body)
            done += 1
            if done % 250 == 0:
                print(f'  {done} of {len(todo)}', flush=True)
    except Stop as e:
        print('Stopped:', e, flush=True)
    left = sum(1 for j in jobs if not os.path.exists(cache_path(j[0], j[1])))
    print(f'{NEW[0]} new requests this run; {left} still to request.'
          + (' Run again tomorrow to carry on.' if left else ''), flush=True)


if __name__ == '__main__':
    main()
