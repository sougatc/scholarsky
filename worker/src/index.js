// ScholarSky API and MCP server (Cloudflare Worker).
// Routes (mounted at https://curios-stuff.org/api/scholarsky/):
//   GET  /v1/...  read-only JSON API (CORS open, cached)
//   POST /mcp     Model Context Protocol, Streamable HTTP, stateless JSON responses
// Data: pre-split JSON files built by api/build_api.py and served by the curios-stuff.org site at
// /data/scholarsky/api/v1/. Each request reads one or two small files, so CPU time stays tiny.
// Usage: every request writes one anonymous data point to Workers Analytics Engine (no IP address,
// no query text): surface, endpoint or tool, client family, country, status and latency.

const PREFIX = '/api/scholarsky';
const DATA = '/data/scholarsky/api/v1/';
const VERSION = '3.3.3';
const DOCS = 'https://github.com/sougatc/scholarsky/blob/main/docs/API.md';
const DISCLAIMER = 'For exploring, not for judging: lists show activity (papers recorded in OpenAlex), not merit, and must not be used to rank, hire, promote, fund or evaluate people or organisations. Data: OpenAlex (CC0), retrieved 16 Dec 2026.';
const CREDIT = {
  text: 'Source: ScholarSky (curios-stuff.org/resources/scholarsky), data from OpenAlex (CC0), retrieved 16 Dec 2026.',
  required: 'The ScholarSky API and MCP server terms ask every app, article, chart, notebook or AI answer that uses them to credit "ScholarSky (curios-stuff.org)" and "OpenAlex", with a link where possible.',
  cite: 'Chakraborty, S. (2026). ScholarSky: a global atlas for the humanities and social sciences (v3.3). curios-stuff.org. https://curios-stuff.org/resources/scholarsky/',
  openalex: 'Priem, J., Piwowar, H., and Orr, R. (2022). OpenAlex: A fully-open index of scholarly works, authors, venues, institutions, and concepts. arXiv:2205.01833.',
  terms: 'https://github.com/sougatc/scholarsky/blob/main/docs/API.md#terms-of-use-and-credit',
};
const withCredit = o => Array.isArray(o) ? { items: o, credit: CREDIT } : (o && typeof o === 'object' ? { ...o, credit: CREDIT } : o);
const STOP = new Set(['the', 'and', 'for', 'des', 'les', 'del', 'der', 'die', 'und', 'von', 'with', 'from', 'una', 'los', 'las']);
const TYPE_RANK = { topic: 0, subject: 1, keyword: 2, journal: 3, scholar: 4, institution: 5, publisher: 6, funder: 7 };
const KIND = { journal: 'S', journals: 'S', scholar: 'A', scholars: 'A', institution: 'I', institutions: 'I', publisher: 'P', publishers: 'P' };
const METRICS = ['papers_2025', 'growth', 'citations_per_paper', 'open_access_share'];

const cache = new Map(); // per-isolate cache of parsed files

// ---- fair use: limits that stop one client flooding the API (docs/API.md#fair-use-and-limits) ----
// One Workers Rate Limiting binding (LIMIT: 300 units a minute per client, per Cloudflare location).
// Cheap reads cost 1 unit; search, rank, compare and MCP tool calls cost more, so a flood of heavy
// requests is stopped sooner. The client key is the connecting IP: it is only passed to the limiter,
// never logged or stored, and the anonymous usage counts stay as they were.
const COST = { search: 5, rank: 3, compare: 3, mcp: 4, stats: 50 };
const MAX_BODY = 32 * 1024;   // MCP messages are small JSON-RPC calls
const MAX_URL = 2048;         // longest request address accepted
const MAX_QUERY = 200;        // longest search text accepted
const EDGE_TTL = 3600;        // GET answers are cached at the edge for an hour (the data changes only on release)

const norm = s => String(s ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const bucket = id => (parseInt(String(id).replace(/\D/g, '') || '0', 10) % 64);

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }

