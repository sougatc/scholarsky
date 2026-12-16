/* ScholarSky search: the matcher, the lazy index loader and the live OpenAlex fallback.
 * No library. Loaded by atlas.js with a dynamic import on the first focus of the search box.
 *
 * Matching (accent-, case- and punctuation-insensitive, words in any order):
 *   1. prefix:   every query word starts a word of the name             "hist colon" finds "History of Colonial Brazil"
 *   2. contains: the name contains the whole query                     "linguistics" finds "sociolinguistics"
 *   3. joined:   letters and digits split ("covid19" as "covid 19")
 *   4. partial:  all but one word match (3+ words)                      shown as "Close match"
 *   5. typo:     one edit per word of 6+ letters, two for 9+           shown as "Did you mean"
 * Entries are indexed by word (word -> entry ids, words bucketed by their first two letters), so a keystroke
 * looks at a few hundred names, not all 63,000. The index is built in slices of about 8 ms so typing never stalls.
 */

const SUBS = [[/ß/g, 'ss'], [/æ/g, 'ae'], [/œ/g, 'oe'], [/ø/g, 'o'], [/ł/g, 'l'], [/đ/g, 'd'], [/ı/g, 'i'], [/þ/g, 'th']];
export function fold(s) {
  s = String(s || '');
  if (/^[\x20-\x7e]*$/.test(s)) return s.toLowerCase().replace(/&/g, ' and ').replace(/'/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  s = s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  for (const [a, b] of SUBS) s = s.replace(a, b);
  return s.replace(/&/g, ' and ').replace(/[ʻʼ’‘'`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// type codes: t topic, s subject, f field, k atlas keyword, w wider keyword, j journal, a scholar, i institution, p publisher, u funder
const W = { t: 60, s: 55, f: 50, k: 45, w: 40, j: 38, a: 38, i: 38, p: 25, u: 22 };
export const GROUPS = [
  { key: 'topics', label: 'Topics and subjects', types: 'tsf', max: 5 },
  { key: 'keywords', label: 'Keywords', types: 'kw', max: 4 },
  { key: 'journals', label: 'Journals', types: 'j', max: 3 },
  { key: 'scholars', label: 'Scholars', types: 'a', max: 3 },
  { key: 'institutions', label: 'Institutions', types: 'i', max: 3 },
  { key: 'publishers', label: 'Publishers', types: 'p', max: 2 },
  { key: 'funders', label: 'Funders', types: 'u', max: 2 },
];
const GROUP_OF = {}; GROUPS.forEach((g, gi) => { for (const c of g.types) GROUP_OF[c] = gi; });

function dl(a, b, max) { // Damerau-Levenshtein with early exit
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = []; for (let i = 0; i <= a.length; i++) d[i] = [i];
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let best = 1e9;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2][j - 2] + 1);
      d[i][j] = v; if (v < best) best = v;
    }
    if (best > max) return max + 1;
  }
  return d[a.length][b.length];
}

// yield to the page between slices: a macrotask, not requestIdleCallback (a busy WebGL loop can starve idle time)
const yieldNow = () => (globalThis.scheduler && scheduler.yield ? scheduler.yield() : new Promise(r => setTimeout(r, 0)));

