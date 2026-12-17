// Tests for the fair-use guards (rate limit, size caps, stats key compare). No network needed.
// node worker/test/limits.mjs
import assert from 'node:assert/strict';
import worker, { costOf, sameText } from '../src/index.js';

const used = new Map();
const LIMIT = { limit: async ({ key, delta }) => { const n = (used.get(key) || 0) + delta; used.set(key, n); return { success: n <= 300 }; } };
const SITE = { fetch: async () => new Response('{}', { status: 404 }) };
const env = { LIMIT, SITE, USAGE: { writeDataPoint() {} } };
const call = (path, init = {}, ip = '203.0.113.1') =>
  worker.fetch(new Request('https://curios-stuff.org/api/scholarsky' + path, { ...init, headers: { 'cf-connecting-ip': ip, ...(init.headers || {}) } }), env, { waitUntil() {} });

// costs
const r = p => new Request('https://x' + p);
assert.equal(costOf(r('/v1/search'), '/v1/search'), 5);
assert.equal(costOf(r('/v1/rank'), '/v1/rank'), 3);
assert.equal(costOf(r('/v1/topics/t1'), '/v1/topics/t1'), 1);
assert.equal(costOf(new Request('https://x', { method: 'POST' }), '/mcp'), 4);

// timing-safe compare
assert.ok(sameText('abc', 'abc'));
assert.ok(!sameText('abc', 'abd'));
assert.ok(!sameText('abc', 'abcd'));
assert.ok(!sameText('', 'a'));

// long search text: 400
let res = await call('/v1/search?q=' + 'a'.repeat(201));
assert.equal(res.status, 400);

// long address: 414
res = await call('/v1/topics/' + 'x'.repeat(2100));
assert.equal(res.status, 414);

// oversized MCP message: 413 with a JSON-RPC error
res = await call('/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping', pad: 'x'.repeat(40000) }) });
assert.equal(res.status, 413);
assert.equal((await res.json()).error.code, -32600);

// flood: 60 searches (5 units each) use up 300 units; the next request is refused with Retry-After
used.clear();
for (let i = 0; i < 60; i++) await call('/v1/search?q=history', {}, '198.51.100.7');
res = await call('/v1/search?q=history', {}, '198.51.100.7');
assert.equal(res.status, 429);
assert.equal(res.headers.get('retry-after'), '60');
// another client is not affected
res = await call('/v1/search?q=' + 'a'.repeat(201), {}, '198.51.100.8');
assert.equal(res.status, 400);

console.log('limits: all checks passed');