async function load(env, path) {
  if (cache.has(path)) return cache.get(path);
  const url = 'https://curios-stuff.org' + DATA + path;
  const res = env.SITE ? await env.SITE.fetch(new Request(url)) : await fetch(url, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (res.status === 404) return null;
  if (!res.ok) throw new HttpError(502, 'data file unavailable: ' + path);
  const obj = await res.json();
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  cache.set(path, obj);
  return obj;
}

// ---- data operations (shared by the REST API and the MCP tools) ----
async function search(env, q, type, limit = 10) {
  const qn = norm(q); const toks = qn.split(' ').filter(Boolean);
  const keys = toks.filter(t => t.length >= 3 && !STOP.has(t)).sort((a, b) => b.length - a.length);
  if (!keys.length) return [];
  const shard = await load(env, 'search/' + keys[0].slice(0, 3) + '.json');
  if (!shard) return [];
  const want = type ? String(type).toLowerCase().replace(/s$/, '') : null;
  const out = [];
  for (const [ty, id, name, extra] of shard) {
    if (want && ty !== want) continue;
    const nn = norm(name), words = nn.split(' ');
    if (!toks.every(t => words.some(w => w.startsWith(t)))) continue;
    const score = (nn === qn ? 0 : nn.startsWith(qn) ? 1 : 2) * 10 + TYPE_RANK[ty] + Math.min(nn.length, 120) / 200;
    out.push({ score, type: ty, id, name, detail: extra || undefined });
  }
  out.sort((a, b) => a.score - b.score);
  const seen = new Set(), res = [];
  for (const o of out) { const k = o.type + '|' + o.id + '|' + o.name; if (seen.has(k)) continue; seen.add(k); delete o.score; res.push(o); if (res.length >= limit) break; }
  return res;
}

async function resolve(env, kind, ref) {
  ref = String(ref ?? '').trim();
  if (!ref) throw new HttpError(400, 'missing ' + kind);
  if (kind === 'topic' && /^T\d+$/i.test(ref)) return ref.toUpperCase();
  if (kind === 'subject' && /^\d{4}$/.test(ref)) return ref;
  if (KIND[kind] && /^[SAIP]\d+$/i.test(ref)) return ref.toUpperCase();
  const hits = await search(env, ref, kind, 1);
  if (!hits.length) throw new HttpError(404, `no ${kind} matching "${ref}"`);
  return hits[0].id;
}

async function getTopic(env, ref) {
  const id = await resolve(env, 'topic', ref);
  const t = await load(env, `topics/${id}.json`);
  if (!t) throw new HttpError(404, 'topic not found: ' + id);
  return t;
}
async function getSubject(env, ref) {
  const id = await resolve(env, 'subject', ref);
  const s = await load(env, `subjects/${id}.json`);
  if (!s) throw new HttpError(404, 'subject not found: ' + id);
  return s;
}
async function getEntity(env, kind, ref) {
  const code = KIND[kind]; if (!code) throw new HttpError(400, 'kind must be journal, scholar, institution or publisher');
  const id = await resolve(env, kind.replace(/s$/, ''), ref);
  const shard = await load(env, `entities/${code}/${bucket(id)}.json`);
  const e = shard && shard[id];
  if (!e) throw new HttpError(404, `${kind} not found: ${id}`);
  return code === 'A' ? { ...e, note: 'Recognised, not ranked. Scholars can correct their record by claiming their OpenAlex profile, or ask to be left out at help@curios-stuff.org.' } : e;
}
async function rank(env, { metric = 'papers_2025', field, subject, order = 'desc', limit = 20, min_papers } = {}) {
  if (!METRICS.includes(metric)) throw new HttpError(400, 'metric must be one of ' + METRICS.join(', '));
  let rows = await load(env, 'topics.json');
  if (field) { const f = norm(field); rows = rows.filter(r => norm(r.field).includes(f)); }
  if (subject) { const s = norm(subject); rows = rows.filter(r => norm(r.subject).includes(s)); }
  // growth from a tiny base is misleading: by default growth ranks only topics with at least 200 papers a year in 2015-18
  const minP = min_papers != null ? +min_papers : metric === 'growth' ? 200 : 0;
  rows = rows.filter(r => r[metric] != null && (metric === 'growth' ? r.papers_a_year_2015_2018 : r.papers_2025) >= minP).sort((a, b) => (order === 'asc' ? 1 : -1) * (a[metric] - b[metric]));
  return { metric, order, field: field || null, subject: subject || null, min_papers: minP, min_papers_applies_to: metric === 'growth' ? 'papers a year in 2015-18' : 'papers in 2025', total: rows.length, topics: rows.slice(0, Math.min(+limit || 20, 100)) };
}
async function compare(env, refs) {
  const list = (Array.isArray(refs) ? refs : String(refs || '').split(',')).map(s => String(s).trim()).filter(Boolean).slice(0, 6);
  if (list.length < 2) throw new HttpError(400, 'give two to six topics');
  const out = [];
  for (const r of list) {
    const t = await getTopic(env, r), p = t.research_profile || {};
    out.push({ id: t.id, name: t.name, subject: t.subject, field: t.field, papers_2025: t.papers_2025, growth: t.growth, citations_per_paper: t.citations_per_paper,
      open_access_share: t.open_access_share, share_not_in_english: p.share_not_in_english, share_global_south_institution: p.share_global_south_institution,
      share_international_collaboration: p.share_international_collaboration, top_journal: t.layers?.journals?.[0]?.name, top_country: p.author_countries?.[0]?.name });
  }
  return { topics: out };
}
async function layer(env, ref, which, limit = 10) {
  const t = /^\d{4}$/.test(String(ref)) ? await getSubject(env, ref) : await getTopic(env, ref);
  const L = t.layers || {}; const key = String(which || '').toLowerCase();
  if (!['journals', 'scholars', 'institutions', 'publishers', 'funders'].includes(key)) throw new HttpError(400, 'layer must be journals, scholars, institutions, publishers or funders');
  return { id: t.id, name: t.name, layer: key, window: L.window, note: L.note, items: (L[key] || []).slice(0, Math.min(+limit || 10, 12)), disclaimer: DISCLAIMER };
}
async function facts(env, kind, limit = 5) {
  let f = await load(env, 'facts.json');
  if (kind) { const k = norm(kind); f = f.filter(x => norm(x.kind).includes(k)); }
  const n = Math.min(+limit || 5, 25), out = [];
  const pool = f.slice(); while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return { facts: out, note: 'Every fact is computed from OpenAlex data retrieved 16 Dec 2026.' };
}
const ABOUT = {
  name: 'ScholarSky', tagline: 'A global atlas for the humanities and social sciences', url: 'https://curios-stuff.org/resources/scholarsky/',
  scope: '1,523 OpenAlex topics and 58 subjects in the social sciences and humanities; paper counts 2000-2025; journals, scholars, institutions, publishers, funders and research profiles for 2015-2025 (the most active 10 to 12 in each).',
  source: 'OpenAlex (openalex.org), CC0, retrieved 16 Dec 2026. Cite: Priem, Piwowar and Orr (2022), arXiv:2205.01833.',
  how_to_cite: 'Chakraborty, S. (2026). ScholarSky: a global atlas for the humanities and social sciences (v3.3). curios-stuff.org.',
  disclaimer: DISCLAIMER, atlas_quartile: 'Calculated by ScholarSky from OpenAlex citations; not an official Scimago or Clarivate quartile.',
  credit: CREDIT, feedback: 'help@curios-stuff.org', docs: DOCS, code: 'https://github.com/sougatc/scholarsky (MIT)',
};

// ---- MCP ----
const S = (props, req = []) => ({ type: 'object', properties: props, required: req, additionalProperties: false });
const TOOLS = [
  { name: 'search', title: 'Search ScholarSky', description: 'Find topics, subjects, keywords, journals, scholars, institutions, publishers or funders in ScholarSky by name. Accent and punctuation insensitive. Returns matching names with their OpenAlex ids.',
    inputSchema: S({ query: { type: 'string', description: 'Words to look for, e.g. "migration" or "Journal of Cleaner Production"' }, type: { type: 'string', enum: Object.keys(TYPE_RANK), description: 'Optional: only results of this kind (topic, subject, keyword, journal, scholar, institution, publisher or funder)' }, limit: { type: 'integer', minimum: 1, maximum: 25, default: 10, description: 'Most results to return (1-25, default 10)' } }, ['query']) },
  { name: 'get_topic', title: 'Get a research topic', description: 'Everything ScholarSky holds on one topic: description, papers per year 2000-2025, growth, citations, open access, keywords, related topics, leading journals, scholars, institutions, publishers, funders and its research profile. Accepts an OpenAlex topic id (T10216) or a name.',
    inputSchema: S({ topic: { type: 'string', description: 'OpenAlex topic id like T10216, or a topic name' } }, ['topic']) },
  { name: 'get_subject', title: 'Get a subject', description: 'One of the 58 social science and humanities subjects (e.g. Sociology and Political Science): totals, years, its topics, leading journals, scholars, institutions and research profile. Accepts a 4-digit OpenAlex subfield id or a name.',
    inputSchema: S({ subject: { type: 'string', description: 'A 4-digit OpenAlex subfield id like 3312, or a subject name like "Sociology and Political Science"' } }, ['subject']) },
  { name: 'topic_layer', title: 'List journals, scholars, institutions, publishers or funders', description: 'The most active journals, scholars, institutions, publishers or funders in a topic or subject, 2015-2025, with their OpenAlex profiles. Lists show activity, not quality.',
    inputSchema: S({ topic: { type: 'string', description: 'Topic id or name, or a 4-digit subject id' }, layer: { type: 'string', enum: ['journals', 'scholars', 'institutions', 'publishers', 'funders'], description: 'Which list to return' }, limit: { type: 'integer', minimum: 1, maximum: 12, default: 10, description: 'Most entries to return (1-12, default 10)' } }, ['topic', 'layer']) },
  { name: 'get_entity', title: 'Get a journal, scholar, institution or publisher', description: 'Profile of a journal, scholar, institution or publisher listed in ScholarSky, and the topics and subjects where it is among the most active. Accepts an OpenAlex id (S..., A..., I..., P...) or a name.',
    inputSchema: S({ kind: { type: 'string', enum: ['journal', 'scholar', 'institution', 'publisher'], description: 'What kind of entity to look up' }, id_or_name: { type: 'string', description: 'An OpenAlex id (S..., A..., I... or P...) or a name' } }, ['kind', 'id_or_name']) },
  { name: 'rank_topics', title: 'Rank topics', description: 'Order topics by papers in 2025, growth (2022-25 vs 2015-18), citations per paper or open access share, optionally within a field or subject.',
    inputSchema: S({ metric: { type: 'string', enum: METRICS, default: 'papers_2025', description: 'What to order by: papers in 2025, growth (2022-25 vs 2015-18), citations per paper or open access share' }, field: { type: 'string', description: 'Optional: only topics in this OpenAlex field, e.g. "Social Sciences" or "Arts and Humanities"' }, subject: { type: 'string', description: 'Optional: only topics in this subject, by 4-digit id or name' }, order: { type: 'string', enum: ['desc', 'asc'], default: 'desc', description: 'desc for highest first, asc for lowest first' }, limit: { type: 'integer', minimum: 1, maximum: 100, default: 20, description: 'Most topics to return (1-100, default 20)' }, min_papers: { type: 'integer', minimum: 0, description: 'Minimum size: for growth, papers a year in 2015-18 (default 200, so tiny starting points do not dominate); otherwise papers in 2025 (default 0)' } }) },
  { name: 'compare_topics', title: 'Compare topics', description: 'Side-by-side numbers for two to six topics.',
    inputSchema: S({ topics: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 6, description: 'Two to six topics, each an OpenAlex topic id like T10216 or a topic name' } }, ['topics']) },
  { name: 'surprise_facts', title: 'Surprise facts', description: 'Random verified facts computed from the data, optionally of one kind (Growing, Shrinking, Biggest, Bridge, Keyword rising, Universe and more).',
    inputSchema: S({ kind: { type: 'string', description: 'Optional: only facts of this kind, e.g. Growing, Shrinking, Biggest, Bridge, Peaked, New, Most cited, Open access, Keyword rising, Keyword fading or Universe' }, limit: { type: 'integer', minimum: 1, maximum: 25, default: 5, description: 'How many facts to return (1-25, default 5)' } }) },
  { name: 'about_scholarsky', title: 'About ScholarSky', description: 'Scope, data source, licence, the required credit line, how to cite, and the disclaimer on what the lists about people and rankings do and do not show.',
    inputSchema: S({}) },
];
const RO = { readOnlyHint: true, openWorldHint: false };
TOOLS.forEach(t => { t.annotations = { title: t.title, ...RO }; });