export function createIndex() {
  const E = [];               // { ty, n, f: ' folded name ', p, r }
  const words = new Map();    // word -> [entry ids]
  const buckets = new Map();  // first two letters -> [words]
  let vocab = [];             // every word, insertion order (contains and typo scans)
  let stamp = new Uint32Array(0), gen = 0;

  function add(ty, n, r, p) {
    const f = fold(n); if (!f) return;
    const id = E.length; E.push({ ty, n, f: ' ' + f + ' ', p: +p || 0, r });
    for (const w of new Set(f.split(' '))) {
      let L = words.get(w);
      if (!L) { words.set(w, L = []); vocab.push(w); const b = w.slice(0, 2); (buckets.get(b) || buckets.set(b, []).get(b)).push(w); }
      L.push(id);
    }
  }
  // add a list of [ty, name, ref, pop] rows in slices of about 8 ms, yielding between them, so typing never stalls
  async function addChunked(rows, onChunk) {
    let i = 0;
    while (i < rows.length) {
      const t0 = performance.now();
      do { for (const end = Math.min(rows.length, i + 250); i < end; i++) add(...rows[i]); } while (i < rows.length && performance.now() - t0 < 8);
      if (onChunk) onChunk(i, rows.length);
      if (i < rows.length) await yieldNow();
    }
  }
  function fresh() { if (stamp.length < E.length) stamp = new Uint32Array(E.length + 4096); if (++gen > 4e9) { stamp.fill(0); gen = 1; } }
  function prefixIds(w, out) { // ids of entries with a word starting with w
    const pool = w.length >= 2 ? (buckets.get(w.slice(0, 2)) || []) : vocab;
    for (const v of pool) if (v.startsWith(w)) for (const id of words.get(v)) if (stamp[id] !== gen) { stamp[id] = gen; out.push(id); }
    return out;
  }
  function containsIds(w, out) {
    for (const v of vocab) if (v.length > w.length && v.includes(w) && !v.startsWith(w)) for (const id of words.get(v)) if (stamp[id] !== gen) { stamp[id] = gen; out.push(id); }
    return out;
  }
  function scan(ids, qw, need, how, bonus, qf, out) {
    for (const id of ids) {
      const e = E[id]; let m = 0, whole = 0;
      for (const w of qw) { const i = e.f.indexOf(' ' + w); if (i >= 0) { m++; if (e.f[i + 1 + w.length] === ' ') whole++; } }
      if (m < need) continue;
      let s = W[e.ty] + e.p * 3 + bonus + whole * 6 - Math.min(20, e.f.length / 5), exact = e.f === ' ' + qf + ' ';
      if (exact) s += 100; else if (e.f.startsWith(' ' + qf)) s += 30;
      out.push({ e, score: s, how, exact });
    }
    return out;
  }
  function typoWord(w) {
    const max = w.length >= 9 ? 2 : w.length >= 6 ? 1 : 0; if (!max) return null;
    let best = null, bd = max + 1;
    for (const v of vocab) {
      if (v.length < 5 || Math.abs(v.length - w.length) > max || (v[0] !== w[0] && v[1] !== w[1])) continue;
      const d = dl(w, v, max); if (d < bd || (d === bd && best && words.get(v).length > words.get(best).length)) { bd = d; best = v; }
    }
    return best;
  }
  function match(qf) {
    const qw = qf.split(' '), longest = qw.reduce((a, b) => (b.length > a.length ? b : a));
    fresh(); let res = scan(prefixIds(longest, []), qw, qw.length, 'prefix', 20, qf, []);
    if (res.length < 30 && qf.length >= 4) { fresh(); for (const r of scan(containsIds(longest, []), [], 0, 'contains', -5, qf, [])) if (r.e.f.includes(qf)) res.push(r); }
    return res;
  }
  // q -> [{ e, score, how, exact }], best first, one row per name within a group
  function search(q, limit = 40) {
    const qf = fold(q); if (qf.length < 2) return [];
    let res = match(qf);
    const split = qf.replace(/([a-z])(\d)/g, '$1 $2').replace(/(\d)([a-z])/g, '$1 $2');
    if (res.length < 5 && split !== qf) res = res.concat(match(split));
    const qw = qf.split(' ');
    if (!res.length && qw.length >= 3) { fresh(); const ids = []; qw.forEach(w => prefixIds(w, ids)); res = scan(ids, qw, qw.length - 1, 'partial', 0, qf, []); }
    if (!res.length) {
      const fixed = qw.map(w => (words.has(w) || (buckets.get(w.slice(0, 2)) || []).some(v => v.startsWith(w)) ? w : typoWord(w) || w));
      if (fixed.join(' ') !== qf) res = match(fixed.join(' ')).map(r => ({ ...r, how: 'typo', score: r.score - 30, exact: false }));
    }
    res.sort((a, b) => b.score - a.score);
    const seen = new Set(), out = [];
    for (const r of res) {
      const g = r.e.ty === 'u' ? 'i' : r.e.ty === 'w' ? 'k' : r.e.ty; // a funder that is also a listed institution shows once
      const k = g + r.e.f; if (seen.has(k)) continue; seen.add(k); out.push(r); if (out.length >= limit) break;
    }
    return out;
  }
  // grouped for display: topics first, then keywords, journals, scholars, institutions, publishers, funders
  function grouped(q) {
    const res = search(q, 60), groups = GROUPS.map(g => ({ ...g, rows: [] }));
    for (const r of res) { const g = groups[GROUP_OF[r.e.ty]]; if (g.rows.length < g.max) g.rows.push(r); }
    const shown = groups.filter(g => g.rows.length), rows = shown.flatMap(g => g.rows);
    // Enter: an exact name (not a bare keyword) wins; otherwise the best topic, subject or field; otherwise the first row
    const strong = rows.filter(r => r.how !== 'partial' && r.how !== 'typo');
    const def = rows.find(r => r.exact && !'kw'.includes(r.e.ty)) || strong.find(r => 'tsf'.includes(r.e.ty)) || rows[0] || null;
    // a typed exact name of a journal, scholar, institution, publisher or funder: its group moves to the top
    if (def && def.exact && !'tsfkw'.includes(def.e.ty)) { const gi = shown.findIndex(G => G.rows.includes(def)); if (gi > 0) shown.unshift(...shown.splice(gi, 1)); }
    return { groups: shown, rows: shown.flatMap(G => G.rows), strong: strong.length, def };
  }
  return { add, addChunked, search, grouped, get size() { return E.length; } };
}

