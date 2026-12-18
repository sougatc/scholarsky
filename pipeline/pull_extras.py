"""Optional, secondary sources for ScholarSky cards. OpenAlex stays the only source of ScholarSky's own numbers.

  python3 pipeline/pull_extras.py norway         # Norwegian Register journal list (one CSV, CC BY 4.0)
  python3 pipeline/pull_extras.py retractions    # OpenAlex: papers flagged as retracted, per journal (CC0)
  python3 pipeline/pull_extras.py ror            # OpenAlex institution -> ROR id, then ROR records (CC0)
  python3 pipeline/pull_extras.py opencitations  # OpenCitations: citations to each journal, for a private check (CC0)
  python3 pipeline/pull_extras.py rwbulk         # Retraction Watch database, full CSV from Crossref's GitLab (CC0), private check
  python3 pipeline/pull_extras.py openaire       # OpenAIRE Graph ids for journals and institutions (CC BY 4.0)
  python3 pipeline/pull_extras.py all

Reads data/deep.json (journals by ISSN, institutions by OpenAlex id). Every answer is cached in
work/cache-extras/<source>/, so reruns cost nothing; CAP=n limits new requests per run and the run can be
repeated until done. Requests identify ScholarSky with a contact address in the User-Agent (and OpenAlex's
mailto), as each source's documentation asks. pipeline/build_extras.py packs the cache into data files.

Sources and limits (read 18 Dec 2026):
- Norwegian Register: https://kanalregister.hkdir.no/en/informasjonsartikler/download-current-list (public CSV)
- OpenAlex API, polite pool with mailto: https://docs.openalex.org/how-to-use-the-api/rate-limits-and-authentication
- ROR API v2, 2,000 requests per 5 minutes: https://ror.readme.io/docs/rest-api
- OpenCitations Index v2, 180 requests/minute: https://opencitations.net/index/api/v2 (optional token in OPENCITATIONS_TOKEN)
- OpenAIRE Graph API v3, 7,200 requests/hour with a registered service: https://graph.openaire.eu/docs/apis/terms
"""
import os, sys, json, time, base64, hashlib, threading, urllib.request, urllib.error, urllib.parse
from concurrent.futures import ThreadPoolExecutor

CONTACT = os.environ.get('CONTACT', 'help@curios-stuff.org')
UA = f'ScholarSky/3.4 (+https://curios-stuff.org/resources/scholarsky/; {CONTACT})'
ROOT_CACHE = 'work/cache-extras'
CAP = int(os.environ.get('CAP', '100000'))
NEW = [0]
last = {}
LOCK = threading.Lock()


class Stop(Exception):
    pass


def cached(source, key):
    d = os.path.join(ROOT_CACHE, source)
    os.makedirs(d, exist_ok=True)
    return os.path.join(d, hashlib.md5(key.encode()).hexdigest() + '.json')


def fetch(source, url, gap, headers=None, raw=False):
    """GET with a per-source gap between requests, retries with back-off, and a cache keyed by URL."""
    f = cached(source, url)
    if os.path.exists(f):
        with open(f, encoding='utf-8') as fh:
            return fh.read() if raw else json.load(fh)
    if NEW[0] >= CAP:
        raise Stop(f'CAP of {CAP} new requests reached')
    h = {'User-Agent': UA, 'Accept': 'text/csv' if raw else 'application/json'}
    if isinstance(headers, dict):
        h.update(headers)
    err = None
    for attempt in range(6):
        with LOCK:  # reserve the next slot for this source, so threads keep the gap between them
            slot = max(time.time(), last.get(source, 0) + gap)
            last[source] = slot
        if slot > time.time():
            time.sleep(slot - time.time())
        if callable(headers):  # a token that is fetched (and refreshed) when needed
            h.update(headers())
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=120) as r:
                body = r.read().decode('utf-8-sig')
            with LOCK:
                NEW[0] += 1
            with open(f, 'w', encoding='utf-8') as fh:
                fh.write(body)
            return body if raw else json.loads(body)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                NEW[0] += 1
                with open(f, 'w') as fh:
                    fh.write('null')
                return None
            if e.code == 401 and callable(headers):
                TOKEN.clear()
                err = e
                continue
            if e.code in (401, 403):
                raise Stop(f'{source}: refused ({e.code}) on {url}')
            err = e
            back = 20 * (attempt + 1) if e.code == 429 else 3 * (attempt + 1)  # 429: slow right down
            time.sleep(int(e.headers.get('Retry-After') or 0) or back)
        except Exception as e:
            err = e
            time.sleep(3 * (attempt + 1))
    raise Stop(f'{source}: giving up after 6 tries on {url}: {err}')