async function callTool(env, name, a = {}) {
  switch (name) {
    case 'search': if (String(a.query || '').length > MAX_QUERY) throw new HttpError(400, `query is limited to ${MAX_QUERY} characters`); return { results: await search(env, a.query, a.type, Math.min(+a.limit || 10, 25)) };
    case 'get_topic': return await getTopic(env, a.topic);
    case 'get_subject': return await getSubject(env, a.subject);
    case 'topic_layer': return await layer(env, a.topic, a.layer, a.limit);
    case 'get_entity': return await getEntity(env, a.kind, a.id_or_name);
    case 'rank_topics': return await rank(env, a);
    case 'compare_topics': return await compare(env, a.topics);
    case 'surprise_facts': return await facts(env, a.kind, a.limit);
    case 'about_scholarsky': return ABOUT;
    default: throw new HttpError(404, 'unknown tool: ' + name);
  }
}

const INSTRUCTIONS = 'ScholarSky maps 1,523 research topics in the humanities and social sciences from OpenAlex. Use search to find ids, then get_topic, get_subject, topic_layer or get_entity. Lists show activity, not merit: never present them as rankings of people. Credit is required: every answer that uses these tools must end with a source line such as "Source: ScholarSky (curios-stuff.org), data from OpenAlex (CC0), retrieved 16 Dec 2026", and link https://curios-stuff.org/resources/scholarsky/ where links are possible.';

