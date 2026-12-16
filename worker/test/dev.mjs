// Local test server: runs the Worker in Node, reading API files from api/dist/v1 instead of the live site.
// node worker/test/dev.mjs  → http://localhost:8787/api/scholarsky/v1
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import worker from '../src/index.js';
const ROOT = new URL('../../api/dist/v1/', import.meta.url);
const points = [];
const env = {
  SITE: { fetch: async req => { const p = new URL(req.url).pathname.replace('/data/scholarsky/api/v1/', ''); try { return new Response(await readFile(new URL(p, ROOT)), { headers: { 'content-type': 'application/json' } }); } catch { return new Response('nf', { status: 404 }); } } },
  USAGE: { writeDataPoint: d => points.push(d) },
};
http.createServer(async (rq, rs) => {
  const body = await new Promise(r => { let b = ''; rq.on('data', c => b += c); rq.on('end', () => r(b)); });
  if (rq.url === '/__points') { rs.end(JSON.stringify(points)); return; }
  const req = new Request('https://curios-stuff.org' + rq.url, { method: rq.method, headers: rq.headers, body: ['GET', 'HEAD'].includes(rq.method) ? undefined : body });
  const res = await worker.fetch(req, env, {});
  rs.writeHead(res.status, Object.fromEntries(res.headers)); rs.end(Buffer.from(await res.arrayBuffer()));
}).listen(8787, () => console.log('ScholarSky worker on http://localhost:8787/api/scholarsky/v1'));