def deep():
    return json.load(open('data/deep.json'))


def pool(items, fn, workers, label_every=250, total=None):
    """Run fn over items on a few threads; stop all of them on the first Stop."""
    done, stop = [0], []

    def one(x):
        if stop:
            return
        try:
            fn(x)
        except Stop as e:
            stop.append(e)
            return
        with LOCK:
            done[0] += 1
            if done[0] % label_every == 0:
                print(f'  {done[0]} of {total or len(items)}', flush=True)
    with ThreadPoolExecutor(workers) as ex:
        list(ex.map(one, items))
    if stop:
        print('Stopped:', stop[0], flush=True)
    return done[0]


def run(jobs, label, workers=1):
    todo = [j for j in jobs if not os.path.exists(cached(j[0], j[1]))]
    print(f'{label}: {len(jobs)} requests in all, {len(jobs) - len(todo)} cached, {len(todo)} to fetch', flush=True)
    pool(todo, lambda j: fetch(*j), workers)
    left = sum(1 for j in jobs if not os.path.exists(cached(j[0], j[1])))
    print(f'{label}: {left} still to fetch' + (' (run again to carry on)' if left else ''), flush=True)


NORWAY_CSV = 'https://kanalregister.hkdir.no/publiseringskanaler/csvliste/tidsskrift?request_locale=en'


def norway():
    # The list is live, so the cached copy is the snapshot used; delete work/cache-extras/norway to refresh it.
    body = fetch('norway', NORWAY_CSV, 1, raw=True)
    print('Norwegian Register list:', len(body.splitlines()), 'lines cached', flush=True)


def retraction_url(ids):
    """Retracted papers per journal, as flagged in OpenAlex (its flag draws on the Retraction Watch database).
    One request covers 50 journals. (Crossref's per-journal retraction query was tried first: 8,000 slow
    requests that soon hit 429s.)"""
    return ('https://api.openalex.org/works?filter=is_retracted:true,primary_location.source.id:' + '|'.join(ids)
            + '&group_by=primary_location.source.id&per_page=200&mailto=' + CONTACT)


def retractions():
    ids = [s['id'] for s in deep()['S']]
    run([('openalex', retraction_url(ids[k:k + 50]), 0.2, None) for k in range(0, len(ids), 50)],
        'OpenAlex retracted papers per journal')


def openalex_ror_url(ids):
    return ('https://api.openalex.org/institutions?per-page=50&select=id,ror&filter=openalex:' + '|'.join(ids)
            + '&mailto=' + CONTACT)


def ror():
    ids = [i['id'] for i in deep()['I']]
    batches = [ids[k:k + 50] for k in range(0, len(ids), 50)]
    run([('openalex', openalex_ror_url(b), 0.2, None) for b in batches], 'OpenAlex institution ROR ids')
    rors = set()
    for b in batches:
        f = cached('openalex', openalex_ror_url(b))
        if os.path.exists(f):
            for r in (json.load(open(f)) or {}).get('results', []):
                if r.get('ror'):
                    rors.add(r['ror'].rsplit('/', 1)[-1])
    run([('ror', f'https://api.ror.org/v2/organizations/{x}', 0.16, None) for x in sorted(rors)], 'ROR records')


def opencitations():
    tok = os.environ.get('OPENCITATIONS_TOKEN')
    h = {'authorization': tok} if tok else None
    issns = sorted({s['issn'] for s in deep()['S'] if s.get('issn')})
    run([('opencitations', f'https://api.opencitations.net/index/v2/venue-citation-count/issn:{x}', 0.34, h) for x in issns],
        'OpenCitations venue citation counts', workers=3)  # 180 a minute at most


# OpenAIRE Graph API (CC BY). Anonymous use is 60 requests an hour, so the full run needs a registered
# service: set OPENAIRE_CLIENT_ID and OPENAIRE_CLIENT_SECRET (Basic level). Tokens last an hour and are
# fetched again when they run out. https://graph.openaire.eu/docs/apis/authentication
OA_API = 'https://api.openaire.eu/graph/v3'
OA_GAP = 0.55  # just under the 7,200 an hour allowed to an authenticated client
TOKEN = {}


def openaire_auth():
    with LOCK:
        if TOKEN.get('exp', 0) > time.time() + 60:
            return {'Authorization': 'Bearer ' + TOKEN['tok']}
        cid, sec = os.environ.get('OPENAIRE_CLIENT_ID'), os.environ.get('OPENAIRE_CLIENT_SECRET')
        basic = base64.b64encode(f'{cid}:{sec}'.encode()).decode()
        req = urllib.request.Request('https://aai.openaire.eu/auth/realms/openaire/protocol/openid-connect/token', data=b'grant_type=client_credentials',
                                     headers={'Authorization': 'Basic ' + basic, 'User-Agent': UA,
                                              'Content-Type': 'application/x-www-form-urlencoded'})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                d = json.load(r)
        except urllib.error.HTTPError as e:
            raise Stop(f'OpenAIRE token refused ({e.code}); check the client id and secret')
        TOKEN.update(tok=d['access_token'], exp=time.time() + int(d.get('expires_in') or 3600))
        return {'Authorization': 'Bearer ' + TOKEN['tok']}


