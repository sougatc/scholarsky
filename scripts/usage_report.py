#!/usr/bin/env python3
"""Print ScholarSky API and MCP usage from Workers Analytics Engine.

    CF_ACCOUNT_ID=... CF_API_TOKEN=... python3 scripts/usage_report.py [days]

The token needs the "Account Analytics: Read" permission. Counts are anonymous: no IP addresses or
query text are stored, only surface (api or mcp), endpoint or tool, client family, country, status
and response time.
"""
import json, os, sys, urllib.request

DAYS = int(sys.argv[1]) if len(sys.argv) > 1 else 30
ACC, TOK = os.environ.get('CF_ACCOUNT_ID'), os.environ.get('CF_API_TOKEN')
if not (ACC and TOK):
    sys.exit('Set CF_ACCOUNT_ID and CF_API_TOKEN (Account Analytics: Read).')
QUERIES = [
    ('Totals', "SELECT blob1 AS surface, SUM(_sample_interval) AS requests, round(AVG(double2)) AS avg_ms FROM scholarsky_usage WHERE timestamp > NOW() - INTERVAL '%d' DAY GROUP BY surface ORDER BY requests DESC"),
    ('Endpoints and tools', "SELECT blob1 AS surface, blob2 AS name, SUM(_sample_interval) AS requests FROM scholarsky_usage WHERE timestamp > NOW() - INTERVAL '%d' DAY GROUP BY surface, name ORDER BY requests DESC LIMIT 30"),
    ('Clients', "SELECT blob3 AS client, SUM(_sample_interval) AS requests FROM scholarsky_usage WHERE timestamp > NOW() - INTERVAL '%d' DAY GROUP BY client ORDER BY requests DESC"),
    ('Countries', "SELECT blob4 AS country, SUM(_sample_interval) AS requests FROM scholarsky_usage WHERE timestamp > NOW() - INTERVAL '%d' DAY GROUP BY country ORDER BY requests DESC LIMIT 20"),
    ('By day', "SELECT toDate(timestamp) AS day, SUM(_sample_interval) AS requests FROM scholarsky_usage WHERE timestamp > NOW() - INTERVAL '%d' DAY GROUP BY day ORDER BY day"),
]
for title, sql in QUERIES:
    req = urllib.request.Request('https://api.cloudflare.com/client/v4/accounts/%s/analytics_engine/sql' % ACC, data=(sql % DAYS).encode(), headers={'Authorization': 'Bearer ' + TOK}, method='POST')
    rows = json.load(urllib.request.urlopen(req))['data']
    print('\n== %s (last %d days)' % (title, DAYS))
    if not rows:
        print('   no data yet'); continue
    cols = list(rows[0])
    print('   ' + ' | '.join(cols))
    for r in rows:
        print('   ' + ' | '.join(str(r[c]) for c in cols))
