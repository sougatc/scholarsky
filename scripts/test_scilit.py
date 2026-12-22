"""Offline test of the Scilit pipeline (pull_scilit.py + build_scilit.py) against a fake Scilit API.

  python3 scripts/test_scilit.py

Runs in a temporary folder with a small deep.json, so it never touches data/ or work/ and needs no
token or network. Checks: requests carry the token header, ISSN and ORCID matching, the name check
that refuses a wrong record, a clean stop on 402 with a resume on the next run, the cache, and that
data/scilit-links.json holds ids only."""
import os, sys, json, threading, subprocess, tempfile, shutil, csv
from http.server import BaseHTTPRequestHandler, HTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEEP = {
    'pulled': '16 Dec 2026', 'years': '2015–2025',
    'S': [
        {'id': 'S1', 'n': 'Journal of Peace Research', 'issn': '0022-3433', 'h': 120, 'w': 3000, 'ci': 90000},
        {'id': 'S2', 'n': 'Ethnic and Racial Studies', 'issn': '0141-9870', 'h': 110, 'w': 5000, 'ci': 80000},
        {'id': 'S3', 'n': 'Some Journal With No ISSN', 'issn': '', 'h': 5, 'w': 10, 'ci': 10},
        {'id': 'S5', 'n': 'Налоги и налогообложение', 'issn': '1812-8688', 'h': 12, 'w': 975, 'ci': 30},
        {'id': 'S4', 'n': 'Not In Scilit Review', 'issn': '1234-5678', 'h': 5, 'w': 10, 'ci': 10},
    ],
    'A': [
        {'id': 'A1', 'n': 'Timothy K. Perttula', 'orcid': '0000-0002-0799-1332', 'h': 21, 'w': 2471, 'ci': 2086},
        {'id': 'A2', 'n': 'Maria Gonzalez', 'orcid': 'https://orcid.org/0000-0001-1111-2222', 'h': 30, 'w': 200, 'ci': 5000},
        {'id': 'A3', 'n': 'No Orcid Person', 'orcid': None, 'h': 3, 'w': 10, 'ci': 5},
    ],
    'I': [], 'P': [], 'g': {'t': {}, 's': {}},
}
SOURCES = {
    '00223433': [{'id': 18422, 'source_url': 'https://www.scilit.com/sources/019f18422', 'title': 'Journal of Peace Research', 'issn': '00223433', 'eissn': '14603578', 'total_citations_edy': 95000}],
    '01419870': [{'id': 555, 'source_url': 'https://www.scilit.com/sources/019f555', 'title': 'Ethnic & Racial Studies', 'issn': '', 'eissn': '01419870', 'total_citations_edy': 300000}],
}
SOURCES['18128688'] = [{'id': 85965, 'source_url': 'https://www.scilit.com/sources/019f85965', 'title': 'НАЛОГИ и налогообложение', 'issn': '18128688', 'eissn': '', 'total_citations_edy': 29}]
SCHOLARS = {
    '0000-0002-0799-1332': [{'id': 177, 'author_url': 'https://www.scilit.com/scholars/019f177', 'full_name': 'T. K. Perttula', 'orcid': '0000-0002-0799-1332', 'h_index': 22, 'total_publications': 2500}],
    # Same ORCID but a different person: must not be linked.
    '0000-0001-1111-2222': [{'id': 999, 'author_url': 'https://www.scilit.com/scholars/019f999', 'full_name': 'John Smith', 'orcid': '0000-0001-1111-2222', 'h_index': 5, 'total_publications': 20}],
}
LIMIT = [4]   # answer 402 after this many requests, to test the stop and resume
SEEN = []