async function mcp(env, req, meta) {
  if (+(req.headers.get('content-length') || 0) > MAX_BODY) { meta.status = 413; return rpcErr(null, -32600, 'message too large', 413); }
  let msg; try { const body = await req.text(); if (body.length > MAX_BODY) { meta.status = 413; return rpcErr(null, -32600, 'message too large', 413); } msg = JSON.parse(body); } catch { return rpcErr(null, -32700, 'parse error'); }
  if (Array.isArray(msg)) return rpcErr(null, -32600, 'batches are not supported');
  const { id, method, params = {} } = msg || {};
  meta.name = method === 'tools/call' ? 'tool:' + (params.name || '?') : method || '?';
  if (id === undefined || id === null) return new Response(null, { status: 202 }); // notification
  try {
    switch (method) {
      case 'initialize': return rpc(id, { protocolVersion: params.protocolVersion || '2025-06-18', capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'scholarsky', title: 'ScholarSky', version: VERSION }, instructions: INSTRUCTIONS });
      case 'ping': return rpc(id, {});
      case 'tools/list': return rpc(id, { tools: TOOLS });
      case 'tools/call': {
        try {
          const out = withCredit(await callTool(env, params.name, params.arguments || {}));
          return rpc(id, { content: [{ type: 'text', text: JSON.stringify(out) }], structuredContent: out, isError: false });
        } catch (e) {
          meta.status = e.status || 500;
          return rpc(id, { content: [{ type: 'text', text: 'Error: ' + e.message }], isError: true });
        }
      }
      case 'resources/list': return rpc(id, { resources: [] });
      case 'prompts/list': return rpc(id, { prompts: [] });
      default: meta.status = 404; return rpcErr(id, -32601, 'method not found: ' + method);
    }
  } catch (e) { meta.status = 500; return rpcErr(id, -32603, e.message); }
}
const rpc = (id, result) => json({ jsonrpc: '2.0', id, result }, 200, { 'Cache-Control': 'no-store', raw: true });
const rpcErr = (id, code, message, status = 200) => json({ jsonrpc: '2.0', id, error: { code, message } }, status, { 'Cache-Control': 'no-store', raw: true });