def openaire_journal_ids(issn):
    """OpenAIRE ids for ISSN journals are the prefix plus the md5 of the ISSN, so candidates can be built."""
    m = hashlib.md5(issn.encode()).hexdigest()
    return [f'{p}::{m}' for p in ('issn___print', 'issn__online', 'issn_linking')]


def openaire_org_url(ror):
    return f'{OA_API}/organizations?pid=https://ror.org/{ror}&pageSize=20'


def openaire_count_url(kind, value):
    key = 'rorId' if kind == 'ror' else 'relHostingDataSourceId'
    if kind == 'ror':
        value = 'https://ror.org/' + value
    return f'{OA_API}/research-products?{key}={urllib.parse.quote(value, safe=":/")}&pageSize=1'


def institution_rors():
    ids = [i['id'] for i in deep()['I']]
    out = {}
    for k in range(0, len(ids), 50):
        f = cached('openalex', openalex_ror_url(ids[k:k + 50]))
        if os.path.exists(f):
            for r in (json.load(open(f)) or {}).get('results', []):
                if r.get('ror'):
                    out[r['id'].rsplit('/', 1)[-1]] = r['ror'].rsplit('/', 1)[-1]
    return out


def openaire():
    if os.environ.get('OPENAIRE_CLIENT_ID') and os.environ.get('OPENAIRE_CLIENT_SECRET'):
        h, workers = openaire_auth, 2
    elif os.environ.get('OPENAIRE_SAMPLE'):  # a small anonymous test, well inside 60 an hour
        h, workers = None, 1
    else:
        print('OpenAIRE: set OPENAIRE_CLIENT_ID and OPENAIRE_CLIENT_SECRET (or OPENAIRE_SAMPLE=N for a test)')
        return
    n = int(os.environ.get('OPENAIRE_SAMPLE') or 0) or None
    ids = [i['id'] for i in deep()['I']]
    run([('openalex', openalex_ror_url(ids[k:k + 50]), 0.2, None) for k in range(0, len(ids), 50)],
        'OpenAlex institution ROR ids')
    rors = sorted(set(institution_rors().values()))[:n]
    run([('openaire', openaire_org_url(x), OA_GAP, h) for x in rors], 'OpenAIRE organizations by ROR', workers)
    issns = sorted({s['issn'] for s in deep()['S'] if s.get('issn')})[:n]

    def journal(issn):  # try the print id, then online, then linking; stop at the first that exists
        for jid in openaire_journal_ids(issn):
            if fetch('openaire', f'{OA_API}/datasources/{jid}', OA_GAP, h):
                fetch('openaire', openaire_count_url('ds', jid), OA_GAP, h)
                return
    print(f'OpenAIRE journals by ISSN: {len(issns)}', flush=True)
    pool(issns, journal, workers, 500)


RW_DIR = 'work/retraction-watch-data'
RW_CSV = os.path.join(RW_DIR, 'retraction_watch.csv')


def rwbulk():
    """The whole Retraction Watch database as one CSV, updated every working day:
    https://www.crossref.org/documentation/retrieve-metadata/retraction-watch/ . One download instead of
    thousands of API requests. Used only for the private cross-check against OpenAlex's retraction flag."""
    import subprocess
    if os.path.isdir(os.path.join(RW_DIR, '.git')):
        subprocess.run(['git', '-C', RW_DIR, 'pull', '-q', '--depth', '1'], check=True)
    else:
        subprocess.run(['git', 'clone', '-q', '--depth', '1', 'https://gitlab.com/crossref/retraction-watch-data', RW_DIR], check=True)
    print('Retraction Watch CSV:', os.path.getsize(RW_CSV) // 1_000_000, 'MB', flush=True)


STEPS = {'norway': norway, 'retractions': retractions, 'ror': ror, 'opencitations': opencitations, 'rwbulk': rwbulk, 'openaire': openaire}

if __name__ == '__main__':
    which = sys.argv[1:] or ['all']
    for w in (list(STEPS) if which == ['all'] else which):
        if w not in STEPS:
            sys.exit(f'unknown step {w}; choose from {", ".join(STEPS)} or all')
        STEPS[w]()