const lg = n => Math.max(0, Math.min(9, Math.floor(Math.log10(Math.max(1, n || 0)))));
// rows already in map.json: topics, subjects, fields, the 2,000 atlas keywords and each topic's OpenAlex tags
export function atlasRows(D) {
  const rows = [], sum = a => a.reduce((x, y) => x + y, 0);
  D.topics.forEach((t, i) => { if (sum(t.y)) rows.push(['t', t.n, i, lg(sum(t.y.slice(-11)))]); });
  D.subs.forEach((s, i) => rows.push(['s', s.n, i, lg(sum(s.y.slice(-11)))]));
  D.fields.forEach((f, i) => rows.push(['f', f.n, i, 9]));
  D.kws.forEach((k, i) => { if (!k.sp) rows.push(['k', k.n, i, lg(k.c)]); });
  D.topics.forEach((t, i) => { if (sum(t.y)) for (const x of t.tags || []) rows.push(['w', x, [i], 2]); });
  return rows;
}
// rows from search-core.json and search-people.json; people refs are positions in deep.json
export function fileRows(core, people) {
  const rows = [];
  if (core && core.w) core.w.n.forEach((n, x) => rows.push(['w', n, core.w.t[x], +core.w.p[x]]));
  if (people) {
    for (const [k, ty] of [['S', 'j'], ['A', 'a'], ['I', 'i'], ['P', 'p']]) { const o = people[k]; if (o) o.n.forEach((n, x) => rows.push([ty, n, x, +o.p[x]])); }
    if (people.u) people.u.n.forEach((n, x) => rows.push(['u', n, people.u.t[x], +people.u.p[x]]));
  }
  return rows;
}

// fetch the two lazily loaded files (both start at once; core first so keywords work soonest)
export function fetchFiles(base) {
  const get = f => fetch(base + f).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
  return { core: get('search-core.json'), people: get('search-people.json') };
}

// ---------------- live OpenAlex fallback (keyless, free endpoints; only for queries the atlas cannot answer)
const OA = 'https://api.openalex.org';
const LIVE_KINDS = [['keywords', 'Keyword'], ['authors', 'Scholar'], ['sources', 'Journal'], ['institutions', 'Institution']];
const cache = new Map();
function timed(signal, ms) { // a signal that aborts on the caller's signal or after ms
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  if (signal) { if (signal.aborted) c.abort(); else signal.addEventListener('abort', () => c.abort(), { once: true }); }
  return { signal: c.signal, done: () => clearTimeout(t), outer: signal };
}
async function getJSON(url, signal, ms = 5000) {
  const T = timed(signal, ms);
  try { const r = await fetch(url, { signal: T.signal, credentials: 'omit' }); if (!r.ok) throw new Error('OpenAlex ' + r.status); return await r.json(); }
  catch (e) { if (signal && signal.aborted) { const a = new Error('aborted'); a.name = 'AbortError'; throw a; } throw e; }
  finally { T.done(); }
}
// q -> { kind: 'named', items } | { kind: 'mention', items } | { kind: 'none' }; throws (not AbortError) when OpenAlex does not answer
export async function liveLookup(q, signal) {
  const key = fold(q); if (cache.has(key)) return cache.get(key);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('offline');
  const enc = encodeURIComponent(q.trim());
  let failed = 0;
  const lists = await Promise.all(LIVE_KINDS.map(([k]) => getJSON(`${OA}/autocomplete/${k}?q=${enc}`, signal).catch(e => { if (e.name === 'AbortError') throw e; failed++; return { results: [] }; })));
  if (failed === LIVE_KINDS.length) throw new Error('no answer');
  const items = LIVE_KINDS.flatMap(([k, label], i) => (lists[i].results || []).slice(0, 3).map(r => ({ k, label, id: String(r.id || '').split('/').pop(), name: r.display_name, hint: k === 'keywords' ? '' : r.hint || '', works: r.works_count || 0 })))
    .filter(x => x.id && x.works >= 5).sort((a, b) => b.works - a.works).slice(0, 5);
  let out;
  if (items.length) out = { kind: 'named', items };
  else {
    const d = await getJSON(`${OA}/works?search=${encodeURIComponent('"' + q.trim() + '"')}&filter=primary_topic.domain.id:2&group_by=primary_topic.id&per_page=5`, signal, 7000);
    const g = (d.group_by || []).slice(0, 3).map(x => ({ tid: String(x.key).split('/').pop(), name: x.key_display_name, count: x.count }));
    out = g.length ? { kind: 'mention', items: g } : { kind: 'none' };
  }
  cache.set(key, out); return out;
}
// a named OpenAlex result -> its OpenAlex topic ids, most papers first
export async function liveTopics(item, signal) {
  if (item.k === 'keywords') { const e = await getJSON(`${OA}/keywords/${item.id}`, signal); return [e.primary_topic, ...(e.topics || [])].filter(Boolean).map(t => String(t.id).split('/').pop()); }
  const e = await getJSON(`${OA}/${item.k}/${item.id}?select=topics`, signal);
  return (e.topics || []).map(t => String(t.id).split('/').pop());
}