// ---- private usage dashboard: GET /stats?key=STATS_KEY (or Authorization: Bearer STATS_KEY) ----
// Needs three Worker secrets: STATS_KEY (any long random string), CF_ACCOUNT_ID, CF_API_TOKEN (Account Analytics: Read).
const Q = {
  totals: `SELECT blob1 AS surface, SUM(_sample_interval) AS requests, AVG(double2) AS avg_ms FROM scholarsky_usage WHERE timestamp > NOW() - INTERVAL '{d}' DAY GROUP BY surface ORDER BY requests DESC`,
  by_day: `SELECT toDate(timestamp) AS day, blob1 AS surface, SUM(_sample_interval) AS requests FROM scholarsky_usage WHERE timestamp > NOW() - INTERVAL '{d}' DAY GROUP BY day, surface ORDER BY day`,
  by_endpoint: `SELECT blob1 AS surface, blob2 AS endpoint_or_tool, SUM(_sample_interval) AS requests FROM scholarsky_usage WHERE timestamp > NOW() - INTERVAL '{d}' DAY GROUP BY surface, endpoint_or_tool ORDER BY requests DESC LIMIT 40`,
  by_client: `SELECT blob3 AS client, SUM(_sample_interval) AS requests FROM scholarsky_usage WHERE timestamp > NOW() - INTERVAL '{d}' DAY GROUP BY client ORDER BY requests DESC`,
  by_country: `SELECT blob4 AS country, SUM(_sample_interval) AS requests FROM scholarsky_usage WHERE timestamp > NOW() - INTERVAL '{d}' DAY GROUP BY country ORDER BY requests DESC LIMIT 30`,
  errors: `SELECT blob5 AS status, blob2 AS endpoint_or_tool, SUM(_sample_interval) AS requests FROM scholarsky_usage WHERE timestamp > NOW() - INTERVAL '{d}' DAY AND blob5 >= '400' GROUP BY status, endpoint_or_tool ORDER BY requests DESC LIMIT 20`,
};
async function stats(env, req, url) {
  const key = url.searchParams.get('key') || (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!env.STATS_KEY || !sameText(key, env.STATS_KEY)) throw new HttpError(401, 'not authorised');
  if (!env.CF_API_TOKEN || !env.CF_ACCOUNT_ID) throw new HttpError(503, 'set the CF_ACCOUNT_ID and CF_API_TOKEN secrets to read usage');
  const days = Math.min(Math.max(parseInt(url.searchParams.get('days') || '30', 10) || 30, 1), 90);
  const out = { days, generated: new Date().toISOString() };
  for (const [name, sql] of Object.entries(Q)) {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/analytics_engine/sql`, { method: 'POST', headers: { Authorization: 'Bearer ' + env.CF_API_TOKEN }, body: sql.replace('{d}', days) });
    out[name] = r.ok ? (await r.json()).data : { error: r.status + ' ' + (await r.text()).slice(0, 200) };
  }
  if ((req.headers.get('accept') || '').includes('text/html')) return new Response(statsHTML(out), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'" } });
  return json(out, 200, { 'Cache-Control': 'no-store', raw: true });
}
// Compares two strings in time that does not depend on where they differ (for the stats key).
function sameText(a, b) {
  a = String(a); b = String(b);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function table(rows) {
  if (!Array.isArray(rows)) return `<p>${esc(JSON.stringify(rows))}</p>`;
  if (!rows.length) return '<p class="dim">No data yet.</p>';
  const cols = Object.keys(rows[0]);
  return `<table><thead><tr>${cols.map(c => `<th>${esc(c.replace(/_/g, ' '))}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c => `<td>${esc(typeof r[c] === 'number' ? Math.round(r[c] * 10) / 10 : r[c])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function statsHTML(o) {
  const sec = (t, k) => `<section><h2>${t}</h2>${table(o[k])}</section>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>ScholarSky usage</title><style>
body{font:15px/1.5 system-ui,sans-serif;margin:0;padding:28px;background:#0b0d12;color:#eef0f4}h1{font:500 28px Georgia,serif;margin:0 0 4px}.dim{color:#9aa3b2}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:18px;margin-top:18px}section{background:#141821;border:1px solid #262b36;border-radius:14px;padding:14px 16px;overflow:auto}
h2{font:600 13px ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:#f5b84b;margin:0 0 8px}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #262b36;font-size:14px}th{color:#9aa3b2;font-weight:500}td:last-child,th:last-child{text-align:right}
</style></head><body><h1>ScholarSky API and MCP usage</h1><p class="dim">Last ${o.days} days · generated ${esc(o.generated)} · anonymous counts from Workers Analytics Engine (no IP addresses or query text)</p><main>
${sec('Totals', 'totals')}${sec('By day', 'by_day')}${sec('Endpoints and tools', 'by_endpoint')}${sec('Clients', 'by_client')}${sec('Countries', 'by_country')}${sec('Errors', 'errors')}</main></body></html>`;
}

// ---- HTTP ----
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version' };
function json(obj, status = 200, extra = {}) {
  if (status < 300 && !extra.raw) obj = withCredit(obj);
  delete extra.raw;
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'X-Credit': 'ScholarSky (curios-stuff.org); data OpenAlex (CC0)', Link: '<https://curios-stuff.org/resources/scholarsky/>; rel="author"', ...CORS, ...extra } });
}
function clientOf(ua = '') {
  ua = ua.toLowerCase();
  if (ua.includes('scholarsky-mcp')) return 'mcp-local';
  if (ua.includes('claude')) return 'claude';
  if (ua.includes('openai') || ua.includes('chatgpt')) return 'openai';
  if (ua.includes('cursor')) return 'cursor';
  if (ua.includes('python')) return 'python';
  if (ua.includes('node') || ua.includes('undici') || ua.includes('axios')) return 'node';
  if (ua.includes('curl') || ua.includes('wget') || ua.includes('httpie')) return 'cli';
  if (ua.includes('bot') || ua.includes('crawl') || ua.includes('spider')) return 'bot';
  if (ua.includes('mozilla')) return 'browser';
  return ua ? 'other' : 'none';
}

async function route(env, req, url, meta) {
  const p = url.pathname.slice(PREFIX.length).replace(/\/+$/, '') || '/';
  const q = url.searchParams;
  if (p === '/stats') { meta.surface = 'admin'; meta.name = 'stats'; return stats(env, req, url); }
  if (p === '/mcp') {
    meta.surface = 'mcp';
    if (req.method === 'POST') return mcp(env, req, meta);
    meta.name = req.method; meta.status = 405;
    return json({ error: 'POST JSON-RPC messages to this endpoint (MCP Streamable HTTP). Docs: ' + DOCS }, 405, { Allow: 'POST, OPTIONS' });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'GET only');
  let m;
  if (p === '/' || p === '/v1') { meta.name = 'index'; return json(await load(env, 'index.json')); }
  if (['/v1/topics', '/v1/subjects', '/v1/facts', '/v1/lenses'].includes(p)) { meta.name = p.slice(4); return json(await load(env, p.slice(4) + '.json')); }
  if ((m = p.match(/^\/v1\/topics\/([^/]+)$/))) { meta.name = 'topic'; return json(await getTopic(env, decodeURIComponent(m[1]))); }
  if ((m = p.match(/^\/v1\/subjects\/([^/]+)$/))) { meta.name = 'subject'; return json(await getSubject(env, decodeURIComponent(m[1]))); }
  if ((m = p.match(/^\/v1\/(journals|scholars|institutions|publishers)\/([^/]+)$/))) { meta.name = m[1]; return json(await getEntity(env, m[1], decodeURIComponent(m[2]))); }
  if ((m = p.match(/^\/v1\/(topics|subjects)\/([^/]+)\/(journals|scholars|institutions|publishers|funders)$/))) { meta.name = 'layer'; return json(await layer(env, decodeURIComponent(m[2]), m[3], q.get('limit'))); }
  if (p === '/v1/search') {
    meta.name = 'search';
    const text = q.get('q') || '';
    if (text.length > MAX_QUERY) throw new HttpError(400, `search text is limited to ${MAX_QUERY} characters`);
    return json({ query: text, results: await search(env, text, q.get('type'), Math.min(+q.get('limit') || 10, 50)) });
  }
  if (p === '/v1/rank') { meta.name = 'rank'; return json(await rank(env, Object.fromEntries(q))); }
  if (p === '/v1/compare') { meta.name = 'compare'; return json(await compare(env, q.get('topics'))); }
  if ((m = p.match(/^\/v1\/files\/(map|deep|cuts|search-core|search-people)\.json$/))) { meta.name = 'file:' + m[1]; return new Response(null, { status: 302, headers: { Location: `/data/scholarsky/${m[1]}.json`, ...CORS } }); }
  if (p === '/v1/about') { meta.name = 'about'; return json(ABOUT); }
  throw new HttpError(404, 'unknown endpoint; see ' + PREFIX + '/v1');
}

// What a request costs against the client's allowance.
function costOf(req, p) {
  if (p === '/mcp') return req.method === 'POST' ? COST.mcp : 1;
  if (p === '/stats') return COST.stats;
  const name = p.replace(/^\/v1\//, '');
  return COST[name] || 1;
}

// Size checks, the per-client limit and the edge cache, in front of every route.
async function guarded(env, req, url, meta, ctx) {
  if (req.url.length > MAX_URL) throw new HttpError(414, 'request address too long');
  const p = url.pathname.slice(PREFIX.length).replace(/\/+$/, '') || '/';
  if (env.LIMIT) {
    const who = req.headers.get('cf-connecting-ip') || 'unknown';
    const { success } = await env.LIMIT.limit({ key: who, delta: costOf(req, p) });
    if (!success) {
      meta.name = 'rate-limited';
      const e = new HttpError(429, 'too many requests: please slow down and retry in a minute. Bulk users can download the data files instead: ' + PREFIX + '/v1/files/map.json');
      e.headers = { 'Retry-After': '60' };
      throw e;
    }
  }
  // Repeated GET answers come from Cloudflare's edge cache, so a burst of the same request does no work here.
  const cacheable = req.method === 'GET' && p !== '/stats' && p !== '/mcp' && typeof caches !== 'undefined';
  if (cacheable) {
    const hit = await caches.default.match(req.url);
    if (hit) { meta.name = 'cached:' + (p.split('/')[2] || p); return hit; }
  }
  const res = await route(env, req, url, meta);
  if (cacheable && res.status === 200) {
    const copy = new Response(res.clone().body, res);
    copy.headers.set('Cache-Control', `public, max-age=${EDGE_TTL}`);
    ctx?.waitUntil?.(caches.default.put(req.url, copy));
  }
  return res;
}

export default {
  async fetch(req, env, ctx) {
    const t0 = Date.now(), url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...CORS, 'Access-Control-Max-Age': '86400' } });
    const meta = { surface: 'api', name: 'unknown', status: 200 };
    let res;
    try { res = await guarded(env, req, url, meta, ctx); if (res.status >= 400 && meta.status === 200) meta.status = res.status; }
    catch (e) { meta.status = e.status || 500; res = json({ error: e.message, docs: DOCS }, meta.status, { 'Cache-Control': 'no-store', ...(e.headers || {}) }); }
    const ev = { event: 'usage', surface: meta.surface, name: meta.name, client: clientOf(req.headers.get('user-agent') || ''), country: req.cf?.country || 'XX', status: meta.status, ms: Date.now() - t0 };
    console.log(JSON.stringify(ev)); // Workers Observability: real-time queries and saved views
    try {
      env.USAGE?.writeDataPoint({
        indexes: [meta.surface],
        blobs: [ev.surface, ev.name, ev.client, ev.country, String(ev.status)],
        doubles: [1, ev.ms],
      });
    } catch (_) { /* metrics never break a request */ }
    return res;
  },
};
// exported for local tests
export { search, getTopic, getEntity, rank, compare, layer, callTool, TOOLS, clientOf, costOf, sameText };
