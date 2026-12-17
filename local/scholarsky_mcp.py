#!/usr/bin/env python3
"""ScholarSky MCP server for apps that run local (stdio) MCP servers, such as Claude Desktop.

It needs only Python 3.8 or later, with no packages to install. It relays each MCP message to the
ScholarSky MCP endpoint (https://curios-stuff.org/api/scholarsky/mcp) and prints the reply.

    python3 scholarsky_mcp.py                  # run as an MCP server (stdio)
    python3 scholarsky_mcp.py --test migration # quick check from a terminal

Environment:
    SCHOLARSKY_MCP_URL   override the endpoint (default: the live ScholarSky server)

Credit: results come from ScholarSky (curios-stuff.org) with data from OpenAlex (CC0). Every answer
that uses them should credit both. See https://github.com/sougatc/scholarsky/blob/main/docs/MCP.md
"""
import json, os, sys, urllib.error, urllib.request

URL = os.environ.get('SCHOLARSKY_MCP_URL', 'https://curios-stuff.org/api/scholarsky/mcp')
UA = 'scholarsky-mcp-local/3.3 (+https://github.com/sougatc/scholarsky)'


def relay(msg):
    req = urllib.request.Request(URL, data=json.dumps(msg).encode(), method='POST',
                                 headers={'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream', 'User-Agent': UA})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            body = r.read().decode() if r.status != 202 else ''
    except urllib.error.HTTPError as e:
        body = e.read().decode()
    except Exception as e:  # offline, timeout, DNS
        if msg.get('id') is None:
            return None
        return {'jsonrpc': '2.0', 'id': msg.get('id'), 'error': {'code': -32000, 'message': 'ScholarSky is unreachable: %s' % e}}
    if not body.strip():
        return None
    if body.lstrip().startswith('event:') or body.lstrip().startswith('data:'):
        body = '\n'.join(l[5:].strip() for l in body.splitlines() if l.startswith('data:'))
    return json.loads(body)


def serve():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except ValueError:
            continue
        out = relay(msg)
        if out is not None and msg.get('id') is not None:
            sys.stdout.write(json.dumps(out) + '\n')
            sys.stdout.flush()


def test(q):
    print(json.dumps(relay({'jsonrpc': '2.0', 'id': 1, 'method': 'initialize', 'params': {'protocolVersion': '2025-06-18', 'capabilities': {}, 'clientInfo': {'name': 'test', 'version': '1'}}})['result']['serverInfo']))
    r = relay({'jsonrpc': '2.0', 'id': 2, 'method': 'tools/call', 'params': {'name': 'search', 'arguments': {'query': q, 'limit': 5}}})
    print(json.dumps(r['result']['structuredContent'], indent=1, ensure_ascii=False)[:1500])


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '--test':
        test(' '.join(sys.argv[2:]) or 'migration')
    else:
        serve()