class Fake(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        SEEN.append((self.path, self.headers.get('X-Scilit-Token'), body))
        if self.headers.get('X-Scilit-Token') != 'test-token':
            return self.reply(403, {'status': 403, 'msg': 'Missing token'})
        if len(SEEN) > LIMIT[0]:
            return self.reply(402, {'status': 402, 'msg': 'You already requested 3 requests, please try again tomorrow (CEST)'})
        if self.path == '/v1/sources':
            data = SOURCES.get(body.get('issn'), [])
        elif self.path == '/v1/scholars':
            data = SCHOLARS.get(body.get('orcid'), [])
        else:
            return self.reply(404, {'status': 404, 'msg': 'Not found'})
        self.reply(200, {'status': 200, 'msg': 'Success', 'total': len(data), 'data': data})

    def reply(self, code, obj):
        b = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)


def run(tmp, script, env_extra):
    env = dict(os.environ, SCILIT_BASE=f'http://127.0.0.1:{PORT}/v1', SCILIT_TOKEN='test-token', GAP='0', **env_extra)
    env.pop('HTTPS_PROXY', None); env.pop('HTTP_PROXY', None); env.pop('https_proxy', None); env.pop('http_proxy', None)
    r = subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'pipeline', script)], cwd=tmp, env=env, capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stderr
    return r.stdout


ok = 0


def check(cond, what):
    global ok
    assert cond, 'FAILED: ' + what
    ok += 1
    print('ok', what)


srv = HTTPServer(('127.0.0.1', 0), Fake)
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
tmp = tempfile.mkdtemp()
try:
    os.makedirs(os.path.join(tmp, 'data'))
    json.dump(DEEP, open(os.path.join(tmp, 'data', 'deep.json'), 'w'))

    out = run(tmp, 'pull_scilit.py', {'DRY_RUN': '1'})
    check('6 lookups in all' in out and not SEEN, 'dry run counts 6 lookups and makes no calls')

    out = run(tmp, 'pull_scilit.py', {})
    check('Stopped: Scilit daily limit reached (402)' in out, 'stops cleanly on 402')
    check(all(t == 'test-token' for _, t, _ in SEEN), 'every request carries the X-Scilit-Token header')
    check(SEEN[0][2].get('issn') == '00223433', 'ISSN is sent without the hyphen')
    check('2 still to request' in out, 'reports what is left after the stop')

    LIMIT[0] = 100
    n_before = len(SEEN)
    out = run(tmp, 'pull_scilit.py', {})
    check(len(SEEN) - n_before == 2 and '0 still to request' in out, 'resumes the next run without repeating cached lookups')
    check(SEEN[-1][2].get('orcid') == '0000-0001-1111-2222', 'ORCID given as a URL is sent as the bare id')

    n_before = len(SEEN)
    run(tmp, 'pull_scilit.py', {})
    check(len(SEEN) == n_before, 'a full cache makes no new requests')

    out = run(tmp, 'build_scilit.py', {})
    links = json.load(open(os.path.join(tmp, 'data', 'scilit-links.json')))
    check(links['S'] == {'S1': '019f18422', 'S2': '019f555', 'S5': '019f85965'}, 'journals linked by ISSN or eISSN when the title agrees, in any script')
    check(links['A'] == {'A1': '019f177'}, 'scholar linked when the family name agrees; a different person on the same ORCID is not')
    flat = json.dumps(links)
    check(all(w not in flat for w in ('citations', 'h_index', 'total_', 'title', 'full_name')), 'the links file holds ids only, no Scilit figures or names')
    rows = list(csv.DictReader(open(os.path.join(tmp, 'work', 'scilit-crosscheck.csv'))))
    by = {r['openalex_id']: r for r in rows}
    check(by['A2']['linked'].startswith('NO') and by['A2']['flag'] == 'check', 'the name mismatch is flagged in the private report')
    check(by['S2']['flag'] == 'check', 'a citation gap over 2x is flagged')
    check(by['S1']['flag'] == '' and by['A1']['flag'] == '', 'close matches are not flagged')
    check('S4' not in by and 'S3' not in by, 'records with no match or no key are left out of the report')
    print(f'\nAll {ok} checks passed.')
finally:
    shutil.rmtree(tmp)
    srv.shutdown()
