import * as THREE from 'three';
const ROOT = document.getElementById('atlas-root');
const BASE = (ROOT && ROOT.dataset.base) || '';
const BRAND = (ROOT && ROOT.dataset.brand) || 'brand/';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(Math.round(n));
const pct = v => v == null ? '–' : (v > 0 ? '+' : '') + Math.round(v * 100) + '%';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

const PALS = {
  // cat: field and subject colours on dark themes; lcat: the same roles on light themes (every dot also gets a dark rim there).
  // seq / div: dark-theme ramps (low end lifted to 3:1, dark neutral "no change"); lseq / ldiv: light-theme ramps (high values darkest). Ramps blend in OKLab.
  Nebula: { cat: ['#ff5d73', '#ffb547', '#3ddc97', '#60a5fa', '#a855f7', '#e2e8f0', '#7dd3c0', '#f9d56e', '#f472b6', '#38bdf8', '#a3e635', '#ff8a5b'], lcat: ['#ee3377', '#a16207', '#0891b2', '#332288', '#7c3aed', '#882255', '#0077bb', '#ee7733', '#009988', '#cc79a7', '#15803d', '#b45309'], div: ['#60a5fa', '#4a4658', '#fb923c'], ldiv: ['#2563eb', '#c9c5d1', '#c2410c'], seq: ['#6c5ccf', '#e0508f', '#ffd166'], lseq: ['#f5cf7a', '#d9467f', '#3b2a6b'] },
  Monsoon: { cat: ['#2a9d8f', '#e9c46a', '#8ab17d', '#bc6c25', '#8ecae6', '#e0e1dd', '#e76f51', '#f4a261', '#9d8189', '#b56576', '#94d2bd', '#ee9b00'], div: ['#3a9fc0', '#3f4f52', '#f4845f'], ldiv: ['#1d6f8a', '#c4c9c3', '#c2502f'], seq: ['#3f73a8', '#4fa3a5', '#c8ecea'], lseq: ['#c8ecea', '#3a8f99', '#1d3557'] },
  Spice: { cat: ['#d1495b', '#edae49', '#3891a6', '#94d2bd', '#b8a1d9', '#f4f1de', '#c97c5d', '#66a182', '#a23b72', '#e3b23c', '#f18f01', '#6a994e'], lcat: ['#d1495b', '#c58814', '#66a182', '#1d4e89', '#8d5a97', '#5c3d2e', '#00798c', '#a23b72', '#3891a6', '#c97c5d', '#6a994e', '#b5651d'], div: ['#2fa3b5', '#4a3f45', '#e0605f'], ldiv: ['#00798c', '#cfc9bd', '#b8384a'], seq: ['#8a4f9e', '#d1495b', '#edae49'], lseq: ['#f0c46a', '#c0485a', '#2e1f27'], note: 'a little weaker for colour-blind readers on light themes' },
  'Colour-blind safe': { cat: ['#E69F00', '#56B4E9', '#009E73', '#F0E442', '#0072B2', '#D55E00', '#CC79A7', '#AA4499', '#DDCC77', '#FFAABB', '#99DDFF', '#117733'], lcat: ['#E69F00', '#56B4E9', '#009E73', '#CC79A7', '#0072B2', '#D55E00', '#117733', '#882255', '#332288', '#DDCC77', '#AA4499', '#44AA99'], div: ['#56B4E9', '#3d4650', '#E69F00'], ldiv: ['#0072B2', '#cfd3d6', '#D55E00'], seq: ['#3576b5', '#2fa58a', '#F0E442'], lseq: ['#c9e3f2', '#3a8fc4', '#0b3d63'] },
  Aurora: { cat: ['#f72585', '#fee440', '#00bbf9', '#9b5de5', '#9bf6ff', '#ffadad', '#cdb4db', '#caffbf', '#ffd6a5', '#bde0fe', '#b2f7ef', '#ffc6ff'], div: ['#4cc9f0', '#3d3350', '#f72585'], ldiv: ['#0a84c6', '#d3cbe0', '#c2126b'], seq: ['#7a52e6', '#4895ef', '#9be7fa'], lseq: ['#b9e8f7', '#4361ee', '#3a0ca3'] },
  'High contrast': { cat: ['#ffd400', '#00e5ff', '#9d8cff', '#ff3b3b', '#ffffff', '#ff8a00', '#ff4fd8', '#7cff4f', '#00ffa3', '#ffe680', '#66b3ff', '#ff99cc'], div: ['#00b3ff', '#4a4a4a', '#ffb000'], ldiv: ['#0062a8', '#c8c8c8', '#a35a00'], seq: ['#6b6b6b', '#ffd400'], lseq: ['#ffe066', '#b38600', '#1a1a1a'] },
  Ink: { cat: ['#f2f0f5', '#a39cb3', '#6a6379', '#ff7a59', '#cfc9d8', '#857e96', '#ff9f80', '#dad6e2', '#aea7bd', '#7b738c', '#ffb59e', '#b9b3c6'], lcat: ['#1f1c26', '#8f88a0', '#4f4960', '#d4532f', '#bdb7c8', '#6c657c', '#e07a5f', '#a39cb3', '#2f2b38', '#7b738c', '#f0a58c', '#5a5468'], div: ['#9a94a8', '#3a3644', '#ff7a59'], ldiv: ['#5f586e', '#d6d2dc', '#d4532f'], seq: ['#6a6478', '#ff7a59'], lseq: ['#d8d3df', '#c4472a'], note: 'shades only: fields are not told apart by colour' },
};
const THEMES = {
  auto: { n: 'Match device', pal: 'Nebula' },
  space: { n: 'Deep space', dark: 1, pal: 'Nebula', v: ['#07080c', 'rgba(14,16,22,.84)', '#eef0f4', '#9aa1ad', '#262a33', '#eef0f4', '#07080c', '#161921'] },
  ocean: { n: 'Deep ocean', dark: 1, pal: 'Monsoon', v: ['#061a1f', 'rgba(10,36,42,.9)', '#e8f4f2', '#9dbcb8', '#1e4a50', '#f4a261', '#1a0f0c', '#0f3138'] },
  aurora: { n: 'Aurora night', dark: 1, pal: 'Aurora', v: ['#120a1f', 'rgba(30,18,46,.9)', '#f4eefc', '#b3a5c9', '#3a2a55', '#f72585', '#120a1f', '#2a1c40'] },
  paper: { n: 'Paper', dark: 0, pal: 'Spice', v: ['#f3f1ec', 'rgba(252,251,248,.9)', '#15161a', '#555a63', '#d9d6ce', '#15161a', '#ffffff', '#ebe8e1'] },
  snow: { n: 'Snow', dark: 0, pal: 'Nebula', v: ['#ffffff', 'rgba(255,255,255,.95)', '#14121a', '#55515f', '#e3e0e8', '#c63d24', '#ffffff', '#f1eff4'] },
  cbdark: { n: 'Colour-blind safe, dark', dark: 1, pal: 'Colour-blind safe', v: ['#101418', 'rgba(26,32,38,.92)', '#f2f5f7', '#a9b4bd', '#33404b', '#E69F00', '#111111', '#222c35'] },
  cblight: { n: 'Colour-blind safe, light', dark: 0, pal: 'Colour-blind safe', v: ['#fbfbf9', 'rgba(255,255,255,.95)', '#111418', '#4f5962', '#d9dee3', '#0072B2', '#ffffff', '#eef1f4'] },
  contrast: { n: 'High contrast', dark: 1, pal: 'High contrast', glow: 0, v: ['#000000', 'rgba(0,0,0,.94)', '#ffffff', '#e0e0e0', '#8a8a8a', '#ffd400', '#000000', '#1c1c1c'] },
  mono: { n: 'Monochrome', dark: 1, pal: 'Ink', v: ['#121212', 'rgba(28,28,28,.92)', '#f2f2f2', '#a8a8a8', '#3a3a3a', '#ff7a59', '#111111', '#262626'] },
};
const VARS = ['--bg', '--panel', '--ink', '--dim', '--line', '--acc', '--accink', '--chip'];
const S = { theme: 'space', nscale: 1, stars: true, view: 'topics', color: 'field', pal: 'Nebula', field: 'ssh', subj: 'all', trend: 'all', count: 0, year: 2025, sizeby: 'year', links: true, labels: true, glow: true, spin: false, sel: null, hl: null, hover: null };
let D, layers = {}, active;

// ---------------- tooltips for controls
const tip = $('#tip'); let tipTimer;
function showTip(el) {
  const t = el.dataset.tip; if (!t) return;
  tip.textContent = t; tip.classList.add('on');
  const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  let x = r.left + r.width / 2 - w / 2, y = r.bottom + 8;
  if (y + h > innerHeight - 8) y = r.top - h - 8;
  if (el.closest('#rail')) { y = Math.max(8, r.top + r.height / 2 - h / 2); x = r.left - w - 10; if (x < 8) { x = r.left; y = r.top - h - 8; } }
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px'; tip.style.top = y + 'px';
}
function hideTip() { clearTimeout(tipTimer); tip.classList.remove('on'); }
let touchUsed = false, quietFocus = false;
addEventListener('pointerdown', e => { touchUsed = e.pointerType !== 'mouse'; }, true);
addEventListener('keydown', e => { if (e.key === 'Tab') touchUsed = false; }, true);
function focusQuiet(el) { quietFocus = true; el.focus({ preventScroll: true }); quietFocus = false; }
let tipN = 0;
function bindTips(root = document) {
  root.querySelectorAll('[data-tip]').forEach(el => {
    if (el._tip) return; el._tip = 1;
    const sr = document.createElement('span'); sr.className = 'sr'; sr.id = 'tipd' + (tipN++); sr.textContent = el.dataset.tip; document.body.appendChild(sr);
    const target = el.tagName === 'LABEL' ? el.querySelector('input') : el; target.setAttribute('aria-describedby', sr.id);
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(tipTimer); tipTimer = setTimeout(() => showTip(el), 350); } });
    el.addEventListener('pointerleave', hideTip);
    target.addEventListener('focus', () => { if (!quietFocus && !touchUsed && target.matches(':focus-visible')) showTip(el); });
    target.addEventListener('blur', hideTip);
  });
}

// ---------------- load
async function load() {
  const r = await fetch(BASE + 'map.json');
  // with gzip or brotli, Content-Length is the compressed size but the reader counts decompressed bytes
  const ce = (r.headers.get('Content-Encoding') || '').toLowerCase(), total = ce && ce !== 'identity' ? 0 : +r.headers.get('Content-Length') || 0, rd = r.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length;
    $('#loadmsg').textContent = 'Loading the map · ' + (got / 1048576).toFixed(1) + ' MB'; $('#bar i').style.width = Math.min(97, got / Math.max(total || 2100000, got) * 100) + '%'; }
  const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
  return JSON.parse(new TextDecoder().decode(buf));
}

// ---------------- colour helpers
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const mixc = (a, b, t) => { const A = hex(a), B = hex(b); return A.map((v, i) => v + (B[i] - v) * t); };
const ramp3 = (c, t) => t < .5 ? mixc(c[0], c[1], t * 2) : mixc(c[1], c[2], (t - .5) * 2);
// OKLab blending for ramps (sRGB blends of far-apart hues go muddy grey in the middle)
const lin = v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4), delin = v => v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055;
const toLab = h => { const [r, g, b] = hex(h).map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
const fromLab = ([L, A, B]) => { const l = (L + .3963377774 * A + .2158037573 * B) ** 3, m = (L - .1055613458 * A - .0638541728 * B) ** 3, s = (L - .0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => Math.max(0, Math.min(1, delin(Math.max(0, v))))); };
const rampN = (stops, t) => { t = Math.max(0, Math.min(1, t)); const n = stops.length - 1, j = Math.min(n - 1, Math.floor(t * n)), u = t * n - j, a = toLab(stops[j]), b = toLab(stops[j + 1]); return fromLab(a.map((v, i) => v + (b[i] - v) * u)); };
let darkNow = true; // refreshed by applyTheme() and refresh(), so colourOf() need not read styles per node
const ramps = () => { const P = PALS[S.pal], dk = darkNow; return { cat: (!dk && P.lcat) || P.cat, seq: dk ? P.seq : (P.lseq || [...P.seq].reverse()), div: dk ? P.div : (P.ldiv || P.div) }; };
const ND = () => darkNow ? '#6f6a80' : '#7a7584'; // "no data": drawn as a hollow ring in this grey
const toHex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
const hashN = s => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
function isDark() { const m = getComputedStyle(document.body).backgroundColor.match(/\d+/g) || [255, 255, 255]; return (+m[0] + +m[1] + +m[2]) / 3 < 128; }

// ---------------- three.js scene
const stage = $('#stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 1, 20000);
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.07, rotateSpeed: 0.55, zoomSpeed: 0.9, panSpeed: 0.7, minDistance: 40, maxDistance: 6000, autoRotateSpeed: 0.35 });
const uni = { uScale: { value: 1 }, uGlow: { value: 1 }, uRim: { value: 0 } };

const pointMat = () => new THREE.ShaderMaterial({
  uniforms: { ...uni, uOpacity: { value: 0 } }, transparent: true, depthWrite: false,
  vertexShader: `attribute float size; attribute float alpha; attribute vec3 tint; attribute float hollow; uniform float uScale; varying vec3 vC; varying float vA; varying float vH;
    void main(){ vC = tint; vA = alpha; vH = hollow; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size > 0.01 ? max(size * uScale / -mv.z, 2.0) : 0.0; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uGlow; uniform float uOpacity; uniform float uRim; varying vec3 vC; varying float vA; varying float vH;
    void main(){ vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0; if (r > 1.0) discard;
      float core = 1.0 - smoothstep(0.50, 0.56, r);
      core *= 1.0 - vH * (1.0 - smoothstep(0.26, 0.32, r));
      float halo = 1.0 - smoothstep(0.52, 1.0, r); halo = halo * halo * 0.5 * uGlow * (1.0 - 0.6 * uRim) * (1.0 - vH);
      float spec = pow(max(0.0, 1.0 - length(p * 2.0 + vec2(0.3, -0.3)) * 1.7), 2.0) * (1.0 - vH);
      vec3 shade = vC * (1.06 - 0.28 * r) + vec3(0.2) * spec;
      shade = mix(shade, vC * 0.5, uRim * (1.0 - vH) * smoothstep(0.34, 0.42, r));
      float a = max(core, halo) * vA * uOpacity; if (a < 0.01) discard;
      gl_FragColor = vec4(core > 0.5 ? shade : (uRim > 0.5 && vH < 0.5 && r < 0.56 ? vC * 0.5 : vC), a); }`,
});
const lineMat = () => new THREE.ShaderMaterial({
  uniforms: { uOpacity: { value: 0 } }, transparent: true, depthWrite: false,
  vertexShader: `attribute float alpha; attribute vec3 tint; varying vec3 vC; varying float vA; void main(){ vC = tint; vA = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform float uOpacity; varying vec3 vC; varying float vA; void main(){ float a = vA * uOpacity; if (a < 0.004) discard; gl_FragColor = vec4(vC, a); }`,
});

const stars = (() => {
  const n = 1800, p = new Float32Array(n * 3);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, t = rnd() * Math.PI * 2, r = 3500 + rnd() * 3000, s = Math.sqrt(1 - u * u); p.set([r * s * Math.cos(t), r * u, r * s * Math.sin(t)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const o = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, color: 0xbfb8d6, transparent: true, opacity: .45, depthWrite: false }));
  scene.add(o); return o;
})();
const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.32, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false }));
ring.renderOrder = 10; scene.add(ring);

class Layer {
  constructor(name, nodes, links) {
    this.name = name; this.nodes = nodes; this.links = links; this.n = nodes.length;
    this.byKey = new Map(nodes.map((d, i) => [d.key, i]));
    const n = this.n, pos = new Float32Array(n * 3);
    nodes.forEach((d, i) => pos.set(d.p, i * 3));
    this.cur = { size: new Float32Array(n), alpha: new Float32Array(n), tint: new Float32Array(n * 3), hollow: new Float32Array(n) };
    this.tgt = { size: new Float32Array(n), alpha: new Float32Array(n), tint: new Float32Array(n * 3), hollow: new Float32Array(n) };
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    for (const k of ['size', 'alpha', 'hollow']) g.setAttribute(k, new THREE.BufferAttribute(this.cur[k], 1));
    g.setAttribute('tint', new THREE.BufferAttribute(this.cur.tint, 3));
    this.points = new THREE.Points(g, pointMat()); this.points.frustumCulled = false; this.points.renderOrder = 2;
    const m = links.length, lp = new Float32Array(m * 6);
    links.forEach(([a, b], i) => { lp.set(nodes[a].p, i * 6); lp.set(nodes[b].p, i * 6 + 3); });
    this.lcur = new Float32Array(m * 2); this.ltgt = new Float32Array(m * 2); this.ltint = new Float32Array(m * 6);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    lg.setAttribute('alpha', new THREE.BufferAttribute(this.lcur, 1));
    lg.setAttribute('tint', new THREE.BufferAttribute(this.ltint, 3));
    this.lines = new THREE.LineSegments(lg, lineMat()); this.lines.frustumCulled = false; this.lines.renderOrder = 1;
    this.op = 0; this.opT = 0; this.dirty = true;
    this.adj = nodes.map(() => []); links.forEach(([a, b], i) => { this.adj[a].push([b, i]); this.adj[b].push([a, i]); });
    scene.add(this.lines); scene.add(this.points);
  }
  step(k) {
    this.op += (this.opT - this.op) * k; if (Math.abs(this.opT - this.op) < .002) this.op = this.opT;
    this.points.material.uniforms.uOpacity.value = this.op; this.lines.material.uniforms.uOpacity.value = S.links ? this.op : 0;
    this.points.visible = this.lines.visible = this.op > .003;
    if (!this.dirty) return;
    let moving = false;
    for (const key of ['size', 'alpha', 'tint', 'hollow']) {
      const c = this.cur[key], t = this.tgt[key];
      for (let i = 0; i < c.length; i++) { const d = t[i] - c[i]; if (Math.abs(d) > 1e-3) { c[i] += d * k; moving = true; } else c[i] = t[i]; }
      this.points.geometry.attributes[key].needsUpdate = true;
    }
    for (let i = 0; i < this.lcur.length; i++) { const d = this.ltgt[i] - this.lcur[i]; if (Math.abs(d) > 1e-3) { this.lcur[i] += d * k; moving = true; } else this.lcur[i] = this.ltgt[i]; }
    this.lines.geometry.attributes.alpha.needsUpdate = true;
    this.dirty = moving;
  }
}

// ---------------- data model
const yi = () => D.meta.years.indexOf(S.year);
const kyi = () => Math.max(0, D.meta.kyears.indexOf(Math.max(S.year, 2010)));
let SSHset;
const rec = nd => nd.type === 'topic' ? D.topics[nd.i] : nd.type === 'sub' || nd.type === 'anchor' ? D.subs[nd.i] : nd.type === 'kw' ? D.kws[nd.i] : null;
function val(nd, mode = S.sizeby) {
  if (nd.type === 'anchor') return 0;
  const j = mode === 'total' ? null : (nd.type === 'kw' ? kyi() : yi());
  const sumSubs = pred => D.subs.reduce((a, s) => pred(s) ? a + (j == null ? s.tot : s.y[j]) : a, 0);
  if (nd.type === 'domain') return sumSubs(s => D.fields[s.f].d === nd.i);
  if (nd.type === 'field') return sumSubs(s => s.f === nd.i);
  const r = rec(nd); return j == null ? r.tot : r.y[j];
}
function buildLayers() {
  D.subs.forEach((s, i) => { s.i = i; s.tot = s.y.reduce((a, b) => a + b, 0); });
  D.topics.forEach((t, i) => { t.i = i; t.f = D.subs[t.s].f; t.tot = t.y.reduce((a, b) => a + b, 0); });
  D.kws.forEach((k, i) => { k.i = i; k.tot = k.y.reduce((a, b) => a + b, 0); const c = {}; k.t.forEach(ti => { const f = D.topics[ti].f; c[f] = (c[f] || 0) + 1; }); k.f = +Object.keys(c).sort((a, b) => c[b] - c[a])[0]; k.subs = [...new Set(k.t.map(ti => D.topics[ti].s))]; });
  SSHset = new Set(D.topics.map(t => t.f));
  const P = D.pos;
  let nodes = [], idx = new Map(), links = [];
  const add = nd => { idx.set(nd.key, nodes.length); nodes.push(nd); };
  D.domains.forEach((d, i) => add({ key: 'd' + i, type: 'domain', i, name: d.n, p: P.u['d' + i] }));
  D.fields.forEach((f, i) => add({ key: 'f' + i, type: 'field', i, f: i, name: f.n, p: P.u['f' + i] }));
  D.subs.forEach(s => add({ key: 's' + s.i, type: 'sub', i: s.i, f: s.f, name: s.n, p: P.u['s' + s.i] }));
  D.fields.forEach((f, i) => links.push([idx.get('f' + i), idx.get('d' + f.d), 'h']));
  D.subs.forEach(s => links.push([idx.get('s' + s.i), idx.get('f' + s.f), 'h']));
  D.sl.forEach(([a, b, w]) => links.push([idx.get('s' + a), idx.get('s' + b), 'c', w]));
  layers.universe = new Layer('universe', nodes, links);
  nodes = []; idx = new Map(); links = [];
  D.topics.forEach(t => { if (P.t['t' + t.i]) add({ key: 't' + t.i, type: 'topic', i: t.i, f: t.f, name: t.n, p: P.t['t' + t.i] }); });
  D.tl.forEach(([a, b, w]) => { if (idx.has('t' + a) && idx.has('t' + b)) links.push([idx.get('t' + a), idx.get('t' + b), 'c', w]); });
  layers.topics = new Layer('topics', nodes, links);
  nodes = []; idx = new Map(); links = [];
  Object.keys(P.c).filter(k => k[0] === 'S').forEach(k => { const s = +k.slice(1); add({ key: 's' + s, type: 'anchor', i: s, f: D.subs[s].f, name: D.subs[s].n, p: P.c[k] }); });
  Object.keys(P.k).forEach(k => { const i = +k.slice(1); add({ key: k, type: 'kw', i, f: D.kws[i].f, name: D.kws[i].n, p: P.k[k] }); D.kws[i].subs.slice(0, 3).forEach(s => { if (idx.has('s' + s)) links.push([idx.get(k), idx.get('s' + s), 'h']); }); });
  layers.keywords = new Layer('keywords', nodes, links);
}

// ---------------- filters, sizes, colours -> targets
const inField = f => S.field === 'ssh' ? true : f === +S.field;
function trendOk(r) {
  if (!r || S.trend === 'all') return true;
  if (S.trend === 'new') { const n = r.y.length === 26 ? 15 : 5, e = r.y.slice(0, n).reduce((a, b) => a + b, 0), all = r.y.reduce((a, b) => a + b, 0); return all > 0 && e / all < .05; }
  if (r.g == null) return false; return S.trend === 'up' ? r.g > .15 : r.g < -.1;
}
function visibleSet(L) {
  const vis = new Uint8Array(L.n);
  if (L.name === 'universe') { vis.fill(1); return vis; }
  const cand = [];
  L.nodes.forEach((nd, i) => {
    if (nd.type === 'anchor') return;
    const r = rec(nd);
    const subjOk = S.subj === 'all' || (nd.type === 'topic' ? r.s === +S.subj : r.subs.includes(+S.subj));
    if (inField(nd.f) && subjOk && trendOk(r) && (nd.type !== 'topic' || r.tot > 0)) cand.push(i);
  });
  cand.sort((a, b) => val(L.nodes[b], 'year') - val(L.nodes[a], 'year'));
  (S.count ? cand.slice(0, S.count) : cand).forEach(i => vis[i] = 1);
  if (L.name === 'keywords') L.nodes.forEach((nd, i) => { if (nd.type === 'anchor') vis[i] = L.adj[i].some(([j]) => vis[j]) ? 1 : 0; });
  return vis;
}
let scaleInfo = { lo: 0, hi: 1 };
function metric(nd) {
  if (S.color === 'size') return val(nd, 'year');
  const r = nd.type === 'anchor' ? null : rec(nd); if (!r) return null;
  if (S.color === 'lens') return lensVal(nd);
  return S.color === 'growth' ? r.g : S.color === 'cites' ? r.c : S.color === 'oa' ? r.oa : null;
}
function colourOf(nd) {
  const P = ramps(), sshF = [...SSHset].sort((a, b) => a - b);
  const fcol = f => { const k = sshF.indexOf(f); return hex(P.cat[(k >= 0 ? k : f + 3) % P.cat.length]); };
  if (nd.type === 'domain') return mixc(P.cat[(nd.i * 3) % P.cat.length], darkNow ? '#ffffff' : '#000000', .25);
  if (nd.type === 'anchor') return hex(darkNow ? '#8f88a3' : '#8a8498');
  if (S.color === 'field' || nd.type === 'field') return fcol(nd.f);
  if (S.color === 'subject') { const s = nd.type === 'topic' ? D.topics[nd.i].s : nd.type === 'sub' ? nd.i : (D.kws[nd.i].subs[0] ?? 0); return hex(P.cat[hashN(D.subs[s].n) % P.cat.length]); }
  const v = metric(nd); if (v == null) return hex(ND());
  if (S.color === 'growth') return rampN(P.div, (Math.max(-1, Math.min(1, v / .8)) + 1) / 2);
  const { lo, hi } = scaleInfo; let t = hi > lo ? (v - lo) / (hi - lo) : .5;
  if (S.color === 'size' || S.color === 'cites') t = hi > lo ? Math.log1p(Math.max(0, v - lo)) / Math.log1p(hi - lo) : .5;
  return rampN(P.seq, t);
}
// true when the dot is coloured by a measure it has no value for (drawn hollow, with a "No data" key swatch)
const noData = nd => !(S.color === 'field' || S.color === 'subject' || nd.type === 'field' || nd.type === 'domain' || nd.type === 'anchor') && metric(nd) == null;
const SIZE = { domain: [26, 70], field: [12, 46], sub: [3, 22], topic: [2.2, 22], kw: [3, 20], anchor: [6, 6] };
const visNow = {};
function refresh(L = active) {
  darkNow = isDark(); const vis = visibleSet(L); visNow[L.name] = vis;
  const vals = L.nodes.map(nd => val(nd));
  const max = {}; L.nodes.forEach((nd, i) => { if (vis[i]) max[nd.type] = Math.max(max[nd.type] || 1, vals[i]); });
  const ms = L.nodes.map((nd, i) => vis[i] ? metric(nd) : null).filter(v => v != null && isFinite(v)).sort((a, b) => a - b);
  scaleInfo = { lo: ms[Math.floor(ms.length * .05)] ?? 0, hi: ms[Math.floor(ms.length * .95)] ?? 1 };
  const hl = S.hl;
  L.nodes.forEach((nd, i) => {
    const [a, b] = SIZE[nd.type];
    const sz = !vis[i] ? 0 : S.sizeby === 'even' && nd.type !== 'anchor' ? (a + b) / 3.2 : nd.type === 'anchor' ? a : a + (b - a) * Math.sqrt(vals[i] / (max[nd.type] || 1));
    L.tgt.size[i] = sz * S.nscale * (nd.key === S.sel ? 1.25 : 1);
    L.tgt.alpha[i] = !vis[i] ? 0 : hl && !hl.has(nd.key) ? .1 : nd.type === 'anchor' ? .55 : 1;
    L.tgt.tint.set(colourOf(nd), i * 3); L.tgt.hollow[i] = noData(nd) ? 1 : 0;
  });
  const base = darkNow ? (L.name === 'topics' ? .11 : .2) : (L.name === 'topics' ? .08 : .14), lc = hex(darkNow ? '#9b93b6' : '#6c6580');
  L.links.forEach(([a, b], i) => {
    const on = vis[a] && vis[b]; let al = on ? base : 0;
    if (on && hl) al = hl.has(L.nodes[a].key) && hl.has(L.nodes[b].key) ? .75 : .02;
    L.ltgt[i * 2] = L.ltgt[i * 2 + 1] = al;
    const strong = hl && al > .5;
    L.ltint.set(strong ? colourOf(L.nodes[a]) : lc, i * 6); L.ltint.set(strong ? colourOf(L.nodes[b]) : lc, i * 6 + 3);
  });
  L.lines.geometry.attributes.tint.needsUpdate = true;
  L.dirty = true;
  if (L === active) { pickLabels(L, vis, vals); legend(); status(); }
}

// ---------------- camera motion
let fly = null;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function flyTo(target, dist, ms = 1100) {
  const to = new THREE.Vector3(...target);
  const d = camera.position.clone().sub(controls.target).normalize();
  const end = to.clone().add(d.multiplyScalar(dist));
  if (RM || !ms) { fly = null; controls.target.copy(to); camera.position.copy(end); return; }
  fly = { t0: performance.now(), ms, p0: camera.position.clone(), p1: end, c0: controls.target.clone(), c1: to };
}
// ---------------- zoom: 100% = everything on screen
let zoomRef = 1800, zoomShown = '';
const ZLEVELS = [25, 50, 75, 100, 150, 200, 300, 400, 600, 800];
function zoomPct() { return Math.max(1, Math.round(zoomRef / Math.max(1, camera.position.distanceTo(controls.target)) * 100)); }
function setZoom(p) {
  p = Math.max(10, Math.min(1500, p)); const d = Math.max(controls.minDistance, Math.min(controls.maxDistance, zoomRef / (p / 100)));
  flyTo(controls.target.toArray(), d, 450);
}
function stepZoom(dir) { const p = zoomPct(); const next = dir > 0 ? ZLEVELS.find(z => z > p + 2) ?? p * 1.25 : [...ZLEVELS].reverse().find(z => z < p - 2) ?? p / 1.25; setZoom(next); }
const ZMIN = 25, ZMAX = 800, zToS = p => Math.round(Math.log(Math.max(ZMIN, Math.min(ZMAX, p)) / ZMIN) / Math.log(ZMAX / ZMIN) * 1000), sToZ = v => ZMIN * Math.pow(ZMAX / ZMIN, v / 1000);
let zDrag = false;
function zoomUI() { const p = zoomPct(), t = p + '%'; if (t !== zoomShown) { zoomShown = t; const b = $('#zoomval'); b.textContent = t; b.setAttribute('aria-label', 'Zoom level, ' + t + '. Choose a level'); railTxt(); if (!zDrag) { const z = $('#zslider'); z.value = zToS(p); z.style.setProperty('--p', (z.value / 10) + '%'); } } }
function railTxt() { $('#railtxt').textContent = S.year + ' · ' + zoomPct() + '%'; }
function railOpen(open) { document.body.classList.toggle('railopen', open); $('#railbtn').setAttribute('aria-expanded', String(open)); $('#rail').setAttribute('aria-hidden', String(!open)); if (open && mobile()) { WIN.forEach(x => $('#' + x).classList.remove('open')); syncIcons(); $('#fact').classList.remove('open'); } if (open) setTimeout(() => focusQuiet($('#rail #play')), 50); }
function zoomMenu(open) {
  const m = $('#zoommenu'), b = $('#zoomval');
  if (!open) { m.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); return; }
  const p = zoomPct(); m.innerHTML = [...ZLEVELS].reverse().map(z => `<button role="menuitemradio" aria-checked="${Math.abs(z - p) < 3}" data-z="${z}"><span>${z}%</span>${z === 100 ? '<span style="color:var(--dim)">Fit</span>' : ''}</button>`).join('');
  const r = b.getBoundingClientRect(); m.classList.add('open'); b.setAttribute('aria-expanded', 'true');
  m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, r.left + r.width / 2 - m.offsetWidth / 2)) + 'px';
  m.style.top = (r.top > innerHeight / 2 ? r.top - m.offsetHeight - 8 : r.bottom + 8) + 'px';
  m.querySelector('[aria-checked=true]')?.focus() || m.querySelector('button').focus();
}
function frame(L = active, ms = 1100) {
  const vis = visNow[L.name]; if (!vis) return;
  const pts = L.nodes.filter((_, i) => vis[i]).map(nd => nd.p); if (!pts.length) return;
  const c = [0, 1, 2].map(k => pts.reduce((a, p) => a + p[k], 0) / pts.length);
  const ds = pts.map(p => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])).sort((a, b) => a - b);
  const r = Math.max(60, ds[Math.floor(ds.length * .95)] || 60);
  zoomRef = r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * (innerWidth < 760 ? 1.3 : .95) * freeFit();
  flyTo(c, zoomRef, ms);
}

// ---------------- labels
let labelSet = [];
function pickLabels(L, vis, vals) {
  const rank = i => { const t = L.nodes[i].type; return t === 'domain' ? 1e12 : t === 'field' ? 1e11 : t === 'anchor' ? -1 : vals[i]; };
  labelSet = L.nodes.map((_, i) => i).filter(i => vis[i]).sort((a, b) => rank(b) - rank(a)).slice(0, innerWidth < 760 ? 14 : 60);
}
const v3 = new THREE.Vector3();
function project(p) { v3.set(p[0], p[1], p[2]).project(camera); return { x: (v3.x + 1) / 2 * innerWidth, y: (1 - v3.y) / 2 * innerHeight, z: v3.z }; }
// label boxes from measured text, in the same fonts as #labels span, .b and .s
const LFONT = { n: ['500 13px "Plus Jakarta Sans"', .065, 15.6], b: ['600 13px "JetBrains Mono"', 2.08, 15.6], s: ['400 17px Newsreader', 0, 26.5] };
const lctx = document.createElement('canvas').getContext('2d'), lw = new Map();
if (document.fonts) document.fonts.ready.then(() => lw.clear());
function labelW(name, c) { const k = c + name; let w = lw.get(k); if (w == null) { lctx.font = LFONT[c][0]; w = lctx.measureText(name).width + name.length * LFONT[c][1]; lw.set(k, w); } return w; }
const boxHit = (r, q) => r.l < q.r && r.r > q.l && r.t < q.b && r.b > q.t;
function drawLabels() {
  const box = $('#labels'); if (!S.labels || !active || active.op < .3) { box.innerHTML = ''; return; }
  const L = active, placed = [], cap = innerWidth < 760 ? 8 : 34; let html = '', n = 0;
  const pri = [S.sel, S.hover].filter(k => k && L.byKey.has(k)).map(k => L.byKey.get(k));
  const pool = S.hl ? [...S.hl].map(k => L.byKey.get(k)).filter(i => i != null).sort((a, b) => L.tgt.size[b] - L.tgt.size[a]).slice(0, 40) : labelSet;
  for (const i of [...new Set([...pri, ...pool])]) {
    const nd = L.nodes[i]; const isPri = pri.includes(i); if (L.cur.alpha[i] < .3 && !isPri) continue;
    const p = project(nd.p); if (p.z > 1 || p.x < 0 || p.x > innerWidth || p.y < 8 || p.y > innerHeight) continue;
    const big = nd.type === 'domain' || nd.type === 'field';
    const name = nd.type === 'domain' ? nd.name.toUpperCase() : nd.name;
    const c = isPri ? 's' : big ? 'b' : 'n', w = labelW(name, c) + 8, h = LFONT[c][2], off = isPri ? 30 : 7;
    const r = { l: p.x - w / 2, r: p.x + w / 2, t: p.y - off - h - 2, b: p.y - off + 2 };
    if (r.l < 4 || r.r > innerWidth - 4) continue;
    // never under the title, the bars, open panels, the key or the fact card; never on another label
    if (!isPri && (uiRects.some(q => boxHit(r, q)) || placed.some(q => boxHit(r, q)))) continue;
    placed.push(r); html += `<span class="${isPri ? 's' : big ? 'b' : ''}" style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px">${esc(name)}</span>`;
    if (++n >= cap) break;
  }
  box.innerHTML = html;
}

// ---------------- layout around the interface: occupied rectangles, free area, camera offset
let uiRects = [], uiDirty = true, uiT = 0, voT = { x: 0, y: 0 }, vo = { x: 0, y: 0 }, voApplied = null, freeR = null;
const UI_SEL = '#mast .kick,#mast h1,#state,#fchips:not([hidden]),#empty:not([hidden]),#cmd>*,#mobview,.win.open,#keybar,#keytog,#legend,#fact.open,#coach.open,#railbtn,#rail,#sharepop.open,#about,#zoommenu.open';
function visRect(el) { if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return null; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .1) return null; const r = el.getBoundingClientRect(); return r.width && r.height && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight ? r : null; }
function setVar(k, v) { const st = document.documentElement.style; if (st.getPropertyValue(k) !== v) st.setProperty(k, v); }
function uiTick(now) { if (uiDirty || now - uiT > 700) { uiDirty = false; uiT = now; layoutUI(); } }
function layoutUI() {
  const W = innerWidth, H = innerHeight, body = document.body, mast = $('#mast'), cmd = $('#cmd');
  // header: keep the title block clear of the command bar; when the bar leaves too little room, the title drops below it
  if (!mobile()) { const cr0 = cmd.getBoundingClientRect(), room = cr0.left - 28 - 16; if (room < 300) { mast.style.top = Math.round(cr0.bottom + 12) + 'px'; mast.style.maxWidth = '430px'; } else { mast.style.top = ''; mast.style.maxWidth = Math.min(430, room) + 'px'; } } else { mast.style.maxWidth = ''; mast.style.top = ''; }
  const mb = Math.max(...[...mast.children].map(e => { const r = visRect(e); return r ? r.bottom : 0; }));
  setVar('--mastb', Math.round(mb) + 'px');
  if (mobile()) setVar('--cmdt', Math.round(H - cmd.getBoundingClientRect().top) + 'px');
  else { const kb = visRect($('#keybar')); setVar('--keyt', Math.round(kb ? H - kb.top : 40) + 'px'); }
  const ovl = mobile() && ($$('.win.open').length > 0 || $('#fact').classList.contains('open') || $('#coach').classList.contains('open') || $('#sharepop').classList.contains('open'));
  body.classList.toggle('ovl', ovl);
  // occupied rectangles (labels avoid them)
  uiRects = body.classList.contains('focus') ? [] : $$(UI_SEL).map(visRect).filter(Boolean).map(r => ({ l: r.left - 4, r: r.right + 4, t: r.top - 4, b: r.bottom + 4 }));
  // free area for the camera and the fact card
  let l = 0, r = W, t = 0, b = H;
  if (!body.classList.contains('focus')) {
    for (const el of $$('.win.open:not(.min)')) {
      const q = visRect(el); if (!q) continue;
      if (q.width > W * .6) { if (q.top > H * .3) b = Math.min(b, q.top); continue; }
      if (q.height < H * .35) continue;
      if (q.left + q.width / 2 < W / 2) l = Math.max(l, q.right); else r = Math.min(r, q.left);
    }
    const cr = visRect(cmd); if (mobile() && cr) b = Math.min(b, cr.top); else if (cr) t = Math.max(t, cr.bottom);
    if (mobile()) { const mv = visRect($('#mobview')); t = Math.max(t, mv ? mv.bottom : mb); }
  }
  if (r - l < W * .34) { l = 0; r = W; }
  if (b - t < Math.min(120, H * .3)) { t = 0; b = H; }
  freeR = { l, r, t, b };
  voT = { x: (l + r) / 2 - W / 2, y: (t + b) / 2 - H / 2 };
  if (!mobile()) {
    // the fact card sits in the free area, and beside the Share panel when that is open
    let fl = l, fr = r; const sp = $('#sharepop').classList.contains('open') && visRect($('#sharepop'));
    const fe = $('#fact'), ftop = H - (parseFloat(getComputedStyle(fe).bottom) || 72) - (fe.offsetHeight || 200);
    if (sp && sp.bottom > ftop - 8) { if (sp.left - fl >= 360) fr = Math.min(fr, sp.left - 8); else if (fr - sp.right >= 360) fl = Math.max(fl, sp.right + 8); }
    setVar('--fcx', Math.round((fl + fr) / 2) + 'px'); setVar('--fw', Math.round(Math.max(320, fr - fl - 32)) + 'px');
  }
  // scroll cue at the foot of panels that have more below
  for (const wb of $$('.win.open .wb')) wb.classList.toggle('more', wb.scrollHeight - wb.scrollTop - wb.clientHeight > 6);
}
// how much further back the camera must sit to fit the map into the free area rather than the whole screen
function freeFit() {
  if (!freeR) layoutUI(); const W = innerWidth, H = innerHeight, fw = freeR.r - freeR.l, fh = freeR.b - freeR.t;
  return Math.min(1.5, Math.max(1, Math.max(H / fh, H / fw) / Math.max(1, H / W)));
}
function applyViewOffset() {
  const W = innerWidth, H = innerHeight;
  if (Math.abs(vo.x) < .5 && Math.abs(vo.y) < .5) camera.clearViewOffset(); else camera.setViewOffset(W, H, -vo.x, -vo.y, W, H);
  voApplied = { x: vo.x, y: vo.y };
}
function stepViewOffset(k) {
  const dx = voT.x - vo.x, dy = voT.y - vo.y;
  if (Math.abs(dx) < .5 && Math.abs(dy) < .5) { vo.x = voT.x; vo.y = voT.y; } else { const f = RM ? 1 : Math.min(1, k * 1.6); vo.x += dx * f; vo.y += dy * f; }
  if (!voApplied || voApplied.x !== vo.x || voApplied.y !== vo.y) { applyViewOffset(); camera.updateProjectionMatrix(); }
}
{ const mo = new MutationObserver(() => { uiDirty = true; }); ['#ctrl', '#info', '#theme', '#fact', '#coach', '#sharepop', '#keybar'].forEach(q => mo.observe($(q), { attributes: true, attributeFilter: ['class', 'style'] })); mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => { uiDirty = true; }); ['#mast', '#cmd', '#keybar', '#ctrl', '#info', '#theme', '#fact'].forEach(q => ro.observe($(q))); } }
// phones: one overlay at a time (the fact card closes the sheets; a sheet closes the fact card in showWin)
new MutationObserver(() => { if (mobile() && $('#fact').classList.contains('open')) { WIN.forEach(x => $('#' + x).classList.remove('open')); syncIcons(); railOpen(false); } }).observe($('#fact'), { attributes: true, attributeFilter: ['class'] });
// phones: the colour key folds into a "Key" button
$('#keytog').addEventListener('click', () => { const o = $('#keybar').classList.toggle('open'); $('#keytog').setAttribute('aria-expanded', String(o)); });
// cards: very long names get a smaller, clamped title with the full name one tap away; breadcrumbs carry their full text
new MutationObserver(() => {
  const h2 = $('#infobody h2'); $$('#infobody .crumb span').forEach(c => { if (!c.title) c.title = c.textContent; });
  if (!h2 || h2.dataset.fit) return; h2.dataset.fit = 1; h2.title = h2.textContent;
  if (h2.textContent.length > 70) { h2.classList.add('long', 'clamp'); if (h2.scrollHeight > h2.clientHeight + 2) { const b = document.createElement('button'); b.className = 'namefull'; b.textContent = 'Show full name'; b.setAttribute('aria-expanded', 'false'); b.onclick = () => { const c = h2.classList.toggle('clamp'); b.textContent = c ? 'Show full name' : 'Show less'; b.setAttribute('aria-expanded', String(!c)); }; h2.after(b); } else h2.classList.remove('clamp'); }
}).observe($('#infobody'), { childList: true });
addEventListener('scroll', e => { if (e.target.classList && e.target.classList.contains('wb')) uiDirty = true; }, true);

// ---------------- picking and hover
let ptr = null, down = null;
function pick(x, y) {
  const L = active; if (!L || L.op < .5) return -1;
  let best = -1, bd = 1e9; const sc = uni.uScale.value / renderer.getPixelRatio();
  for (let i = 0; i < L.n; i++) {
    if (L.tgt.alpha[i] < .05) continue;
    const p = project(L.nodes[i].p); if (p.z > 1) continue;
    const dist = camera.position.distanceTo(v3.set(...L.nodes[i].p));
    const rad = Math.max(9, L.cur.size[i] * sc / dist * .5), d = Math.hypot(p.x - x, p.y - y);
    if (d < rad && d - rad < bd) { bd = d - rad; best = i; }
  }
  return best;
}
const ht = $('#hovertip'), typeName = nd => ({ domain: 'Domain', field: 'Field', sub: 'Subject', topic: 'Topic', kw: 'Keyword', anchor: 'Subject' }[nd.type]);
function hover(x, y) {
  const i = pick(x, y), L = active, key = i >= 0 ? L.nodes[i].key : null;
  renderer.domElement.style.cursor = key ? 'pointer' : 'grab';
  S.hover = key;
  if (!key) { ht.style.display = 'none'; return; }
  const nd = L.nodes[i], r = nd.type === 'anchor' ? D.subs[nd.i] : rec(nd), yr = nd.type === 'kw' ? D.meta.kyears[kyi()] : S.year;
  const dot = toHex(colourOf(nd)), rows = [];
  if (nd.type !== 'anchor') rows.push(['Papers ' + yr, fmt(val(nd, 'year'))]);
  if (r && r.g != null) rows.push(['Growth', pct(r.g)]);
  if (r && r.c != null && nd.type !== 'kw') rows.push(['Cites / paper', r.c]);
  ht.innerHTML = `<div class="k mono"><i style="background:${dot};box-shadow:0 0 8px ${dot}"></i>${typeName(nd)}${nd.type === 'topic' ? ' · ' + esc(D.subs[D.topics[nd.i].s].n) : ''}</div><b>${esc(nd.name)}</b>${rows.length ? `<dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>` : ''}<div class="go">Click for details</div>`;
  ht.style.display = 'block';
  ht.style.left = Math.min(innerWidth - ht.offsetWidth - 10, x + 16) + 'px'; ht.style.top = Math.min(innerHeight - ht.offsetHeight - 10, y + 16) + 'px';
}
const cvs = renderer.domElement;
cvs.addEventListener('pointermove', e => { ptr = { x: e.clientX, y: e.clientY, type: e.pointerType }; });
cvs.addEventListener('pointerleave', () => { ptr = null; ht.style.display = 'none'; S.hover = null; });
cvs.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; fly = null; cvs.style.cursor = 'grabbing'; hideWelcome(); });
cvs.addEventListener('pointerup', e => {
  cvs.style.cursor = 'grab';
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }
  down = null; const i = pick(e.clientX, e.clientY);
  if (i >= 0) select(active.nodes[i].key, true); else if (S.sel || S.hl) select(null);
});

// ---------------- selection and details
const neighbours = (L, i) => L.adj[i].map(([j]) => j);
function select(key, flyIn) {
  S.sel = key; const L = active;
  if (!key) { S.hl = null; hideWin('info', true); refresh(); return; }
  const i = L.byKey.get(key); if (i == null) return;
  S.hl = new Set([key, ...neighbours(L, i).map(j => L.nodes[j].key)]);
  refresh();
  const nd = L.nodes[i];
  if (flyIn) flyTo(nd.p, nd.type === 'domain' ? 1300 : nd.type === 'field' ? 800 : nd.type === 'sub' || nd.type === 'anchor' ? 560 : 440);
  details(nd);
}
// Readable OpenAlex search pages, not raw API data: readers took the raw JSON for a broken link.
const CHECK = 'https://openalex.org/works?filter=';
function checkUrl(nd) {
  if (nd.type === 'topic') return CHECK + 'primary_topic.id:' + D.topics[nd.i].id;
  if (nd.type === 'sub' || nd.type === 'anchor') return CHECK + 'primary_topic.subfield.id:' + D.subs[nd.i].id;
  if (nd.type === 'field') return CHECK + 'primary_topic.field.id:' + D.fields[nd.i].id;
  if (nd.type === 'domain') return CHECK + 'primary_topic.domain.id:' + D.domains[nd.i].id;
  if (nd.type === 'kw') return CHECK + 'primary_topic.domain.id:2,keywords.id:' + encodeURIComponent(D.kws[nd.i].id);
  return 'https://openalex.org';
}
const OUT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';
const checkLink = (nd, extra = '') => `<div class="verify"><a class="pri" href="${esc(checkUrl(nd))}" target="_blank" rel="noopener"><span>Verify in OpenAlex<small>Every paper and a chart by year, on OpenAlex</small></span>${OUT}</a>${extra}</div>`;
// rank of a value among a population, 0..1
function rankOf(arr, v) { if (v == null || !arr.length) return null; let lo = 0; for (const x of arr) if (x < v) lo++; return lo / arr.length; }
const popCache = {};
function pop(kind, metric) {
  const key = kind + metric + (metric === 'y' ? S.year : '');
  if (popCache[key]) return popCache[key];
  let src = kind === 'topic' ? D.topics.filter(t => t.tot > 0) : kind === 'sub' ? D.subs.filter(s => SSHset.has(s.f)) : D.kws.filter(k => !k.sp);
  const get = metric === 'y' ? (kind === 'kw' ? (x => x.y[kyi()]) : (x => x.y[yi()])) : (x => x[metric]);
  const arr = src.map(get).filter(v => v != null && !Number.isNaN(v)).sort((a, b) => a - b);
  return popCache[key] = arr;
}
const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
function metricRow(label, shown, v, kind, m, noun, log) {
  const arr = pop(kind, m), r = rankOf(arr, v);
  if (r == null) return `<div class="m"><div class="mh"><span>${label}</span><b>${shown}</b></div></div>`;
  const f = x => log ? Math.log10(Math.max(1, x)) : x, lo = f(arr[0]), hi = f(arr.at(-1));
  const pos = r, med = .5;
  const p = Math.round(r * 100);
  return `<div class="m"><div class="mh"><span>${label}</span><b>${shown}</b></div><div class="mt" role="img" aria-label="Higher than ${p}% of ${noun}"><u style="width:${(pos * 100).toFixed(1)}%"></u><s style="left:${(med * 100).toFixed(1)}%"></s><i style="left:${(pos * 100).toFixed(1)}%"></i></div><div class="mf"><span>${p >= 50 ? 'Top ' + Math.max(1, 100 - p) + '% of ' + arr.length.toLocaleString('en') + ' ' + noun : 'Compared with ' + arr.length.toLocaleString('en') + ' ' + noun}</span><span>median ${m === 'g' ? pct(arr[arr.length >> 1]) : m === 'oa' ? Math.round(arr[arr.length >> 1] * 100) + '%' : m === 'c' ? arr[arr.length >> 1] : fmt(arr[arr.length >> 1])}</span></div></div>`;
}
function spark(ys, years, mark) {
  const w = 330, h = 92, pad = 18, max = Math.max(1, ...ys), dx = w / (ys.length - 1), y = v => h - pad - (v / max) * (h - pad - 8);
  const pts = ys.map((v, i) => [i * dx, y(v)]);
  const line = pts.map(([a, b], i) => (i ? 'L' : 'M') + a.toFixed(1) + ',' + b.toFixed(1)).join('');
  const mi = years.indexOf(mark), mx = mi * dx, gid = 'g' + Math.random().toString(36).slice(2, 7);
  const ticks = years.filter(yr => yr % 5 === 0).map(yr => { const x = years.indexOf(yr) * dx; return `<text x="${x}" y="${h - 3}" font-size="13" font-family="JetBrains Mono,monospace" fill="currentColor" opacity=".55" text-anchor="${x < 10 ? 'start' : x > w - 10 ? 'end' : 'middle'}">${yr}</text>`; }).join('');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Papers per year, ${years[0]} to ${years.at(-1)}; highest ${fmt(max)}"><defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--ink)" stop-opacity=".22"/><stop offset="1" stop-color="var(--ink)" stop-opacity="0"/></linearGradient></defs>
    <line x1="0" x2="${w}" y1="${h - pad}" y2="${h - pad}" stroke="currentColor" opacity=".18" vector-effect="non-scaling-stroke"/><line x1="0" x2="${w}" y1="8" y2="8" stroke="currentColor" opacity=".08" stroke-dasharray="2 4" vector-effect="non-scaling-stroke"/>
    <path d="${line}L${w},${h - pad}L0,${h - pad}Z" fill="url(#${gid})"/><path d="${line}" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    ${mi >= 0 ? `<line x1="${mx}" x2="${mx}" y1="8" y2="${h - pad}" stroke="var(--acc)" stroke-width="1" vector-effect="non-scaling-stroke"/><circle cx="${mx}" cy="${pts[mi][1]}" r="3.2" fill="var(--acc)"/>` : ''}
    <text x="${w}" y="6" font-size="13" font-family="JetBrains Mono,monospace" fill="currentColor" opacity=".55" text-anchor="end">${fmt(max)}</text>${ticks}</svg>`;
}
function nbList(nd) {
  const L = active, i = L.byKey.get(nd.key); if (i == null) return '';
  const arr = neighbours(L, i).map(j => L.nodes[j]).sort((a, b) => val(b, 'year') - val(a, 'year')).slice(0, 10);
  const mx = Math.max(1, ...arr.map(m => val(m, 'year')));
  return arr.length ? `<div class="nb">${arr.map(m => `<button data-go="${esc(m.key)}"><span>${esc(m.name)}</span><span>${fmt(val(m, 'year'))}</span><span class="bar"><i style="width:${(val(m, 'year') / mx * 100).toFixed(1)}%"></i></span></button>`).join('')}</div>` : '';
}
// tags that lead somewhere: a keyword of the same name, or two or more topics sharing the tag
let TAGS = null;
function tagLink(x) {
  if (!TAGS) { TAGS = { kw: new Map(), t: new Map() }; D.kws.forEach(k => { if (!k.sp) TAGS.kw.set(k.n.toLowerCase(), k.i); }); D.topics.forEach(t => { if (t.tot > 0) t.tags.forEach(g => { if (!TAGS.t.has(g)) TAGS.t.set(g, []); TAGS.t.get(g).push(t.i); }); }); }
  const ki = TAGS.kw.get(x.toLowerCase()); if (ki != null) return { kw: ki };
  const ts = TAGS.t.get(x) || []; return ts.length > 1 ? { t: ts } : null;
}
function lightTag(x) {
  const o = tagLink(x); if (!o) return; if (o.kw != null) return goKeyword(o.kw);
  if (S.view !== 'topics') { resetFilters(); setView('topics', { keepCam: true }); }
  S.hl = new Set([...(S.sel ? [S.sel] : []), ...o.t.map(i => 't' + i)]); refresh();
  const pts = o.t.map(i => active.nodes[active.byKey.get('t' + i)]?.p).filter(Boolean);
  if (pts.length) flyTo([0, 1, 2].map(j => pts.reduce((a, p) => a + p[j], 0) / pts.length), 700);
  const s = $('#cardlive'); if (s) s.textContent = o.t.length + ' topics described with ' + x + ' lit up on the map';
}
let cardNd = null;
// keep the open card in step with the year (slider and Play), without resetting the Back trail
function yearCard() { if (!cardNd || !$('#info').classList.contains('open')) return; const b = $('#infobody'), st = b.scrollTop; details(cardNd, true, true); b.scrollTop = st; }
function details(nd, fromBack, quiet) {
  if (!fromBack) navStack = [{ kind: 'node', key: nd.key, label: typeName(nd) + ': ' + nd.name, view: S.view }];
  cardNd = nd; if (!quiet) { const lv = $('#cardlive'); if (lv) lv.textContent = typeName(nd) + ': ' + nd.name + ' opened'; }
  const el = $('#infobody'), yr = S.year; let h = '';
  const dot = c => `<i style="background:${c};box-shadow:0 0 10px ${c}"></i>`;
  const rows = (items, unit) => { const mx = Math.max(1, ...items.map(x => x[2])); return `<div class="nb">${items.map(([key, name, v]) => `<button data-go="${key}"><span>${esc(name)}</span><span>${unit ? unit(v) : fmt(v)}</span><span class="bar"><i style="width:${(v / mx * 100).toFixed(1)}%"></i></span></button>`).join('')}</div>`; };
  if (nd.type === 'topic') {
    const t = D.topics[nd.i], s = D.subs[t.s], f = D.fields[s.f];
    h += `<div class="dk mono">${dot(toHex(colourOf(nd)))}${esc(f.n)} <span>›</span> ${esc(s.n)}</div><h2>${esc(t.n)}</h2><p class="desc">${esc(t.desc)}</p>
      <div class="metrics">${metricRow('Papers in ' + yr, fmt(t.y[yi()]), t.y[yi()], 'topic', 'y', 'topics', true)}${metricRow('Growth, 2022–25 vs 2015–18', pct(t.g), t.g, 'topic', 'g', 'topics')}${metricRow('Citations per paper', t.c, t.c, 'topic', 'c', 'topics', true)}${metricRow('Open access, 2020–25', t.oa == null ? '–' : Math.round(t.oa * 100) + '%', t.oa, 'topic', 'oa', 'topics')}</div>
      <div class="chart"><div class="mh"><span>Papers per year</span><b style="font-size:13px">${fmt(t.tot)} <span style="font:inherit;letter-spacing:0;text-transform:none">since 2000</span></b></div>${spark(t.y, D.meta.years, yr)}</div>
      <div class="sec"><div class="mono">Most-used keywords</div><div class="tags">${t.kw.map(k => `<button data-kw="${k}">${esc(D.kws[k].n)}</button>`).join('') || '<span style="color:var(--dim)">None recorded</span>'}</div></div>
      ${t.tags.length ? `<div class="sec"><div class="mono">OpenAlex describes it with</div><div class="tags">${t.tags.map(x => { const o = tagLink(x); return o ? `<button data-tag="${esc(x)}" aria-label="${esc(x)}: ${o.kw != null ? 'open the keyword' : 'light up the ' + o.t.length + ' topics described this way'}">${esc(x)}${o.t ? ' · ' + o.t.length : ''}</button>` : `<span class="tg">${esc(x)}</span>`; }).join('')}</div></div>` : ''}
      <div class="sec"><div class="mono"><span>Most connected topics</span><span>papers ${yr}</span></div>${nbList(nd)}</div>
      ${checkLink(nd, `<a href="https://openalex.org/${esc(t.id)}" target="_blank" rel="noopener"><span>Topic page in OpenAlex<small>Description, works and authors</small></span>${OUT}</a>${t.wiki ? `<a href="${esc(t.wiki)}" target="_blank" rel="noopener"><span>Wikipedia<small>Background reading</small></span>${OUT}</a>` : ''}${moreLinks(t.n)}`)}`;
  } else if (nd.type === 'sub' || nd.type === 'anchor') {
    const s = D.subs[nd.i], f = D.fields[s.f], tops = D.topics.filter(t => t.s === nd.i).sort((a, b) => b.y[yi()] - a.y[yi()]);
    const inS = SSHset.has(s.f);
    h += `<div class="dk mono">${dot(toHex(colourOf({ type: 'field', f: s.f, i: s.f })))}${esc(D.domains[f.d].n)} <span>›</span> ${esc(f.n)}</div><h2>${esc(s.n)}</h2>
      <div class="metrics">${inS ? metricRow('Papers in ' + yr, fmt(s.y[yi()]), s.y[yi()], 'sub', 'y', 'subjects', true) + metricRow('Growth, 2022–25 vs 2015–18', pct(s.g), s.g, 'sub', 'g', 'subjects') + metricRow('Citations per paper', s.c, s.c, 'sub', 'c', 'subjects', true) + metricRow('Open access, 2020–25', s.oa == null ? '–' : Math.round(s.oa * 100) + '%', s.oa, 'sub', 'oa', 'subjects')
        : `<div class="m"><div class="mh"><span>Papers in ${yr}</span><b>${fmt(s.y[yi()])}</b></div></div><div class="m"><div class="mh"><span>Growth</span><b>${pct(s.g)}</b></div></div>`}</div>
      <div class="chart"><div class="mh"><span>Papers per year</span></div>${spark(s.y, D.meta.years, yr)}</div>
      ${tops.length ? `<div class="sec"><div class="mono"><span>Its biggest topics</span><span>papers ${yr}</span></div>${rows(tops.slice(0, 10).map(t => ['t' + t.i, t.n, t.y[yi()]]))}</div>` : '<p class="lead">Topics are mapped for the social sciences and humanities only.</p>'}
      <div class="sec"><div class="mono">${nd.type === 'anchor' ? 'Keywords placed here' : 'Linked subjects'}</div>${nbList(nd)}</div>${checkLink(nd)}`;
  } else if (nd.type === 'field' || nd.type === 'domain') {
    const subs = D.subs.filter(s => nd.type === 'field' ? s.f === nd.i : D.fields[s.f].d === nd.i).sort((a, b) => b.y[yi()] - a.y[yi()]);
    const ys = D.meta.years.map((_, j) => subs.reduce((a, s) => a + s.y[j], 0));
    h += `<div class="dk mono">${dot(toHex(colourOf(nd)))}${nd.type === 'field' ? esc(D.domains[D.fields[nd.i].d].n) + ' <span>›</span> Field' : 'Domain'}</div><h2>${esc(nd.name)}</h2>
      <div class="metrics"><div class="m"><div class="mh"><span>Papers in ${yr}</span><b>${fmt(ys[yi()])}</b></div></div><div class="m"><div class="mh"><span>Subjects</span><b>${subs.length}</b></div></div></div>
      <div class="chart"><div class="mh"><span>Papers per year</span></div>${spark(ys, D.meta.years, yr)}</div>
      <div class="sec"><div class="mono"><span>Subjects, largest first</span><span>papers ${yr}</span></div>${rows(subs.slice(0, 14).map(s => ['s' + s.i, s.n, s.y[yi()]]))}</div>${checkLink(nd)}`;
  } else if (nd.type === 'kw') {
    const k = D.kws[nd.i];
    h += `<div class="dk mono">${dot(toHex(colourOf({ type: 'field', f: k.f, i: k.f })))}Keyword</div><h2>${esc(k.n)}</h2>
      <div class="metrics">${metricRow('Papers in ' + D.meta.kyears[kyi()], fmt(k.y[kyi()]), k.y[kyi()], 'kw', 'y', 'keywords', true)}${metricRow('Growth, 2022–25 vs 2015–18', pct(k.g), k.g, 'kw', 'g', 'keywords')}<div class="m"><div class="mh"><span>Papers 2015–2025</span><b>${fmt(k.y.slice(Math.max(0, D.meta.kyears.indexOf(2015))).reduce((a, b) => a + b, 0))}</b></div></div></div>
      <div class="chart"><div class="mh"><span>Papers per year</span></div>${spark(k.y, D.meta.kyears, Math.max(yr, 2010))}</div>
      <div class="sec"><div class="mono">Topics where it is used most</div><div class="nb">${k.t.slice(0, 10).map(ti => `<button data-go="t${ti}"><span>${esc(D.topics[ti].n)}</span><span>${esc(D.subs[D.topics[ti].s].n)}</span></button>`).join('')}</div>
      <button class="ghost" data-kwtopics="${k.i}">Light up these topics on the map</button></div>${checkLink(nd)}`;
  }
  const layered = nd.type === 'topic' || ((nd.type === 'sub' || nd.type === 'anchor') && SSHset.has(D.subs[nd.i].f));
  if (layered) {
    const cut = h.indexOf('<div class="metrics">');
    const head = h.slice(0, cut), body = h.slice(cut);
    el.innerHTML = crumb() + head + dtabsHTML(); el._nd = nd; el._ov = body; fillPane(nd, body);
    if (!DEEP) loadDeep().catch(() => {}); loadCuts();
  } else { el.innerHTML = crumb() + h; el._nd = null; }
  $('#infotitle').textContent = typeName(nd); showWin('info'); if (!fromBack) el.scrollTop = 0;
}
$('#info').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.back) return goBack();
  if (b.dataset.jsort) { jsort = b.dataset.jsort; const el = $('#infobody'); if (el._nd) fillPane(el._nd, el._ov); return; }
  if (b.dataset.dt) { dtab = b.dataset.dt; $$('#infobody .dtabs button').forEach(x => { x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1; }); $('#dpane')?.setAttribute('aria-labelledby', b.id); const el = $('#infobody'); if (el._nd) fillPane(el._nd, el._ov); return; }
  if (b.dataset.ent) { const [k, x] = b.dataset.ent.split(':'); return openEntity(k, +x); }
  if (b.dataset.constellation) { lightScholar(+b.dataset.constellation); return; }
  if (b.dataset.scholarcard) { const h = $('#infobody .honour'); if (h && !h.querySelector('.hmsg')) h.insertAdjacentHTML('beforeend', '<p class="hmsg note" aria-live="polite"></p>'); scholarCard(+b.dataset.scholarcard).catch(e => { const s = $('#infobody .hmsg'); if (s) s.textContent = 'Could not draw the card: ' + e.message; }); return; }
  if (b.dataset.pubcut) { selTab($('#t-colour')); return setLens('pub', b.dataset.pubcut); }
  if (b.dataset.go) { const keep = navStack.length && navStack.at(-1).kind === 'ent' ? navStack.slice() : null; goKey(b.dataset.go); if (keep && S.sel) { const L = active, i = L.byKey.get(S.sel); if (i != null) { navStack = [...keep, { kind: 'node', key: S.sel, label: typeName(L.nodes[i]) + ': ' + L.nodes[i].name, view: S.view }]; const c = $('#infobody .crumb'); if (c) c.outerHTML = crumb(); else $('#infobody').insertAdjacentHTML('afterbegin', crumb()); } } return; }
  if (b.dataset.kw) return goKeyword(+b.dataset.kw);
  if (b.dataset.kwtopics) return lightKeyword(+b.dataset.kwtopics);
  if (b.dataset.tag) return lightTag(b.dataset.tag);
  if (b.dataset.q) { $('#search').value = b.dataset.q; suggest(); $('#search').focus(); }
});


// ---------------- deep layers: journals, publishers, scholars, institutions
let DEEP = null, deepP = null;
// Optional "Check in Scilit" links (data/scilit-links.json, Scilit page ids only, built by pipeline/build_scilit.py).
// No Scilit figures are shown: every number in ScholarSky stays OpenAlex. If the file is missing, no link appears.
let SCILIT = null, scilitP = null;
const loadScilit = () => scilitP || (scilitP = fetch(BASE + 'scilit-links.json').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(d => { SCILIT = d || {}; }));
// Optional extras (data/extras.json, built by pipeline/build_extras.py): Norwegian Register level (CC BY 4.0),
// retracted-paper counts (OpenAlex, from Retraction Watch) and ROR (CC0). Labelled where shown; never ranked, counted or charted.
let EXTRAS = null, extrasP = null;
const loadExtras = () => extrasP || (extrasP = fetch(BASE + 'extras.json').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(d => { EXTRAS = d || {}; }));
const xS = id => (EXTRAS && EXTRAS.S && EXTRAS.S[id]) || {}, xI = id => (EXTRAS && EXTRAS.I && EXTRAS.I[id]) || null;
const NRURL = 'https://kanalregister.hkdir.no/en/tidsskrift?id=';
const nrBadge = id => { const nr = xS(id).nr; return nr ? `<a class="xb" href="${NRURL}${encodeURIComponent(nr[0])}" target="_blank" rel="noopener" title="Norwegian Register for Scientific Journals, Series and Publishers (HK-dir), level for ${nr[2]}. CC BY 4.0">Norwegian level ${esc(nr[1] === 'X' ? 'under review' : nr[1])} ↗</a>` : ''; };
const rtNote = J => { const rt = xS(J.id).rt; if (!rt) return ''; const q = 'https://openalex.org/works?filter=primary_location.source.id:' + J.id + ',is_retracted:true';
  return `<p class="note"><b>${rt[0].toLocaleString('en')}</b> paper${rt[0] === 1 ? '' : 's'} in this journal ${rt[0] === 1 ? 'is' : 'are'} flagged as retracted in OpenAlex, which draws on the Retraction Watch database. <a href="${esc(q)}" target="_blank" rel="noopener">See them in OpenAlex ↗</a></p>`; };
const moreLinks = name => { const q = encodeURIComponent(name);
  return `<a href="https://osf.io/preprints/socarxiv/discover?search=${q}" target="_blank" rel="noopener"><span>Preprints on SocArXiv<small>Search by this topic's name</small></span>${OUT}</a><a href="https://zenodo.org/search?q=${q}" target="_blank" rel="noopener"><span>Open research on Zenodo<small>Papers, data and reports, by name</small></span>${OUT}</a><a href="https://openlibrary.org/search?q=${q}" target="_blank" rel="noopener"><span>Books on Open Library<small>Search by this topic's name</small></span>${OUT}</a>`; };
const OAG = 'https://explore.openaire.eu/search/';
const oagLink = (k, id) => { const g = (k === 'S' ? xS(id) : xI(id) || {}).oag; if (!g) return ''; const u = OAG + (k === 'S' ? 'dataprovider?datasourceId=' : 'organization?organizationId=') + encodeURIComponent(g); return `<a href="${u}" target="_blank" rel="noopener"><span>See it in OpenAIRE<small>The European open science graph · CC BY</small></span>${OUT}</a>`; };
const rorLink = id => { const r = xI(id); if (!r) return ''; return `<a href="https://ror.org/${encodeURIComponent(r.ror)}" target="_blank" rel="noopener"><span>ROR: ror.org/${esc(r.ror)}<small>Research Organization Registry record${r.parent ? ' · part of ' + esc(r.parent) : ''}${r.est ? ' · founded ' + esc(r.est) : ''}</small></span>${OUT}</a>`; };
const sciLink = (k, id) => { const n = SCILIT && SCILIT[k] && SCILIT[k][id]; return n ? `<a href="https://www.scilit.com/${k === 'S' ? 'sources' : 'scholars'}/${encodeURIComponent(n)}" target="_blank" rel="noopener"><span>Check in Scilit<small>A second, independent index, run by MDPI</small></span>${OUT}</a>` : ''; };
function loadDeep() {
  if (!deepP) deepP = Promise.all([fetch(BASE + 'deep.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }), loadScilit(), loadExtras()]).then(([d]) => { DEEP = d; indexDeep(); return d; }).catch(e => { deepP = null; throw e; });
  return deepP;
}
function indexDeep() {
  const inv = DEEP.inv = { S: new Map(), A: new Map(), I: new Map(), P: new Map() };
  for (const kind of ['t', 's']) for (const [i, o] of Object.entries(DEEP.g[kind])) for (const [k, L, den] of [['S', o.j, o.nj], ['A', o.a, o.n], ['I', o.i, o.n], ['P', o.p, o.n]]) L.forEach(([x, c], r) => { if (!inv[k].has(x)) inv[k].set(x, []); inv[k].get(x).push([kind, +i, c, c / Math.max(1, den), r + 1]); });
  DEEP.popS = { h: DEEP.S.map(x => x.h).filter(v => v != null).sort((a, b) => a - b), c2: DEEP.S.map(x => x.c2).filter(v => v != null).sort((a, b) => a - b) };
  DEEP.popA = { h: DEEP.A.map(x => x.h).filter(v => v != null).sort((a, b) => a - b), ci: DEEP.A.map(x => x.ci).filter(v => v != null).sort((a, b) => a - b) };
  DEEP.pubTot = DEEP.P.map((_, i) => (inv.P.get(i) || []).filter(x => x[0] === 's').reduce((a, x) => a + x[2], 0));
  enablePubCut();
}
const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
let navStack = [], dtab = 'overview', jsort = 'papers';
const KNAME = { S: 'Journal', A: 'Scholar', I: 'Institution', P: 'Publisher' };
function crumb() {
  if (navStack.length < 2) return '';
  const prev = navStack[navStack.length - 2];
  return `<div class="crumb"><button data-back="1">${BACK}Back</button><span>${navStack.map(e => esc(e.label)).join(' › ')}</span></div>`;
}
function rowsHTML(list, fmtRow) { return list.length ? list.map(fmtRow).join('') : '<p class="note">Nothing recorded.</p>'; }
const pctS = v => (v * 100 >= 10 ? Math.round(v * 100) : (v * 100).toFixed(1)) + '%';
function qBadge(x, subj) { const q = x.q && x.q[subj]; return q ? `<span class="q q${q[0]}" title="Atlas quartile (calculated, not official): rank ${q[1]} of ${q[2]} leading journals in this subject by OpenAlex 2-year citations per paper">Q${q[0]}</span>` : ''; }
function layerPane(kind, i, tab, subj) {
  if (!DEEP) return '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
  const o = DEEP.g[kind][i];
  if (!o) return `<p class="note">Journals, publishers, scholars and institutions for this topic arrive with the next data update. They are loaded for ${Math.round(DEEP.cover * 100)}% of topics so far and for every subject; open its subject to see them now.</p>${kind === 't' ? `<button class="ghost" data-go="s${D.topics[i].s}">Open ${esc(D.subs[D.topics[i].s].n)}</button>` : ''}`;
  const yrs = DEEP.years;
  if (tab === 'journals') {
    const mx = Math.max(1, ...o.j.map(x => x[1]));
    const list = jsort === 'papers' ? o.j : o.j.slice().sort((a, b) => (DEEP.S[b[0]][jsort] ?? -1) - (DEEP.S[a[0]][jsort] ?? -1));
    const sw = `<div class="seg three" style="margin:8px 0 2px">${[['papers', 'Most papers'], ['h', 'h-index'], ['c2', 'Citations / paper']].map(([k, n]) => `<button data-jsort="${k}" aria-pressed="${jsort === k}">${n}</button>`).join('')}</div>`;
    return sw + `<p class="note" style="margin-top:8px">The 10 journals publishing the most papers here, ${yrs}${jsort === 'papers' ? '' : ', re-ordered by ' + (jsort === 'h' ? 'h-index' : '2-year citations per paper')}. Share of ${fmt(o.nj)} journal papers. Q = atlas quartile within the subject, calculated from OpenAlex citations; not the official Scimago or Clarivate quartile.</p>` + rowsHTML(list, ([x, c], r) => { const J = DEEP.S[x]; return `<button class="er" data-ent="S:${x}"><span class="rk">${r + 1}</span><span><b>${esc(J.n)}${qBadge(J, subj)}</b><small>${esc(J.pub || 'Publisher not recorded')}${J.h != null ? ' · <span class="nw">h-index ' + J.h + '</span>' : ''}${J.oa ? ' · open access' : ''}</small></span><span class="v">${pctS(c / Math.max(1, o.nj))}<small>${fmt(c)}</small></span><span class="bar"><i style="width:${(c / mx * 100).toFixed(1)}%"></i></span></button>`; });
  }
  if (tab === 'publishers') {
    const mx = Math.max(1, ...o.p.map(x => x[1]));
    return `<p class="note" style="margin-top:4px">Publishers of the journals where these papers appeared, ${yrs} (journal papers only, so book publishers are not counted). Share of all ${fmt(o.n)} papers. Imprints are counted under their own name (Routledge apart from Taylor &amp; Francis).</p>` + rowsHTML(o.p, ([x, c], r) => `<button class="er" data-ent="P:${x}"><span class="rk">${r + 1}</span><span><b>${esc(DEEP.P[x].n)}</b></span><span class="v">${pctS(c / Math.max(1, o.n))}<small>${fmt(c)}</small></span><span class="bar"><i style="width:${(c / mx * 100).toFixed(1)}%"></i></span></button>`);
  }
  if (tab === 'scholars') {
    const mx = Math.max(1, ...o.a.map(x => x[1]));
    return `<p class="note" style="margin-top:4px">Some of the most active voices on this topic: scholars with the most papers here, ${yrs}, from OpenAlex. Volume is only one way to contribute, and every name links to their own map.</p>` + rowsHTML(o.a, ([x, c]) => { const A = DEEP.A[x]; return `<button class="er" data-ent="A:${x}"><span class="rk">●</span><span><b>${esc(A.n)}</b><small>${esc(A.inst || 'Institution not recorded')}${A.cc ? ' · ' + A.cc : ''}</small></span><span class="v">${fmt(c)}<small>papers</small></span><span class="bar"><i style="width:${(c / mx * 100).toFixed(1)}%"></i></span></button>`; });
  }
  if (tab === 'institutions') {
    const mx = Math.max(1, ...o.i.map(x => x[1]));
    return `<p class="note" style="margin-top:4px">Institutions with the most papers here, ${yrs} (any author's affiliation).</p>` + rowsHTML(o.i, ([x, c], r) => { const I = DEEP.I[x]; return `<button class="er" data-ent="I:${x}"><span class="rk">${r + 1}</span><span><b>${esc(I.n)}</b><small>${[I.cc, I.ty].filter(Boolean).map(esc).join(' · ')}</small></span><span class="v">${fmt(c)}<small>papers</small></span><span class="bar"><i style="width:${(c / mx * 100).toFixed(1)}%"></i></span></button>`; });
  }
  return '';
}
const DT = [['overview', 'Overview'], ['journals', 'Journals'], ['publishers', 'Publishers'], ['scholars', 'Scholars'], ['institutions', 'Institutions'], ['funders', 'Funders']];
function dtabsHTML() { return `<div class="dtabs" role="tablist" aria-label="Layers">${DT.map(([k, n]) => `<button role="tab" id="dt-${k}" data-dt="${k}" aria-controls="dpane" aria-selected="${dtab === k}" tabindex="${dtab === k ? 0 : -1}">${n}</button>`).join('')}</div><div id="dpane" role="tabpanel" aria-labelledby="dt-${dtab}"></div>`; }
// card tabs: arrow keys, Home and End move between them (roving tabindex)
$('#info').addEventListener('keydown', e => {
  const b = e.target.closest && e.target.closest('.dtabs [role=tab]'); if (!b || !['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
  e.preventDefault(); const bs = $$('#infobody .dtabs [role=tab]'), i = bs.indexOf(b);
  const n = e.key === 'Home' ? bs[0] : e.key === 'End' ? bs.at(-1) : bs[(i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length]; n.click(); n.focus();
});

const OACOL = { diamond: '#7dd3c0', gold: '#f2c14e', hybrid: '#f08a5d', bronze: '#b5835a', green: '#6abf69', closed: 'color-mix(in oklab,var(--ink) 18%,transparent)' };
const popC = {};
function cpop(m) { if (popC[m]) return popC[m]; return popC[m] = Object.values(CUTS.g.t).map(o => o[m]).filter(v => v != null).sort((a, b) => a - b); }
function profileHTML(kind, i) {
  if (!CUTS) return ''; const o = CUTS.g[kind][i]; if (!o || o.gs == null) return '';
  const P = v => v == null ? '–' : (v * 100 >= 10 ? Math.round(v * 100) : (v * 100).toFixed(1)) + '%';
  const oa = ['diamond', 'gold', 'hybrid', 'bronze', 'green', 'closed'].filter(k => o.oa[k]);
  const row = (label, m, shown) => metricArr(label, shown, o[m], cpop(m), 'topics', m === 'team' ? (x => x.toFixed(2)) : P);
  return `<div class="sec"><div class="mono"><span>Research profile, 2015–25</span><span>vs all topics</span></div>
    <div class="m" style="border-top:1px solid var(--hair)"><div class="mh"><span>Open-access route</span><b style="font-size:13px">${P(1 - (o.oa.closed || 0))} open</b></div><div class="oabar" role="img" aria-label="Open-access routes">${oa.map(k => `<i style="width:${(o.oa[k] * 100).toFixed(2)}%;background:${OACOL[k]}" title="${k} ${P(o.oa[k])}"></i>`).join('')}</div><div class="oaleg">${oa.map(k => `<span><i style="background:${OACOL[k]}"></i>${k[0].toUpperCase() + k.slice(1)} ${P(o.oa[k])}</span>`).join('')}</div></div>
    <div class="pf">${row('Global South institution', 'gs', P(o.gs))}${row('International collaboration', 'intl', P(o.intl))}${row('Single-author papers', 'solo', P(o.solo))}${row('Authors per paper', 'team', o.team)}${row('Industry author', 'ind', P(o.ind))}${row('Government author', 'gov', P(o.gov))}${row('Books and chapters', 'bk', P(o.bk))}${row('Not in English', 'ne', P(o.ne))}${row('Top 1% most cited', 'top1', P(o.top1))}</div>
    ${o.des && o.des.length ? `<div class="m"><div class="mh"><span>Study designs flagged by OpenAlex</span></div><div class="oaleg" style="margin-top:8px">${o.des.map(([k, v]) => `<span>${esc(CUTS.des[k] || k)} · ${fmt(v)}</span>`).join('')}</div></div>` : ''}
    <div class="m"><div class="mh"><span>Papers disclosing AI use</span><b style="font-size:16px">${fmt(o.ai || 0)}</b></div></div>
    <p class="note">Shares of the ${fmt(o.n)} papers (affiliation-based shares use the ${fmt(o.aff)} with a known affiliation). Bars rank this ${kind === 't' ? 'topic' : 'subject'} against all topics.</p></div>`;
}
function fundersHTML(kind, i) {
  if (!CUTS) return ''; const o = CUTS.g[kind][i];
  if (!o || !o.fund) return '<p class="note">Funders for this topic arrive with the next data update.</p>';
  if (!o.fund.length) return '<p class="note">OpenAlex records no funders for these papers. Funding is recorded mainly when publishers deposit it with Crossref, so it is sparse in the humanities.</p>';
  const mx = Math.max(1, ...o.fund.map(x => x[1]));
  return `<p class="note" style="margin-top:4px">Funders acknowledged in the most papers here, 2015–2025. Funding data is sparse in the social sciences and humanities, so absence does not mean no funding.</p>` + o.fund.map(([id, c], r) => `<a class="er" href="https://openalex.org/${esc(id)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><span class="rk">${r + 1}</span><span><b>${esc(CUTS.fund[id] || id)}</b><small>Funder page in OpenAlex ↗</small></span><span class="v">${fmt(c)}<small>papers</small></span><span class="bar"><i style="width:${(c / mx * 100).toFixed(1)}%"></i></span></a>`).join('');
}

function fillPane(nd, overviewHTML) {
  const pane = $('#dpane'); if (!pane) return;
  const kind = nd.type === 'topic' ? 't' : 's', subj = nd.type === 'topic' ? D.topics[nd.i].s : nd.i;
  if (dtab === 'overview' || dtab === 'funders') {
    const draw = () => { if ($('#dpane') !== pane) return; if (dtab === 'funders') pane.innerHTML = fundersHTML(kind, nd.i); else { const cut = overviewHTML.indexOf('<div class="sec">'); pane.innerHTML = cut > 0 ? overviewHTML.slice(0, cut) + profileHTML(kind, nd.i) + overviewHTML.slice(cut) : overviewHTML + profileHTML(kind, nd.i); } };
    if (CUTS) draw(); else { pane.innerHTML = dtab === 'funders' ? '<div class="skel"></div><div class="skel"></div>' : overviewHTML; loadCuts().then(draw); }
    return;
  }
  pane.innerHTML = layerPane(kind, nd.i, dtab, subj);
  if (!DEEP) loadDeep().then(() => { if ($('#dpane') === pane) pane.innerHTML = layerPane(kind, nd.i, dtab, subj); }).catch(() => { pane.innerHTML = '<p class="note">The extra layers could not load. Check your connection and try again.</p>'; });
}
function leadList(k, x) {
  const L = (DEEP.inv[k].get(x) || []).slice().sort((a, b) => a[4] - b[4] || b[2] - a[2]);
  const subsL = L.filter(e => e[0] === 's'), tops = L.filter(e => e[0] === 't');
  const row = ([kind, i, c, sh, r]) => { const n = kind === 't' ? D.topics[i].n : D.subs[i].n, meta = kind === 't' ? D.subs[D.topics[i].s].n : D.fields[D.subs[i].f].n; return `<button class="er" data-go="${kind}${i}"><span class="rk">${k === 'A' ? '●' : '#' + r}</span><span><b>${esc(n)}</b><small>${esc(meta)}</small></span><span class="v">${k === 'A' ? fmt(c) + '<small>papers</small>' : pctS(sh) + '<small>' + fmt(c) + '</small>'}</span></button>`; };
  return (subsL.length ? `<div class="sec"><div class="mono"><span>Leading in these subjects</span><span>rank · share</span></div>${subsL.slice(0, 12).map(row).join('')}</div>` : '') +
    (tops.length ? `<div class="sec"><div class="mono"><span>Leading in these topics</span><span>rank · share</span></div>${tops.slice(0, 20).map(row).join('')}</div>` : '');
}
const oaLink = (path, label, sub) => `<a href="https://openalex.org/${path}" target="_blank" rel="noopener"><span>${label}<small>${sub}</small></span>${OUT}</a>`;
function entityHTML(k, x) {
  const yrs = DEEP.years;
  if (k === 'S') {
    const J = DEEP.S[x], qs = Object.entries(J.q || {}).sort((a, b) => a[1][0] - b[1][0] || a[1][1] - b[1][1]);
    return `<div class="dk mono"><i style="background:var(--ink)"></i>Journal${J.pub ? ' · ' + esc(J.pub) : ''}</div><h2>${esc(J.n)}</h2>
      <div class="bdgs">${J.oa ? '<span class="on">Open access</span>' : '<span>Subscription or hybrid</span>'}${J.doaj ? '<span class="on">In DOAJ</span>' : ''}${J.apc != null ? `<span>APC $${J.apc.toLocaleString('en')}</span>` : ''}${J.issn ? `<span>ISSN ${esc(J.issn)}</span>` : ''}${nrBadge(J.id)}${J.cc ? `<span>${esc(J.cc)}</span>` : ''}</div>
      <div class="metrics">${metricArr('h-index', J.h ?? '–', J.h, DEEP.popS.h, 'journals in ScholarSky')}${metricArr('2-year citations per paper', J.c2, J.c2, DEEP.popS.c2, 'journals in ScholarSky')}</div>
      <div class="kpis"><div><b>${fmt(J.w || 0)}</b><span>Works, all years</span></div><div><b>${fmt(J.ci || 0)}</b><span>Citations</span></div><div><b>${qs.length}</b><span>Subjects ranked</span></div></div>
      ${rtNote(J)}
      ${qs.length ? `<div class="sec"><div class="mono"><span>Atlas quartile by subject (calculated)</span><span>rank</span></div>${qs.map(([s2, q]) => `<button class="er" data-go="s${s2}"><span class="rk"><span class="q q${q[0]}" style="margin:0">Q${q[0]}</span></span><span><b>${esc(D.subs[s2].n)}</b><small>${esc(D.fields[D.subs[s2].f].n)}</small></span><span class="v">${q[1]} / ${q[2]}</span></button>`).join('')}<p class="note"><b>Calculated by the atlas, not an official ranking.</b> The atlas quartile places the journal among the leading journals of each subject in this atlas, ranked by OpenAlex's 2-year citations per paper. Official quartiles come from Scimago (SJR) and Clarivate (JCR) and use different data and methods; use the link below to check the Scimago ranking.</p></div>` : ''}
      ${leadList('S', x)}
      <div class="verify"><a class="pri" href="${esc('https://openalex.org/works?filter=primary_location.source.id:' + J.id)}" target="_blank" rel="noopener"><span>Verify in OpenAlex<small>Every paper and a chart by year, on OpenAlex</small></span>${OUT}</a>${oaLink(J.id, 'Journal page in OpenAlex', 'Profile, works and topics')}${sciLink('S', J.id)}${oagLink('S', J.id)}<a href="https://www.scimagojr.com/journalsearch.php?q=${encodeURIComponent(J.issn ? J.issn.replace('-', '') : J.n)}" target="_blank" rel="noopener"><span>Check the official ranking on Scimago<small>SJR quartile and rank, by ${J.issn ? 'ISSN ' + esc(J.issn) : 'title'}</small></span>${OUT}</a>${J.url ? `<a href="${esc(J.url)}" target="_blank" rel="noopener"><span>Journal website<small>${esc(J.url.replace(/^https?:\/\//, '').slice(0, 40))}</small></span>${OUT}</a>` : ''}</div>`;
  }
  if (k === 'A') {
    const A = DEEP.A[x], L = DEEP.inv.A.get(x) || [], tops = L.filter(e => e[0] === 't'), subs = L.filter(e => e[0] === 's');
    const fieldsOf = [...new Set([...tops.map(e => D.topics[e[1]].f), ...subs.map(e => D.subs[e[1]].f)])].map(f => D.fields[f].n);
    const where = tops.length ? `${tops.length} topic${tops.length > 1 ? 's' : ''}` : `${subs.length} subject${subs.length > 1 ? 's' : ''}`;
    const named = (tops.length ? tops.map(e => D.topics[e[1]].n) : subs.map(e => D.subs[e[1]].n)).slice(0, 3);
    return `<div class="dk mono"><i style="background:var(--ink)"></i>Scholar${A.inst ? ' · ' + esc(A.inst) : ''}${A.cc ? ' · ' + esc(A.cc) : ''}</div><h2>${esc(A.n)}</h2>
      <div class="honour"><span class="mono">Recognised in ScholarSky</span><p>${(tops.length || subs.length) === 1 ? `Among the most active scholars in <em>${esc(named[0])}</em>, 2015–2025.` : `Among the most active scholars in <b>${where}</b> of the humanities and social sciences, 2015–2025, including ${named.map(n => '<em>' + esc(n) + '</em>').join(', ')}.`}</p>
        ${fieldsOf.length > 1 ? `<p class="bridge">A bridge between ${fieldsOf.slice(0, -1).map(esc).join(', ')} and ${esc(fieldsOf.at(-1))}.</p>` : ''}
        <div class="hacts"><button class="btn pri" data-constellation="${x}">See their map</button><button class="btn" data-scholarcard="${x}">Download their card</button></div></div>
      <div class="kpis"><div><b>${fmt(A.w || 0)}</b><span>Works</span></div><div><b>${fmt(A.ci || 0)}</b><span>Citations</span></div><div><b>${A.h ?? '–'}</b><span>h-index</span></div></div>
      ${leadList('A', x).replace(/Leading in these/g, 'Most active in these').replace(/rank · share/g, 'their papers')}
      <div class="claim"><b>Is this you?</b> This profile comes from OpenAlex, which matches papers to people automatically. You can claim and correct it on OpenAlex, and ScholarSky picks up the change at its next data update. To be left out of ScholarSky, write to <a href="mailto:help@curios-stuff.org">help@curios-stuff.org</a>.</div>
      <p class="note">Counts are papers ${yrs} with this person among the authors, as recorded by OpenAlex. They show where a scholar is active, not the quality or worth of their work.</p>
      <div class="verify">${oaLink(A.id, 'Claim or correct this profile on OpenAlex', 'The author page, with works and affiliations')}${A.orcid ? `<a href="https://orcid.org/${esc(A.orcid)}" target="_blank" rel="noopener"><span>ORCID<small>${esc(A.orcid)}</small></span>${OUT}</a>` : ''}<a href="${esc('https://openalex.org/works?filter=authorships.author.id:' + A.id)}" target="_blank" rel="noopener"><span>Verify in OpenAlex<small>Every paper and a chart by year, on OpenAlex</small></span>${OUT}</a>${sciLink('A', A.id)}</div>`;
  }
  if (k === 'I') {
    const I = DEEP.I[x];
    return `<div class="dk mono"><i style="background:var(--ink)"></i>Institution${I.cc ? ' · ' + esc(I.cc) : ''}${I.ty ? ' · ' + esc(I.ty) : ''}</div><h2>${esc(I.n)}</h2>
      <div class="kpis"><div><b>${fmt(I.w || 0)}</b><span>Works, all fields</span></div><div><b>${fmt(I.ci || 0)}</b><span>Citations</span></div><div><b>${I.h ?? '–'}</b><span>h-index</span></div></div>
      ${leadList('I', x)}
      <div class="verify"><a class="pri" href="${esc('https://openalex.org/works?filter=authorships.institutions.id:' + I.id)}" target="_blank" rel="noopener"><span>Verify in OpenAlex<small>Every paper and a chart by year, on OpenAlex</small></span>${OUT}</a>${oaLink(I.id, 'Institution page in OpenAlex', 'Output, people and topics')}${rorLink(I.id)}${oagLink('I', I.id)}</div>`;
  }
  if (k === 'P') {
    const Pb = DEEP.P[x], js = DEEP.S.map((J, j) => [J, j]).filter(([J]) => J.pub === Pb.n).sort((a, b) => (b[0].h || 0) - (a[0].h || 0)).slice(0, 12);
    const L = DEEP.inv.P.get(x) || [];
    return `<div class="dk mono"><i style="background:var(--ink)"></i>Publisher</div><h2>${esc(Pb.n)}</h2>
      <div class="kpis"><div><b>${fmt(DEEP.pubTot[x] || 0)}</b><span>Papers in its top-10 subjects</span></div><div><b>${L.filter(e => e[0] === 's').length}</b><span>Subjects in top 10</span></div><div><b>${L.filter(e => e[0] === 't').length}</b><span>Topics in top 10</span></div></div>
      ${js.length ? `<div class="sec"><div class="mono"><span>Its journals in ScholarSky</span><span>h-index</span></div>${js.map(([J, j]) => `<button class="er" data-ent="S:${j}"><span class="rk"></span><span><b>${esc(J.n)}</b><small>${J.oa ? 'Open access · ' : ''}${fmt(J.w || 0)} works</small></span><span class="v">${J.h ?? '–'}</span></button>`).join('')}</div>` : ''}
      ${leadList('P', x)}
      ${DEEP.cover >= LENS_GATE ? `<button class="ghost" data-pubcut="${x}">Colour the map by ${esc(Pb.n)}'s share</button>` : ''}
      <div class="verify">${oaLink(Pb.id, 'Publisher page in OpenAlex', 'Sources and output')}</div>`;
  }
  return '';
}
function metricArr(label, shown, v, arr, noun, mf = fmt) {
  const r = rankOf(arr, v); if (r == null) return `<div class="m"><div class="mh"><span>${label}</span><b>${shown}</b></div></div>`;
  const p = Math.round(r * 100);
  return `<div class="m"><div class="mh"><span>${label}</span><b>${shown}</b></div><div class="mt" role="img" aria-label="Higher than ${p}% of ${noun}"><u style="width:${p}%"></u><s style="left:50%"></s><i style="left:${p}%"></i></div><div class="mf"><span>${p >= 50 ? 'Top ' + Math.max(1, 100 - p) + '% of ' + arr.length.toLocaleString('en') + ' ' + noun : 'Compared with ' + arr.length.toLocaleString('en') + ' ' + noun}</span><span>median ${mf(arr[arr.length >> 1])}</span></div></div>`;
}
function openEntity(k, x, push = true) {
  const go = () => {
    const e = { kind: 'ent', k, x, label: KNAME[k] + ': ' + (k === 'P' ? DEEP.P[x].n : k === 'S' ? DEEP.S[x].n : k === 'A' ? DEEP.A[x].n : DEEP.I[x].n) };
    if (push) navStack.push(e);
    $('#infobody').innerHTML = crumb() + entityHTML(k, x); $('#infotitle').textContent = KNAME[k]; showWin('info'); $('#infobody').scrollTop = 0;
    cardNd = null; const lv = $('#cardlive'); if (lv) lv.textContent = e.label + ' opened';
  };
  if (DEEP) go(); else loadDeep().then(go);
}
function goBack() {
  navStack.pop(); const e = navStack[navStack.length - 1]; if (!e) return;
  if (e.kind === 'ent') return openEntity(e.k, e.x, false);
  if (e.kind === 'list') return listView();
  const L = active, i = L.byKey.get(e.key);
  if (i != null && (!e.view || e.view === S.view)) return details(L.nodes[i], true);
  // the card was opened in another view (or is a keyword not drawn on the map): switch back, keep the trail
  const keep = navStack.slice();
  if (e.key[0] === 'k' && !layers.keywords.byKey.has(e.key)) lightKeyword(+e.key.slice(1)); else goKey(e.key, e.view);
  navStack = keep; const c = $('#infobody .crumb'); if (c) c.outerHTML = crumb(); else if (navStack.length > 1) $('#infobody').insertAdjacentHTML('afterbegin', crumb());
}
// lenses: one more OpenAlex measure as a share of papers
let CUTS = null, cutsP = null, LENS_GATE = .9, pubOpts = [];
const LENS = { cc: 'Author from', ne: 'Not in English', bk: 'Books and chapters', top: 'Top 10% cited', sdg: 'UN goal', pub: 'Publisher', gs: 'Global South institution', intl: 'International collaboration', ind: 'Industry author', gov: 'Government author', dia: 'Diamond open access', solo: 'Single-author', team: 'Authors per paper', top1: 'Top 1% cited' };
function loadCuts() { if (!cutsP) cutsP = fetch(BASE + 'cuts.json').then(r => r.json()).then(d => { CUTS = d; gateLens(); return d; }).catch(e => { cutsP = null; }); return cutsP; }
function gateLens() {
  if (!CUTS) return; const ok = CUTS.cover >= LENS_GATE || S.view === 'universe' && LENS_GATE <= 0;
  $('#lenswrap').hidden = !(CUTS.cover >= LENS_GATE) || !(lensOpen || S.color === 'lens') || S.view === 'keywords'; // lenses measure topics and subjects, not keywords
  $('#lenspub').disabled = !(DEEP && DEEP.cover >= LENS_GATE);
}
function enablePubCut() { pubOpts = DEEP.P.map((P, i) => [P, i, DEEP.pubTot[i] || 0]).filter(x => x[2] > 0).sort((a, b) => b[2] - a[2]).slice(0, 40); gateLens(); }
function lensValues(k) {
  if (k === 'cc') { const tot = {}; for (const o of Object.values(CUTS.g.s)) for (const [c, v] of Object.entries(o.cc)) tot[c] = (tot[c] || 0) + v * (o.aff || o.n);
    const top = Object.entries(tot).sort((a, b) => b[1] - a[1]).map(x => x[0]); const first = ['IN', ...top.filter(c => c !== 'IN')].filter(c => CUTS.cn[c]);
    return first.slice(0, 80).map(c => [c, CUTS.cn[c]]); }
  if (k === 'sdg') return Object.entries(CUTS.sdg).sort((a, b) => +a[0] - +b[0]).map(([id, n]) => [id, id + '. ' + n]);
  if (k === 'pub') return pubOpts.map(([P, i]) => [String(i), P.n]);
  return null;
}
function setLens(k, v) {
  S.lensKeep = null; if (k && !LENS[k]) k = null; // unknown lens (old or edited link): ignore it
  if (!k) { S.lens = null; if (S.color === 'lens') S.color = 'field'; $('#lens').value = ''; $('#lensvw').hidden = true; $('#lensnote').textContent = ''; syncUI(); refresh(); return; }
  const need = k === 'pub' ? (DEEP ? Promise.resolve() : loadDeep()) : loadCuts();
  need.then(() => {
    let vals = lensValues(k);
    // a publisher outside the 40 largest (from its card or a link) gets its own option: never swap in another publisher
    if (vals && k === 'pub' && v != null && v !== '' && DEEP.P[+v] && !vals.some(x => x[0] === String(+v))) { v = String(+v); vals = [[v, DEEP.P[+v].n], ...vals]; }
    // a value that does not exist (edited or out-of-date link): turn the lens off rather than show something else
    if (vals && v != null && !vals.some(x => x[0] === String(v))) return setLens(null);
    $('#lens').value = k;
    if (vals) { $('#lensvw').hidden = false; $('#lensv').innerHTML = vals.map(([a, b]) => `<option value="${esc(a)}">${esc(b)}</option>`).join(''); if (v == null) v = vals[0][0]; $('#lensv').value = v; } else { $('#lensvw').hidden = true; v = null; }
    S.lens = { k, v }; S.color = 'lens'; if (S.view === 'keywords') setView('topics');
    $('#lensnote').textContent = { cc: 'Share of papers with at least one author based in that country.', ne: 'Share of papers whose language OpenAlex records as other than English.', bk: 'Share of papers that are books or book chapters.', top: 'Share of papers in the top 10% most cited for their field and year (OpenAlex normalised percentile).', sdg: 'Share of papers OpenAlex links to this goal with its automatic classifier.', pub: "Share of papers in venues from this publisher.", gs: 'Share of papers (with a known affiliation) that have at least one author at an institution OpenAlex classes as Global South.', intl: 'Share of papers (with a known affiliation) whose authors are based in two or more countries.', ind: 'Share of papers (with a known affiliation) with at least one author at a company.', gov: 'Share of papers (with a known affiliation) with at least one author at a government body.', dia: 'Share of papers that are diamond open access: free to read and free to publish.', solo: 'Share of papers with a single author.', team: 'Average number of authors per paper (capped at 40).', top1: 'Share of papers in the top 1% most cited for their field and year.' }[k] + ' Grey: no data.';
    syncUI(); refresh();
  });
}
function lensLabel() { if (!S.lens) return ''; const { k, v } = S.lens; return k === 'cc' ? 'author from ' + (CUTS.cn[v] || v) : k === 'sdg' ? 'UN goal ' + v : k === 'pub' ? (DEEP.P[+v] || {}).n : LENS[k]; }
function lensVal(nd) {
  if (!S.lens) return null; const kind = nd.type === 'topic' ? 't' : nd.type === 'sub' ? 's' : null; if (!kind) return null;
  const { k, v } = S.lens;
  if (k === 'pub') { if (!DEEP) return null; const o = DEEP.g[kind][nd.i]; if (!o) return null; const e = o.p.find(([x]) => x === +v); return e ? e[1] / Math.max(1, o.n) : 0; }
  if (!CUTS) return null; const o = CUTS.g[kind][nd.i]; if (!o) return null;
  return k === 'cc' ? (o.cc[v] || 0) : k === 'sdg' ? (o.sdg[v] || 0) : (o[k] ?? null);
}


// ---------------- share links: the whole view in a short hash (#v=...)
const SV = ['universe', 'topics', 'keywords'], SCOL = ['field', 'subject', 'growth', 'cites', 'oa', 'size', 'lens'], SZB = ['year', 'total', 'even'], STR = ['all', 'up', 'down', 'new'];
function encodeView() {
  const p = camera.position, t = controls.target;
  const a = [1, SV.indexOf(S.view), SCOL.indexOf(S.color), S.field === 'ssh' ? -1 : +S.field, S.subj === 'all' ? -1 : +S.subj, STR.indexOf(S.trend), S.count, S.year - 2000, SZB.indexOf(S.sizeby), Object.keys(THEMES).indexOf(S.theme), Object.keys(PALS).indexOf(S.pal), ...[p.x, p.y, p.z, t.x, t.y, t.z].map(Math.round)];
  let h = 'v=' + a.join('.');
  if (S.sel) h += '&s=' + S.sel;
  if (S.color === 'lens' && S.lens) h += '&l=' + S.lens.k + (S.lens.v != null ? '~' + encodeURIComponent(S.lens.v) : '');
  if (S.sel && dtab !== 'overview' && layeredKey(S.sel)) h += '&t=' + dtab;
  if (factOn()) h += '&f=' + curFact;
  const top = navStack.at(-1); if (top && top.kind === 'ent' && DEEP) h += '&e=' + (top.k === 'P' ? DEEP.P : top.k === 'S' ? DEEP.S : top.k === 'A' ? DEEP.A : DEEP.I)[top.x].id;
  // a highlight without a selection (keyword's topics, a scholar's map) keeps where it came from
  if (!S.sel && S.hl && S.hlFrom && S.hlFrom.set === S.hl) h += S.hlFrom.kw != null ? '&hk=' + encodeURIComponent(S.hlFrom.kw) : '&ha=' + encodeURIComponent(S.hlFrom.a);
  // stable OpenAlex ids next to the array indices, so links survive a data rebuild that renumbers things
  if (S.field !== 'ssh') h += '&fid=' + encodeURIComponent(D.fields[+S.field].id);
  if (S.subj !== 'all') h += '&sid=' + encodeURIComponent(D.subs[+S.subj].id);
  if (S.sel) { const o = idOfKey(S.sel); if (o) h += '&oid=' + encodeURIComponent(o); }
  return h;
}
const KARR = () => ({ t: D.topics, s: D.subs, f: D.fields, d: D.domains, k: D.kws });
function idOfKey(key) { const arr = KARR()[key[0]], o = arr && arr[+key.slice(1)]; return o && o.id != null ? key[0] + o.id : null; }
function keyOfId(oid) { const arr = KARR()[oid[0]], id = oid.slice(1); if (!arr) return null; const i = arr.findIndex(x => String(x.id) === id); return i >= 0 ? oid[0] + i : null; }
function layeredKey(key) { return key[0] === 't' || (key[0] === 's' && D.subs[+key.slice(1)] && SSHset.has(D.subs[+key.slice(1)].f)); }
function shareURL() { return location.href.split('#')[0] + '#' + encodeView(); }
// every part of a link is checked: a part that does not fit this data is ignored, and a broken link never stops the atlas loading
function applyHash() {
  try { return applyHashV(); } catch (err) {
    console.warn('ScholarSky: share link ignored', err);
    try { S.view = 'topics'; S.color = 'field'; resetFilters(); S.year = 2025; S.sizeby = 'year'; S.sel = null; S.hl = null; for (const k in layers) layers[k].opT = k === 'topics' ? 1 : 0; active = layers.topics; syncUI(); refresh(); kwPanel(); } catch (e) {}
    return false;
  }
}
function applyHashV() {
  const h = new URLSearchParams(location.hash.slice(1)); const v = h.get('v'); if (!v) return false;
  const a = v.split('.').map(Number); if (a[0] !== 1 || a.length < 17) return false;
  const nat = x => Number.isInteger(x) && x >= 0, byId = (arr, id) => arr.findIndex(x => String(x.id) === id);
  S.view = SV[a[1]] || 'topics'; S.color = SCOL[a[2]] || 'field';
  const fid = h.get('fid'), sid = h.get('sid');
  let f = fid != null ? byId(D.fields, fid) : nat(a[3]) ? a[3] : -1; if (!SSHset.has(f)) f = -1;
  let s = sid != null ? byId(D.subs, sid) : nat(a[4]) ? a[4] : -1;
  if (!(s >= 0 && D.subs[s] && (f < 0 ? SSHset.has(D.subs[s].f) : D.subs[s].f === f) && D.topics.some(t => t.s === s))) s = -1;
  S.field = f < 0 ? 'ssh' : String(f); S.subj = s < 0 ? 'all' : String(s);
  S.trend = STR[a[5]] || 'all'; S.count = [0, 50, 300].includes(a[6]) ? a[6] : 0; S.year = Number.isFinite(a[7]) ? Math.min(2025, Math.max(2000, 2000 + Math.round(a[7]))) : 2025; S.sizeby = SZB[a[8]] || 'year';
  const th = Object.keys(THEMES)[a[9]], pl = Object.keys(PALS)[a[10]]; if (th) { S.theme = th; $$('#themes button').forEach(x => x.setAttribute('aria-pressed', x.dataset.th === th)); } if (pl) S.pal = pl;
  let lens = h.get('l'); if (lens && !LENS[lens.split('~')[0]]) lens = null; if (S.color === 'lens' && !lens) S.color = 'field';
  for (const k in layers) layers[k].opT = k === S.view ? 1 : 0; active = layers[S.view]; layers[S.view].opT = 1;
  applyTheme(); syncUI(); refresh(); kwPanel();
  // camera: six finite numbers, target kept near the map, distance within the zoom limits; otherwise frame the map
  const cam = a.slice(11, 17); let camOk = cam.every(Number.isFinite);
  if (camOk) {
    const cl = x => Math.max(-8000, Math.min(8000, x)); camera.position.set(...cam.slice(0, 3).map(cl)); controls.target.set(...cam.slice(3).map(cl));
    const off = camera.position.clone().sub(controls.target), d = off.length();
    if (!(d > 1e-3)) camOk = false; else if (d < controls.minDistance || d > controls.maxDistance) camera.position.copy(controls.target).add(off.multiplyScalar(Math.max(controls.minDistance, Math.min(controls.maxDistance, d)) / d));
    fly = null; controls.update();
  }
  if (!camOk) frame(active, 0);
  if (lens) { const [k, lv] = lens.split('~'); selTab($('#t-colour')); setLens(k, lv != null ? decodeURIComponent(lv) : null); }
  const oid = h.get('oid'); let sel = h.get('s'); if (oid) { const k2 = keyOfId(oid); if (k2) sel = k2; }
  if (sel && active.byKey.has(sel)) {
    const t = h.get('t'); if (t && DT.some(x => x[0] === t)) dtab = t;
    select(sel, false);
  } else {
    const hk = h.get('hk'); if (hk != null) { const ki = byId(D.kws, hk); if (ki >= 0) lightKeyword(ki, true); }
  }
  const fi = h.get('f'); if (fi != null && D.facts[+fi]) { preSurprise = null; factCard(+fi); }
  const e = h.get('e'), ha = h.get('ha'), eOk = e && /^[SAIP][A-Za-z0-9]+$/.test(e);
  if (eOk || (ha && !S.sel)) loadDeep().then(() => {
    if (ha && !S.sel) { const x = DEEP.A.findIndex(z => z.id === ha); if (x >= 0) lightScholar(x, true); }
    if (eOk) { const k = e[0], arr = k === 'P' ? DEEP.P : k === 'S' ? DEEP.S : k === 'A' ? DEEP.A : DEEP.I, x = arr.findIndex(z => z.id === e); if (x >= 0) openEntity(k, x); }
  }).catch(() => {});
  return true;
}
addEventListener('hashchange', () => {
  if (location.hash.startsWith('#v=')) return applyHash();
  // short links ('#s=t123') also work when the atlas is already open, not only on a fresh load
  const k = (location.hash.match(/^#s=([tsk]\d+)$/) || [])[1];
  if (k && (layers.topics.byKey.has(k) || layers.universe?.byKey.has(k) || layers.keywords?.byKey.has(k))) goKey(k);
});
function openShare() {
  hideWelcome(); const pop = $('#sharepop'), r = $('#bshare').getBoundingClientRect();
  $('#sharelink').value = shareURL(); $('#sharemsg').textContent = 'The link keeps the view, zoom, camera angle, colours, filters, year and selection. Images are drawn at the zoom you see.';
  $('#nativeshare').hidden = !navigator.share;
  shareFill();
  pop.classList.add('open');
  if (mobile()) { pop.style.left = '8px'; pop.style.right = '8px'; pop.style.width = 'auto'; pop.style.top = 'auto'; pop.style.bottom = '140px'; }
  else { pop.style.left = Math.max(8, Math.min(innerWidth - 348, r.right - 340)) + 'px'; pop.style.top = (r.bottom + 10) + 'px'; }
  $('#copylink').focus(); sharePreview();
}
function closeShare() { $('#sharepop').classList.remove('open'); }

// ---------------- 4K image export with credit strip and PNG metadata
function crc32(buf) { let c, crc = 0xffffffff; for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; } return (crc ^ 0xffffffff) >>> 0; }
async function withText(blob, meta) {
  const src = new Uint8Array(await blob.arrayBuffer()), enc = new TextEncoder(), parts = [src.slice(0, src.length - 12)];
  for (const [k, v] of Object.entries(meta)) {
    const data = enc.encode(k + '\0' + v.replace(/\u00a0/g, ' ').replace(/·/g, '|').replace(/[\u2013\u2014]/g, '-').replace(/[^\x20-\x7e]/g, '')), chunk = new Uint8Array(12 + data.length), dv = new DataView(chunk.buffer);
    dv.setUint32(0, data.length); chunk.set(enc.encode('tEXt'), 4); chunk.set(data, 8); dv.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length))); parts.push(chunk);
  }
  parts.push(src.slice(src.length - 12)); return new Blob(parts, { type: 'image/png' });
}
function loadImg(url) { return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; }); }
async function exportPNG(W, H, opts = {}) {
  const msg = opts.preview ? { textContent: '' } : $('#sharemsg'); msg.textContent = 'Drawing ' + W + ' × ' + H + '…'; const note = t => { msg.textContent = t; const s = $('#infobody .honour .hmsg'); if (s) s.textContent = t; };
  await document.fonts.ready; await new Promise(r => setTimeout(r, 30));
  const dark = isDark(), cs = getComputedStyle(document.documentElement), col = k => cs.getPropertyValue(k).trim();
  const strip = Math.round(Math.min(W, H) * .085); H -= strip; const k = H / innerHeight, pr = renderer.getPixelRatio();
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); camera.aspect = W / H; camera.clearViewOffset(); camera.updateProjectionMatrix();
  uni.uScale.value = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  const camSave = opts.frame === 'sel' ? frameSelFor(W, H) : null;
  const ringV = ring.visible; ring.visible = !!S.sel; renderer.render(scene, camera);
  const c = document.createElement('canvas'); c.width = W; c.height = H + strip; const x = c.getContext('2d');
  const shift = opts.hero ? Math.round(H * .3) : 0; if (shift) { x.fillStyle = getComputedStyle(document.body).backgroundColor; x.fillRect(0, 0, W, H); x.drawImage(renderer.domElement, 0, 0, W, H - shift, 0, shift, W, H - shift); } else x.drawImage(renderer.domElement, 0, 0);
  if (shift && S.hl) { const ic = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#eef0f4'; x.strokeStyle = ic; for (const q of S.hl) { const i = active.byKey.get(q); if (i == null) continue; v3.set(...active.nodes[i].p).project(camera); if (v3.z > 1) continue; const px = (v3.x + 1) / 2 * W, py = (1 - v3.y) / 2 * H + shift; if (py < shift) continue; const rr = 30 * (W / 2160); x.globalAlpha = .9; x.lineWidth = 3 * (W / 2160); x.beginPath(); x.arc(px, py, rr, 0, 7); x.stroke(); x.globalAlpha = .25; x.lineWidth = 1.5 * (W / 2160); x.beginPath(); x.arc(px, py, rr * 1.9, 0, 7); x.stroke(); } x.globalAlpha = 1; }
  // labels, same rules as on screen
  const L = active, placed = [], pool = S.hl ? [...S.hl].map(q => L.byKey.get(q)).filter(i => i != null).sort((a, b) => L.tgt.size[b] - L.tgt.size[a]).slice(0, 40) : labelSet;
  const pri = [S.sel].filter(q => q && L.byKey.has(q)).map(q => L.byKey.get(q)); let n = 0;
  x.textAlign = 'center'; x.textBaseline = 'bottom'; x.lineJoin = 'round';
  if (S.labels) for (const i of [...new Set([...pri, ...pool])]) {
    const nd = L.nodes[i], isPri = pri.includes(i); if (L.cur.alpha[i] < .3 && !isPri) continue;
    v3.set(...nd.p).project(camera); if (v3.z > 1) continue; const px = (v3.x + 1) / 2 * W, py = (1 - v3.y) / 2 * H + shift;
    const big = nd.type === 'domain' || nd.type === 'field', name = big ? nd.name.toUpperCase() : nd.name;
    x.font = isPri ? `400 ${17 * k}px Newsreader` : big ? `600 ${10.5 * k}px 'JetBrains Mono'` : `500 ${11.5 * k}px 'Plus Jakarta Sans'`;
    const w = x.measureText(name).width + (big ? name.length * 1.6 * k : 0), hgt = (isPri ? 19 : 15) * k;
    const r = { l: px - w / 2, r: px + w / 2, t: py - hgt - 7 * k, b: py - 4 * k };
    if (r.l < 4 || r.r > W - 4 || py < 10 || py > H) continue;
    if (!isPri && placed.some(q => r.l < q.r && r.r > q.l && r.t < q.b && r.b > q.t)) continue; placed.push(r);
    if (big) x.letterSpacing = (1.6 * k) + 'px'; else x.letterSpacing = '0px';
    x.lineWidth = 4 * k; x.strokeStyle = col('--bg') || (dark ? '#07080c' : '#f3f1ec'); x.fillStyle = col('--ink') || (dark ? '#eef0f4' : '#15161a');
    const oy = (isPri ? 30 : 7) * k; x.strokeText(name, px, py - oy); x.fillText(name, px, py - oy);
    if (++n >= 40) break;
  }
  x.letterSpacing = '0px';
  if (camSave) { camera.position.copy(camSave[0]); controls.target.copy(camSave[1]); camera.updateMatrixWorld(); }
  ring.visible = ringV; renderer.setPixelRatio(pr); resize();
  // credit strip: logo, title, view, key, date, licence, link
  const ink = col('--ink') || '#eef0f4', dim = col('--dim') || '#9aa1ad', bg = col('--bg') || '#07080c', u = strip / 100;
  x.fillStyle = bg; x.fillRect(0, H, W, strip); x.fillStyle = dim; x.globalAlpha = .35; x.fillRect(0, H, W, Math.max(1, u * .6)); x.globalAlpha = 1;
  const pad = 42 * u; let lx = pad;
  try { const im = await loadImg(BRAND + 'logo-lockup-' + (dark ? 'white' : 'black') + '.svg'); const lh = 26 * u, lw = lh * im.width / im.height; x.drawImage(im, lx, H + (strip - lh) / 2, lw, lh); lx += lw + 34 * u; } catch (e) { x.font = `600 ${20 * u}px 'JetBrains Mono'`; x.fillStyle = ink; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText('curios-stuff.org', lx, H + strip / 2); lx += x.measureText('curios-stuff.org').width + 34 * u; }
  x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  const wide = W / H > 1.4;
  x.fillStyle = ink; x.font = `400 ${27 * u}px Newsreader`; x.fillText('ScholarSky', lx, H + strip * .46); if (wide) { const tw = x.measureText('ScholarSky ').width; x.font = `italic 400 ${20 * u}px Newsreader`; x.fillStyle = dim; x.fillText('a global atlas for the humanities and social sciences', lx + tw, H + strip * .46); }
  x.fillStyle = dim; x.font = `500 ${14 * u}px 'JetBrains Mono'`; x.letterSpacing = (1.2 * u) + 'px';
  const stateTxt = opts.caption || [...$('#state').querySelectorAll('span')].map(e => e.textContent.trim()).join('  ·  ').toUpperCase();
  x.fillText(wide && !opts.hero ? stateTxt : 'A GLOBAL ATLAS FOR THE HUMANITIES AND SOCIAL SCIENCES', lx, H + strip * .74); x.letterSpacing = '0px';
  x.textAlign = 'right'; x.font = `500 ${14 * u}px 'JetBrains Mono'`; x.fillStyle = dim; x.letterSpacing = (1.2 * u) + 'px';
  if (!wide) { x.font = `500 ${11.5 * u}px 'JetBrains Mono'`; x.letterSpacing = (0.8 * u) + 'px'; }
  x.fillText(('Data: OpenAlex (CC0), ' + D.meta.built).toUpperCase(), W - pad, H + strip * .46);
  x.fillText('CC BY-ND 4.0  ·  CURIOS-STUFF.ORG', W - pad, H + strip * .74); x.letterSpacing = '0px';
  if (opts.hero) {
    const hh = opts.hero, z = W / 2160, m = 132 * z, maxW = W - 2 * m, rgb = (getComputedStyle(document.body).backgroundColor.match(/\d+/g) || [7, 8, 12]).slice(0, 3).join(',');
    const lay = draw => {
      let y = m + 20 * z; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      const T = (t, font, col, xx, yy, ls = 0, al = 'left') => { if (!draw) return; x.font = font; x.fillStyle = col; x.letterSpacing = ls + 'px'; x.textAlign = al; x.fillText(t, xx, yy); x.letterSpacing = '0px'; x.textAlign = 'left'; };
      const wrap = (t, font, lh, col) => { x.font = font; const words = t.split(' '); let line = ''; for (const w of words) { const tst = line ? line + ' ' + w : w; if (x.measureText(tst).width > maxW && line) { y += lh; T(line, font, col, m, y); line = w; } else line = tst; } if (line) { y += lh; T(line, font, col, m, y); } };
      const hair = () => { if (draw) { x.fillStyle = dim; x.globalAlpha = .3; x.fillRect(m, y, maxW, Math.max(1, 2 * z)); x.globalAlpha = 1; } };
      if (draw) { x.fillStyle = ink; x.beginPath(); x.arc(m + 9 * z, y - 10 * z, 9 * z, 0, 7); x.fill(); }
      T('RECOGNISED IN SCHOLARSKY', `500 ${28 * z}px 'JetBrains Mono'`, dim, m + 36 * z, y, 5 * z);
      y += 150 * z; let fs = 140 * z; x.font = `400 ${fs}px Newsreader`; while (x.measureText(hh.name).width > maxW && fs > 50 * z) { fs -= 4 * z; x.font = `400 ${fs}px Newsreader`; } T(hh.name, `400 ${fs}px Newsreader`, ink, m - 4 * z, y);
      if (hh.inst) { y += 70 * z; T(hh.inst, `500 ${38 * z}px 'Plus Jakarta Sans'`, dim, m, y); }
      y += 36 * z; wrap(hh.line, `italic 400 ${54 * z}px Newsreader`, 70 * z, ink);
      if (hh.bridge) { y += 8 * z; wrap(hh.bridge, `400 ${36 * z}px 'Plus Jakarta Sans'`, 50 * z, dim); }
      y += 64 * z; hair();
      const cw = maxW / hh.stats.length; y += 112 * z;
      hh.stats.forEach(([v, l], j) => { T(String(v), `500 ${84 * z}px 'JetBrains Mono'`, ink, m + j * cw, y); T(l.toUpperCase(), `500 ${26 * z}px 'JetBrains Mono'`, dim, m + j * cw, y + 52 * z, 4 * z); });
      y += 108 * z; hair();
      if (hh.topics.length) {
        y += 76 * z; T(hh.tl, `500 ${26 * z}px 'JetBrains Mono'`, dim, m, y, 4 * z); T('THEIR PAPERS', `500 ${26 * z}px 'JetBrains Mono'`, dim, m + maxW, y, 4 * z, 'right');
        for (const t of hh.topics) { y += 72 * z; if (draw) { x.fillStyle = t.c; x.beginPath(); x.arc(m + 11 * z, y - 13 * z, 11 * z, 0, 7); x.fill(); }
          let nm = t.n; x.font = `500 ${40 * z}px 'Plus Jakarta Sans'`; while (x.measureText(nm).width > maxW - 260 * z && nm.length > 8) nm = nm.slice(0, -2).trimEnd() + '…';
          T(nm, `500 ${40 * z}px 'Plus Jakarta Sans'`, ink, m + 44 * z, y); T(fmt(t.p), `500 ${38 * z}px 'JetBrains Mono'`, dim, m + maxW, y, 0, 'right'); }
        if (hh.more) { y += 60 * z; T(hh.more, `italic 400 ${34 * z}px Newsreader`, dim, m + 44 * z, y); }
      }
      return y;
    };
    const yEnd = lay(false) + 40 * z;
    const g = x.createLinearGradient(0, 0, 0, Math.min(H, yEnd + 320 * z)); g.addColorStop(0, `rgba(${rgb},.97)`); g.addColorStop(Math.min(.95, yEnd / (yEnd + 320 * z)), `rgba(${rgb},.9)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, W, Math.min(H, yEnd + 320 * z));
    lay(true);
  } else {
  // colour key, drawn top-left on the image
  const keyItems = []; if (S.color === 'field') [...SSHset].sort((a, b) => a - b).forEach(f => keyItems.push([toHex(colourOf({ type: 'field', f, i: f })), D.fields[f].n]));
  x.textAlign = 'left'; x.textBaseline = 'middle'; let ky = 40 * k;
  if (opts.headline) ky = drawHeadline(x, opts.headline, W, k, ink, bg);
  x.font = `600 ${10 * k}px 'JetBrains Mono'`; x.fillStyle = dim; x.letterSpacing = (1.4 * k) + 'px'; x.fillText($('#keyh').textContent.toUpperCase(), 32 * k, ky); x.letterSpacing = '0px'; ky += 20 * k;
  if (keyItems.length) { x.font = `500 ${12 * k}px 'Plus Jakarta Sans'`; for (const [cc, nm] of keyItems) { x.fillStyle = cc; x.beginPath(); x.arc(36 * k, ky, 4.5 * k, 0, 7); x.fill(); x.fillStyle = ink; x.fillText(nm, 48 * k, ky); ky += 19 * k; } }
  else { const P = ramps(), stops = S.color === 'growth' ? P.div : S.color === 'subject' ? null : P.seq; if (stops) { const g = x.createLinearGradient(32 * k, 0, 212 * k, 0); for (let j = 0; j <= 8; j++) g.addColorStop(j / 8, toHex(rampN(stops, j / 8))); x.fillStyle = g; x.fillRect(32 * k, ky - 4 * k, 180 * k, 8 * k); const ends = [...$('#legend').querySelectorAll('.ends span')].map(e => e.textContent); x.font = `500 ${10 * k}px 'JetBrains Mono'`; x.fillStyle = dim; if (ends[0]) x.fillText(ends[0], 32 * k, ky + 18 * k); x.textAlign = 'right'; if (ends[1]) x.fillText(ends[1], 212 * k, ky + 18 * k); x.textAlign = 'left'; } }
  }
  if (opts.preview) return c.toDataURL('image/jpeg', .82);
  const blob0 = await new Promise(r => c.toBlob(r, 'image/png'));
  const blob = await withText(blob0, { Title: 'ScholarSky: a global atlas for the humanities and social sciences', Author: 'curios-stuff.org (Sougat Chakraborty)', Description: (opts.headline ? opts.headline + ' | ' : '') + stateTxt, Copyright: 'Image CC BY-ND 4.0, curios-stuff.org. Data: OpenAlex (CC0), retrieved ' + D.meta.built + '.', Source: shareURL(), 'Creation Time': new Date().toISOString(), Software: 'ScholarSky 3.1' });
  const a = document.createElement('a'), url = URL.createObjectURL(blob);
  a.href = url; a.download = opts.file || exportName(W, H + strip); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 20000);
  note('Saved ' + a.download + ' (' + (blob.size / 1048576).toFixed(1) + ' MB).');
  return blob.size;
}

// ---------------- views
function resetFilters() { S.field = 'ssh'; S.subj = 'all'; S.trend = 'all'; S.count = 0; }
function syncUI() {
  $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === S.view)); moveInd();
  const press = (sel, attr, v) => $$(sel + ' button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr]) === String(v)));
  press('#colorby', 'c', S.color); press('#trend', 't', S.trend); press('#count', 'n', S.count); press('#sizeby', 'z', S.sizeby);
  $$('#pals button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === S.pal));
  $('#field').value = S.field; subjOptions();
  // Keywords start in 2010: remember an earlier year and give it back on leaving Keywords, unless it was changed there
  $('#year').min = S.view === 'keywords' ? 2010 : 2000; if (S.year < +$('#year').min) { S.yearKeep = S.year; S.year = +$('#year').min; } else if (S.view !== 'keywords' && S.yearKeep != null) { if (S.year === 2010) S.year = S.yearKeep; S.yearKeep = null; }
  yearUI(); ticks();
  const off = S.view === 'universe'; ['#field', '#subj'].forEach(s => $(s).disabled = off); $$('#trend button,#count button').forEach(b => b.disabled = off);
  ctlSync();
}
function moveInd() { const b = $('.tabs button[aria-pressed=true]'), ind = $('.tabs .ind'); if (!b || !ind) return; ind.style.width = b.offsetWidth + 'px'; ind.style.transform = `translateX(${b.offsetLeft}px)`; }
function moveTabInd() { const b = $('.ptabs button[aria-selected=true]'), ind = $('.ptabs .ind'); if (!b || !ind || !b.offsetWidth) return; ind.style.width = (b.offsetWidth - 24) + 'px'; ind.style.transform = `translateX(${b.offsetLeft + 12}px)`; }
function yearUI() { const y = $('#year'); y.value = S.year; $('#yearval').textContent = S.year; if ($('#railtxt')) railTxt(); y.style.setProperty('--p', ((S.year - +y.min) / (+y.max - +y.min) * 100) + '%'); }
function ticks() { const mn = +$('#year').min, mx = +$('#year').max, list = []; for (let y = mn; y <= mx; y += 5) list.push(y); if (list.at(-1) !== mx) list.push(mx);
  $('#ticks').innerHTML = list.map(y => `<span style="left:calc(8px + (100% - 16px) * ${((y - mn) / (mx - mn)).toFixed(4)})">${y}</span>`).join(''); }
function setView(v, { keepCam } = {}) {
  if (v === 'keywords' && S.color === 'lens') { clearLensUI(); S.color = 'field'; $('#lensnote').textContent = 'Measures are for topics and subjects, so Keywords use field colours.'; }
  S.view = v; S.sel = null; S.hl = null; hideWin('info', true);
  // lenses have no data for keywords: park the lens in Keywords and bring it back on leaving
  if (v === 'keywords' && S.color === 'lens' && S.lens) { S.lensKeep = S.lens; S.color = 'field'; }
  else if (v !== 'keywords' && S.lensKeep) { S.lens = S.lensKeep; S.lensKeep = null; S.color = 'lens'; }
  for (const k in layers) layers[k].opT = k === v ? 1 : 0;
  active = layers[v]; syncUI(); refresh(); kwPanel(); gateLens();
  if (!keepCam) frame(active, 1300);
}
function goKey(key, inView) {
  const view = inView && layers[inView] && layers[inView].byKey.has(key) ? inView : key[0] === 't' ? 'topics' : key[0] === 'k' ? 'keywords' : 'universe';
  if (S.view !== view) { if (view !== 'universe') resetFilters(); setView(view, { keepCam: true }); }
  const i = active.byKey.get(key);
  if (i == null) return;
  if (!visNow[view][i]) { resetFilters(); syncUI(); refresh(); }
  select(key, true);
}
function goKeyword(i) { if (layers.keywords.byKey.has('k' + i)) goKey('k' + i); else lightKeyword(i); }
function lightScholar(x, quiet) {
  const L0 = (DEEP.inv.A.get(x) || []), tk = L0.filter(e => e[0] === 't').map(e => 't' + e[1]);
  if (!tk.length) { const sk = L0.filter(e => e[0] === 's').map(e => 's' + e[1]); if (S.view !== 'universe') setView('universe', { keepCam: true }); S.sel = null; S.hl = new Set(sk); S.hlFrom = { set: S.hl, a: DEEP.A[x].id }; refresh(); const pts = sk.map(k => active.nodes[active.byKey.get(k)]?.p).filter(Boolean); if (pts.length && !quiet) flyTo([0, 1, 2].map(j => pts.reduce((a, p) => a + p[j], 0) / pts.length), 900); return; }
  if (S.view !== 'topics') { resetFilters(); setView('topics', { keepCam: true }); }
  S.sel = null; S.hl = new Set(tk); S.hlFrom = { set: S.hl, a: DEEP.A[x].id }; refresh();
  const pts = tk.map(k => active.nodes[active.byKey.get(k)]?.p).filter(Boolean);
  if (pts.length && !quiet) flyTo([0, 1, 2].map(j => pts.reduce((a, p) => a + p[j], 0) / pts.length), pts.length > 1 ? 900 : 300);
}
async function scholarCard(x) {
  const A = DEEP.A[x], L = DEEP.inv.A.get(x) || [], n = L.filter(e => e[0] === 't').length || L.filter(e => e[0] === 's').length;
  lightScholar(x); await new Promise(r => setTimeout(r, RM ? 50 : 1300));
  const cap = (A.n + ' · among the most active scholars in ' + n + (L.some(e => e[0] === 't') ? ' topic' : ' subject') + (n > 1 ? 's' : '') + ', 2015-2025' + (A.inst ? ' · ' + A.inst : '')).toUpperCase();
  const tl = L.filter(e => e[0] === 't').map(e => D.topics[e[1]].n), sl = L.filter(e => e[0] === 's').map(e => D.subs[e[1]].n), names = (tl.length ? tl : sl);
  const tops = L.filter(e => e[0] === 't').sort((a, b) => b[2] - a[2]), subsL = L.filter(e => e[0] === 's').sort((a, b) => b[2] - a[2]), useT = tops.length > 0, rows = useT ? tops : subsL;
  const fieldsOf = [...new Set(rows.map(e => (useT ? D.topics : D.subs)[e[1]].f))].map(f => D.fields[f].n);
  const hero = { name: A.n, inst: [A.inst, A.cc].filter(Boolean).join(' · '), line: n === 1 ? 'Among the most active scholars in ' + names[0] + ', 2015 to 2025.' : 'Among the most active scholars in ' + n + (useT ? ' topics' : ' subjects') + ' of the humanities and social sciences, 2015 to 2025.',
    bridge: fieldsOf.length > 1 ? 'A bridge between ' + fieldsOf.slice(0, -1).join(', ') + ' and ' + fieldsOf.at(-1) + '.' : '',
    stats: [[fmt(A.w || 0), 'Works'], [fmt(A.ci || 0), 'Citations'], [A.h ?? '–', 'h-index']], tl: useT ? 'MOST ACTIVE IN THESE TOPICS' : 'MOST ACTIVE IN THESE SUBJECTS',
    topics: rows.slice(0, 4).map(e => { const o = (useT ? D.topics : D.subs)[e[1]]; return { n: o.n, p: e[2], c: toHex(colourOf({ type: 'field', f: o.f, i: o.f })) }; }), more: rows.length > 4 ? 'and ' + (rows.length - 4) + ' more' : '' };
  return exportPNG(2160, 2160, { hero, caption: cap, file: 'scholarsky-' + A.n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.png' });
}
function lightKeyword(i, quiet) {
  const k = D.kws[i]; if (!k) return;
  if (!k.t.length) return details({ type: 'kw', i, key: 'k' + i, name: k.n }); // no topics recorded: the card alone
  if (S.view !== 'topics') { resetFilters(); setView('topics', { keepCam: true }); }
  S.sel = null; S.hl = new Set(k.t.map(t => 't' + t)); S.hlFrom = { set: S.hl, kw: k.id }; refresh();
  const pts = k.t.map(t => active.nodes[active.byKey.get('t' + t)]?.p).filter(Boolean);
  if (pts.length && !quiet) flyTo([0, 1, 2].map(j => pts.reduce((a, p) => a + p[j], 0) / pts.length), 700);
  details({ type: 'kw', i, key: 'k' + i, name: k.n });
}

// ---------------- legend, status, keyword panel, list
const dotVerb = () => matchMedia('(hover: none)').matches ? 'tap' : 'point at'; // touch wording on touch screens
const rampCSS = stops => Array.from({ length: 9 }, (_, j) => toHex(rampN(stops, j / 8))).join(',');
const keyDot = c => `<span class="d" style="background:${c};color:${c}${darkNow ? '' : `;box-shadow:inset 0 0 0 1.5px ${toHex(hex(c).map(v => v * .5))}`}"></span>`;
function legend() {
  const P = ramps(); let h = '';
  const nd = `<div class="r" title="No value for this measure"><span class="d nd" style="background:none;box-shadow:inset 0 0 0 2px ${ND()}"></span>No data</div>`;
  const names = { field: 'field', subject: 'subject', growth: 'growth', cites: 'citations per paper', oa: 'open access', size: 'papers', lens: 'lens' };
  $('#keyh').textContent = 'Key · ' + (S.color === 'lens' ? lensLabel() : names[S.color]);
  if (S.color === 'field') {
    const fs = [...SSHset].sort((a, b) => a - b);
    const SHORT = { 'Arts and Humanities': 'Arts & Humanities', 'Business, Management and Accounting': 'Business', 'Decision Sciences': 'Decision Sciences', 'Economics, Econometrics and Finance': 'Economics', 'Psychology': 'Psychology', 'Social Sciences': 'Social Sciences' };
    h = fs.map(f => { const c = toHex(colourOf({ type: 'field', f, i: f })); return `<div class="r" title="${esc(D.fields[f].n)}">${keyDot(c)}${esc(SHORT[D.fields[f].n] || D.fields[f].n)}</div>`; }).join('') + (S.view === 'universe' ? '<div class="r" style="color:var(--dim)">+ 20 other fields</div>' : '') + (S.pal === 'Ink' ? `<div class="r" style="color:var(--dim)">Ink: shades only · ${dotVerb()} a dot for its field</div>` : '');
  } else if (S.color === 'subject') h = `<div class="r">One colour per subject · ${dotVerb()} a dot for its name</div>`;
  else if (S.color === 'growth') h = `<div class="ends"><span>Shrinking</span></div><div class="rampw"><div class="ramp" style="background:linear-gradient(90deg,${rampCSS(P.div)})"></div><div class="tk mono" aria-hidden="true"><span>−80%</span><span>0</span><span>+80%</span></div></div><div class="ends"><span>Growing</span></div>${nd}`;
  else { const lab = { cites: ['Fewer', 'More citations'], oa: ['Less open', 'More open'], size: ['Fewer', 'More papers'], lens: S.lens && S.lens.k === 'team' ? [scaleInfo.lo.toFixed(1) + ' authors', scaleInfo.hi.toFixed(1) + ' authors'] : [Math.round(scaleInfo.lo * 100) + '%', Math.round(scaleInfo.hi * 100) + '% of papers'] }[S.color];
    h = `<div class="ends"><span>${lab[0]}</span></div><div class="ramp" style="background:linear-gradient(90deg,${rampCSS(P.seq)})"></div><div class="ends"><span>${lab[1]}</span></div>${nd}`; }
  $('#legend').innerHTML = h;
}
function status() {
  const vis = visNow[S.view]; const n = vis ? vis.reduce((a, b) => a + b, 0) : 0;
  const what = { universe: 'domains, fields and subjects', topics: 'topics', keywords: 'keywords' }[S.view];
  const cname = S.color === 'lens' ? lensLabel() : { field: 'field', subject: 'subject', growth: 'growth', cites: 'citations', oa: 'open access', size: 'papers' }[S.color];
  const scope = S.view === 'universe' ? 'All research' : S.subj !== 'all' ? D.subs[+S.subj].n : S.field !== 'ssh' ? D.fields[+S.field].n : 'Social sciences and humanities';
  const extra = S.view === 'universe' ? [] : [S.trend !== 'all' ? TRN[S.trend] : '', S.count ? 'Top ' + S.count : ''].filter(Boolean);
  $('#state').innerHTML = n ? `<span><b>${n.toLocaleString('en')}</b>&nbsp;${what}</span><span>${esc(scope)}</span>${extra.map(x => `<span>${x}</span>`).join('')}<span><button class="yrb" aria-label="Year ${S.year}. Open time and zoom">${S.year}</button></span><span>Colour: ${esc(cname)}</span>` : `<span>No ${what} match these filters</span>`;
  fsum(); emptyState(n, what); presetCheck(); optZero();
}
function fsum() {
  const el = $('#fsum'); if (!el) return; const a = [];
  if (S.field !== 'ssh') a.push(D.fields[+S.field].n); if (S.subj !== 'all') a.push(D.subs[+S.subj].n);
  if (S.trend !== 'all') a.push({ up: 'Growing', down: 'Shrinking', new: 'New since 2015' }[S.trend]); if (S.count) a.push('Top ' + S.count);
  el.innerHTML = a.length ? chipsHTML() : '<span>No filters</span>'; drawChips();
  $('#clearf').disabled = !a.length; $('#clearf').style.opacity = a.length ? 1 : .45;
}
function kwPanel() {
  const ks = D.kws.filter(k => k.g != null && !k.sp && k.t.length && inField(k.f) && (S.subj === 'all' || k.subs.includes(+S.subj)) && k.y.at(-1) >= 150);
  const up = [...ks].sort((a, b) => b.g - a.g).slice(0, 8), dn = [...ks].sort((a, b) => a.g - b.g).slice(0, 8);
  const mx = Math.max(.01, ...up.map(k => Math.abs(k.g)), ...dn.map(k => Math.abs(k.g)));
  const P = ramps().div;
  const row = (k, c) => `<button data-kw="${k.i}"><span>${esc(k.n)}</span><span class="v">${pct(k.g)}</span><span class="bar"><i style="width:${(Math.abs(k.g) / mx * 100).toFixed(1)}%;background:${c}"></i></span></button>`;
  $('#kwpanel').innerHTML = up.length ? `<p class="lead">Change in papers a year, 2022–25 against 2015–18. Keywords with 150+ papers in 2025, for the current Field and Subject (Show and How many do not apply here).</p><div class="lab mono"><span>Rising fastest</span></div><div class="kw">${up.map(k => row(k, P[2])).join('')}</div><div class="lab mono"><span>Fading fastest</span></div><div class="kw">${dn.map(k => row(k, P[0])).join('')}</div>` : '<p class="lead">No keywords with enough papers for this filter.</p>';
}
$('#kwpanel').addEventListener('click', e => { const b = e.target.closest('button[data-kw]'); if (b) goKeyword(+b.dataset.kw); });
function listView() {
  navStack = [{ kind: 'list', label: 'List view' }];
  if (listMode === 'journals') return journalList();
  const L = active, vis = visNow[L.name];
  const rows = L.nodes.map((nd, i) => [nd, i]).filter(([nd, i]) => vis[i] && nd.type !== 'anchor').sort((a, b) => val(b[0], 'year') - val(a[0], 'year')).slice(0, 200);
  const mx = Math.max(1, ...rows.map(([nd]) => val(nd, 'year'))); cardNd = null;
  if (!rows.length) { $('#infobody').innerHTML = listModeHTML() + `<div class="dk mono">On screen now</div><h2>Nothing matches these filters</h2><p class="desc">No ${S.view === 'keywords' ? 'keywords' : 'topics'} fit this combination in ${S.year}. Set Show to All, choose another subject, or clear the filters.</p>`; $('#infotitle').textContent = 'List view'; showWin('info'); return; }
  $('#infobody').innerHTML = listModeHTML() + `<div class="dk mono">On screen now</div><h2>${rows.length < 200 ? 'Everything' : 'The largest 200'}, by size</h2><p class="desc">Papers in ${S.year}. Showing ${rows.length} of ${vis.reduce((a, b) => a + b, 0).toLocaleString('en')}. Choose one to fly there.</p><div class="nb">${rows.map(([nd]) => `<button data-go="${esc(nd.key)}"><span>${esc(nd.name)}</span><span>${fmt(val(nd, 'year'))}</span><span class="bar"><i style="width:${(val(nd, 'year') / mx * 100).toFixed(1)}%"></i></span></button>`).join('')}</div>`;
  $('#infotitle').textContent = 'List view'; showWin('info'); $('#infobody').scrollTop = 0; $('#infobody').querySelector('button[data-go]')?.focus();
}

// ── search (hybrid) ── local index from src/search.js (loaded on first focus) + live OpenAlex fallback for misses.
// Topics, subjects, fields and the atlas keywords come from map.json; about 34,000 more keywords and the listed
// journals, scholars, institutions, publishers and funders come from data/search-core.json and search-people.json.
let SX = null, sxP = null, sxFull = false, sxPeople = null, sxRows = [], hit = -1, sxTimer = 0, sxLive = null, sxSeq = 0, sxTid = null;
const SXMAIL = 'help@curios-stuff.org', SXLIVE_MIN = 3;
const sxRegion = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) { return null; } })();
function makeIndex() {
  const sb = $('#searchbox');
  if (sb && !$('#sclear')) sb.insertAdjacentHTML('beforeend', '<button type="button" id="sclear" aria-label="Clear search" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div id="slive" class="sr" aria-live="polite"></div>');
  if (!mobile() && innerWidth <= 1180) $('#search').placeholder = 'Search';
}
function ensureSearch() {
  if (sxP) return sxP;
  sxP = import('./search.js').then(async M => {
    const ix = M.createIndex(), files = M.fetchFiles(BASE);
    files.core.catch(() => {}); files.people.catch(() => {});
    await ix.addChunked(M.atlasRows(D)); SX = { ...M, ix }; suggest(true);
    try { await ix.addChunked(M.fileRows(await files.core, null)); suggest(true); } catch (e) {}
    try { sxPeople = await files.people; await ix.addChunked(M.fileRows(null, sxPeople)); } catch (e) {}
    sxFull = true; suggest(true);
  }).catch(e => { sxP = null; console.warn('ScholarSky search could not load', e); });
  return sxP;
}
function closeSugg() {
  const inp = $('#search'); clearTimeout(sxTimer); if (sxLive) { sxLive.abort(); sxLive = null; }
  $('#sugg').style.display = 'none'; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); hit = -1;
}
function sxSecondary(e) {
  const tn = i => (D.topics[i] ? D.topics[i].n : '');
  switch (e.ty) {
    case 't': return D.subs[D.topics[e.r].s].n;
    case 's': return D.fields[D.subs[e.r].f].n;
    case 'f': return D.domains[D.fields[e.r].d].n;
    case 'k': return (layers.keywords.byKey.has('k' + e.r) ? 'On the map · ' : '') + (D.kws[e.r].t.length ? 'Most in ' + tn(D.kws[e.r].t[0]) : '');
    case 'w': case 'u': return e.r.length ? 'Most in ' + tn(e.r[0]) : '';
    case 'j': { const o = sxPeople && sxPeople.S; return o && o.s[e.r] >= 0 ? sxPeople.sec[o.s[e.r]] : ''; }
    case 'a': { const o = sxPeople && sxPeople.A; return o && o.s[e.r] >= 0 ? sxPeople.sec[o.s[e.r]] : ''; }
    case 'i': { const c = sxPeople && sxPeople.I.c[e.r]; try { return c ? sxRegion.of(c) : ''; } catch (x) { return c || ''; } }
  }
  return '';
}
const sxOA = q => 'https://openalex.org/works?search=' + encodeURIComponent(q);
const sxMailto = q => `mailto:${SXMAIL}?subject=${encodeURIComponent('ScholarSky: missing "' + q + '"')}`;
const sxA = (href, txt, ext = true) => `<a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${txt}</a>`;
function sxMsg(q, kind) {
  if (kind === 'loading') return '<p class="smsg">Loading the search list…</p>';
  if (kind === 'more') return '<p class="smsg">Still loading journals, scholars and more keywords…</p>';
  if (kind === 'looking') return `<p class="smsg">Looking for "${esc(q)}" in OpenAlex…</p>`;
  if (kind === 'offline') return `<p class="smsg">We searched the atlas's own list only: OpenAlex did not answer just now.</p><p class="smsg slinks">${sxA(sxOA(q), `Search OpenAlex for "${esc(q)}"`)}</p>`;
  if (kind === 'empty') return `<p class="smsg"><b>No match for "${esc(q)}" yet.</b> Try a shorter word, another spelling or the English term. The atlas names only the most active journals, scholars and institutions in each topic, so not finding someone here says nothing about their work.</p><p class="smsg slinks">${sxA(sxOA(q), `Search all of OpenAlex for "${esc(q)}"`)}${sxA(sxMailto(q), 'Tell us what is missing', false)}</p>`;
  if (kind === 'foot') return `<p class="smsg slinks">${sxA(sxOA(q), `Search all of OpenAlex for "${esc(q)}"`)}${sxA(sxMailto(q), 'Tell us what is missing', false)}</p>`;
  return '';
}
function sxRow(n, name, sec, tag, def) {
  return `<button role="option" id="sx${n}" data-x="${n}" aria-selected="false"${def ? ' class="def"' : ''}><span class="sn"><b>${esc(name)}</b>${sec ? `<small>${esc(sec)}</small>` : ''}</span>${tag ? `<em>${tag}</em>` : ''}</button>`;
}
function sxGroup(gi, label, body) { return `<div role="group" aria-labelledby="sxg${gi}"><div class="sgl" id="sxg${gi}">${label}</div>${body}</div>`; }
// draw the list: local groups, then (optionally) live results and a message
function sxRender(q, g, live, msg) {
  const box = $('#sugg'), inp = $('#search'); sxRows = []; let h = '', n = 0;
  if (g) g.groups.forEach((G, gi) => { h += sxGroup(gi, G.label, G.rows.map(r => { sxRows.push({ kind: 'local', r }); return sxRow(n++, r.e.n, sxSecondary(r.e), r.how === 'typo' ? 'Did you mean' : r.how === 'partial' ? 'Close match' : '', r === g.def); }).join('')); });
  if (live && live.kind === 'named') h += sxGroup('l', 'Not in the atlas lists yet · found in OpenAlex', live.items.map(it => { sxRows.push({ kind: 'live', it }); return sxRow(n++, it.name, [it.label, it.hint, it.works.toLocaleString('en') + ' works'].filter(Boolean).join(' · '), '', !g || !g.rows.length && n === 1); }).join(''));
  if (live && live.kind === 'mention') h += sxGroup('m', `Topics where papers mention "${esc(q)}"`, live.items.map(it => { sxRows.push({ kind: 'mention', it }); return sxRow(n++, it.name, it.count.toLocaleString('en') + ' papers mention it', '', !g || !g.rows.length && n === 1); }).join(''));
  box.innerHTML = h + (msg || ''); box.style.display = 'block'; inp.setAttribute('aria-expanded', 'true'); inp.removeAttribute('aria-activedescendant'); hit = -1;
  $('#slive').textContent = n ? n + (n === 1 ? ' result' : ' results') : box.textContent.slice(0, 200);
}
function suggest(fromLoad) {
  const inp = $('#search'), q = inp.value.trim();
  $('#searchbox').classList.toggle('hasq', !!inp.value); $('#sclear').hidden = !inp.value;
  if (fromLoad === true && document.activeElement !== inp) return;
  clearTimeout(sxTimer); if (sxLive) { sxLive.abort(); sxLive = null; }
  if (q.length < 2) { closeSugg(); return; }
  if (!SX) { ensureSearch(); sxRender(q, null, null, sxMsg(q, 'loading')); return; }
  const g = SX.ix.grouped(q), seq = ++sxSeq;
  if (g.strong >= SXLIVE_MIN || g.rows.some(r => r.exact)) { sxRender(q, g); return; }
  if (!sxFull) { sxRender(q, g, null, sxMsg(q, 'more')); return; }
  sxRender(q, g, null, sxMsg(q, 'looking'));
  sxTimer = setTimeout(async () => {
    const ctl = sxLive = new AbortController();
    try {
      const live = await SX.liveLookup(q, ctl.signal); if (seq !== sxSeq) return;
      if (live.kind === 'mention') { live.items = live.items.map(it => ({ ...it, ti: sxTopic(it.tid) })).filter(it => it.ti != null); if (!live.items.length) live.kind = 'none'; }
      sxRender(q, g, live, live.kind === 'none' ? sxMsg(q, g.rows.length ? 'foot' : 'empty') : '');
    } catch (e) { if (e.name !== 'AbortError' && seq === sxSeq) sxRender(q, g, null, sxMsg(q, 'offline')); }
    finally { if (sxLive === ctl) sxLive = null; }
  }, 350);
}
function sxTopic(tid) { if (!sxTid) sxTid = new Map(D.topics.map((t, i) => [t.id, i])); const i = sxTid.get(tid); return i != null && D.topics[i].tot > 0 ? i : null; }
// highlight a set of topics, fly to the first (the leading one)
function sxLight(keys) {
  keys = keys.filter(k => layers.topics.byKey.has(k)); if (!keys.length) return;
  if (S.view !== 'topics') { resetFilters(); setView('topics', { keepCam: true }); }
  else if (keys.some(k => !visNow.topics[layers.topics.byKey.get(k)])) { resetFilters(); syncUI(); refresh(); }
  S.sel = null; S.hl = new Set(keys); refresh();
  const nd = active.nodes[active.byKey.get(keys[0])]; if (nd) flyTo(nd.p, keys.length > 1 ? 520 : 440);
}
function sxCard(kind, name, desc, ts, link) {
  navStack = []; const yr = S.year, mx = Math.max(1, ...ts.map(i => D.topics[i].y[yi()]));
  $('#infobody').innerHTML = `<div class="dk mono">${kind}</div><h2>${esc(name)}</h2><p class="desc">${desc}</p>${ts.length ? `<div class="sec"><div class="mono"><span>Used most in</span><span>papers ${yr}</span></div><div class="nb">${ts.map(i => `<button data-go="t${i}"><span>${esc(D.topics[i].n)}</span><span>${fmt(D.topics[i].y[yi()])}</span><span class="bar"><i style="width:${(D.topics[i].y[yi()] / mx * 100).toFixed(1)}%"></i></span></button>`).join('')}</div></div>` : ''}<div class="verify">${link}</div>`;
  $('#infotitle').textContent = kind; showWin('info'); $('#infobody').scrollTop = 0;
}
async function sxEntity(k, x) {
  try { await loadDeep(); } catch (e) { return; }
  const L0 = DEEP.inv[k].get(x) || [], tk = L0.filter(e => e[0] === 't').sort((a, b) => b[2] - a[2]).map(e => 't' + e[1]);
  if (tk.length) sxLight(tk);
  else { const sk = L0.filter(e => e[0] === 's').sort((a, b) => b[2] - a[2]).map(e => 's' + e[1]); if (sk.length) { if (S.view !== 'universe') setView('universe', { keepCam: true }); S.sel = null; S.hl = new Set(sk); refresh(); const nd = active.nodes[active.byKey.get(sk[0])]; if (nd) flyTo(nd.p, 560); } }
  navStack = []; openEntity(k, x); sxFocusCard();
}
function sxNote(html) { $('#infobody').insertAdjacentHTML('afterbegin', `<div class="snote" role="note"><div class="mono">Closest topic in ScholarSky</div>${html}</div>`); $('#infobody').scrollTop = 0; }
function sxFocusCard() { requestAnimationFrame(() => { const h = $('#infobody h2'); if (h && !mobile()) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }); }
function sxDone() { $('#search').value = ''; $('#searchbox').classList.remove('hasq'); $('#sclear').hidden = true; closeSugg(); hideWelcome(); }
async function sxPick(n) {
  const x = sxRows[n]; if (!x) return;
  if (x.kind === 'mention') { const q = $('#search').value.trim(); sxDone(); goKey('t' + x.it.ti); sxNote(`<p><b>Papers that mention "${esc(q)}" are most often in ${esc(D.topics[x.it.ti].n)}.</b> The word is not in the atlas's own lists, so the map has flown to the topic where OpenAlex finds it most.</p><p class="slinks">${sxA(sxOA(q), `See these papers in OpenAlex`)}${sxA(sxMailto(q), 'Tell us it should be here', false)}</p>`); sxFocusCard(); return; }
  if (x.kind === 'live') {
    const it = x.it, q = $('#search').value.trim(), seq = ++sxSeq; if (sxLive) sxLive.abort(); const ctl = sxLive = new AbortController();
    $('#sugg').insertAdjacentHTML('beforeend', `<p class="smsg">Finding where ${esc(it.name)} sits on the map…</p>`);
    let ti = null;
    try { ti = (await SX.liveTopics(it, ctl.signal)).map(sxTopic).find(i => i != null); } catch (e) { if (e.name === 'AbortError') return; if (seq === sxSeq) sxRender(q, SX.ix.grouped(q), null, sxMsg(q, 'offline')); return; }
    if (seq !== sxSeq) return;
    const oa = 'https://openalex.org/' + it.id;
    if (ti == null) { sxRender(q, SX.ix.grouped(q), null, `<p class="smsg"><b>${esc(it.name)}</b> sits outside the humanities and social sciences in OpenAlex, so it has no place on this map.</p><p class="smsg slinks">${sxA(oa, 'See it in OpenAlex')}</p>`); return; }
    sxDone(); goKey('t' + ti);
    sxNote(`<p><b>${esc(it.name)} is not in the atlas lists yet.</b> OpenAlex records it, mostly in <i>${esc(D.topics[ti].n)}</i>, and the map has flown there. The atlas names only the most active journals, scholars and institutions in each topic, so many people and venues doing important work are not listed by name.</p><p class="slinks">${sxA(oa, `See ${esc(it.name)} in OpenAlex`)}${sxA(sxMailto(it.name), 'Tell us it should be here', false)}</p>`);
    sxFocusCard(); return;
  }
  const e = x.r.e; sxDone();
  if (e.ty === 't' || e.ty === 's' || e.ty === 'f') { goKey(e.ty + e.r); sxFocusCard(); }
  else if (e.ty === 'k') { goKeyword(e.r); sxFocusCard(); }
  else if (e.ty === 'w') { const ts = e.r.filter(i => D.topics[i] && D.topics[i].tot > 0); sxLight(ts.map(i => 't' + i)); sxCard('Keyword', e.n, 'Not drawn on the map. These are the topics whose papers use it most; choose one to fly there.', ts, `<a class="pri" href="${esc(sxOA('"' + e.n + '"'))}" target="_blank" rel="noopener"><span>See papers in OpenAlex<small>Live search for "${esc(e.n)}"</small></span>${OUT}</a>`); sxFocusCard(); }
  else if (e.ty === 'u') { const ts = e.r.filter(i => D.topics[i] && D.topics[i].tot > 0); sxLight(ts.map(i => 't' + i)); sxCard('Funder', e.n, 'Named most often in the papers of these topics, 2015 to 2025, as recorded by OpenAlex. Choose one to fly there.', ts, `<a class="pri" href="${esc('https://api.openalex.org/funders?search=' + encodeURIComponent(e.n))}" target="_blank" rel="noopener"><span>Find in OpenAlex<small>Funder records, live query</small></span>${OUT}</a>`); sxFocusCard(); }
  else sxEntity({ j: 'S', a: 'A', i: 'I', p: 'P' }[e.ty], e.r);
}
function go(x) { if (x && x.key) { sxDone(); goKey(x.key); } } // kept for callers outside search
$('#search').addEventListener('input', () => suggest());
$('#search').addEventListener('focus', () => { ensureSearch(); if ($('#search').value.trim().length >= 2) suggest(); });
$('#search').addEventListener('keydown', e => {
  const opts = $$('#sugg [role=option]'), open = $('#sugg').style.display === 'block', inp = $('#search');
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && open && opts.length) {
    e.preventDefault(); const down = e.key === 'ArrowDown';
    hit = hit < 0 ? (down ? 0 : opts.length - 1) : (hit + (down ? 1 : -1) + opts.length) % opts.length;
    opts.forEach((o, i) => o.setAttribute('aria-selected', String(i === hit))); opts[hit].scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', opts[hit].id);
  } else if (e.key === 'Enter') {
    e.preventDefault(); if (!open) { suggest(); return; }
    const o = hit >= 0 ? opts[hit] : $('#sugg .def') || null; if (o) sxPick(+o.dataset.x);
  } else if (e.key === 'Escape') { // only the search: never clears the selection or closes the card (E8)
    e.preventDefault(); e.stopPropagation();
    if (open) closeSugg(); else if (inp.value) { inp.value = ''; suggest(); } else inp.blur();
  }
});
$('#sugg').addEventListener('mousedown', e => { if (e.target.closest('[data-x]')) e.preventDefault(); }); // keep the phone layout steady while tapping
$('#sugg').addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) sxPick(+b.dataset.x); });
$('#searchbox').addEventListener('click', e => { if (e.target.closest('#sclear')) { $('#search').value = ''; suggest(); $('#search').focus(); } });
document.addEventListener('pointerdown', e => { if ($('#sugg').style.display === 'block' && !e.target.closest('#searchbox')) closeSugg(); }); // E19
// ── end search (hybrid) ──

// ---------------- surprise me
let queue = [], qi = 0;
function shuffle() { queue = D.facts.map((_, i) => i); for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; } qi = 0; }
function surprise() {
  hideWelcome(); if (!preSurprise || !$('#fact').classList.contains('open')) preSurprise = snapView();
  if (qi >= queue.length) shuffle();
  const f = D.facts[queue[qi++]];
  S.color = f.c || 'field'; S.field = f.f != null ? String(f.f) : 'ssh'; S.subj = f.s != null ? String(f.s) : 'all'; S.trend = f.tr || 'all'; S.count = 0; S.year = f.y || 2025; S.sizeby = 'year';
  S.yearKeep = null; if (S.color !== 'lens') { S.lens = null; S.lensKeep = null; $('#lens').value = ''; $('#lensvw').hidden = true; $('#lensnote').textContent = ''; }
  $$('#presets button').forEach(x => x.setAttribute('aria-pressed', 'false'));
  if (S.view !== f.v) setView(f.v, { keepCam: true }); else { syncUI(); refresh(); }
  syncUI(); refresh();
  const L = active, i = L.byKey.get(f.focus);
  if (i != null) {
    if (f.hl) { S.sel = f.focus; S.hl = new Set(f.hl.flatMap(k => { const j = L.byKey.get(k); return j == null ? [] : [k, ...neighbours(L, j).map(m => L.nodes[m].key)]; })); refresh(); flyTo(L.nodes[i].p, 520); details(L.nodes[i]); }
    else select(f.focus, true);
  }
  if (mobile()) hideWin('info', true);
  factCard(queue[qi - 1]); $('#again').focus({ preventScroll: true });
}
$('#surprise').addEventListener('click', surprise);
const XI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
$('#fact').addEventListener('click', e => { if (e.target.closest('#again')) surprise(); if (e.target.closest('#factgo') && $('#fact').dataset.key) { const key = $('#fact').dataset.key; $('#fact').classList.remove('open'); if (active.byKey.has(key)) select(key, true); else if (key[0] === 'k') goKeyword(+key.slice(1)); } if (e.target.closest('#factundo')) undoSurprise(); if (e.target.closest('#factshare')) openShare(); if (e.target.closest('.x')) $('#fact').classList.remove('open'); });
// Esc on a fact closes it (window handler); put focus back on Surprise me instead of the page
$('#fact').addEventListener('keydown', e => { if (e.key === 'Escape') setTimeout(() => { if (!$('#fact').classList.contains('open')) $('#surprise').focus({ preventScroll: true }); }, 0); });

// ---------------- welcome, guide, dialogs
function hideWelcome() { if ($('#coach').classList.contains('open')) { $('#coach').classList.remove('open'); document.body.classList.remove('coaching'); store.set('atlas-welcomed', '1'); } }
function placeCoach() {
  const at = (id, el, dx, dy) => { const m = $(id); if (!el || !el.offsetParent || (id === '#cm2' && mobile())) { m.style.display = 'none'; return; } m.style.display = ''; const r = el.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(innerWidth - 30, r.left + dx(r))) + 'px'; m.style.top = Math.max(8, Math.min(innerHeight - 30, r.top + dy(r))) + 'px'; };
  if (matchMedia('(pointer:coarse)').matches) { const p = $('#coach li:nth-child(2) p'); if (p && !p.dataset.touch) { p.dataset.touch = 1; p.innerHTML = '<em>Drag</em> with one finger to turn, <em>pinch</em> to zoom. Tap a dot for its story.'; } }
  at('#cm1', $('#search'), r => -11, r => -11);
  at('#cm2', $('#stage canvas'), r => r.width / 2 - 11, r => r.height / 2 - 11);
  at('#cm3', $('#surprise'), r => r.width - 11, r => -11);
}
function showCoach() { $('#coach').classList.add('open'); document.body.classList.add('coaching'); placeCoach(); }
addEventListener('resize', () => { if (document.body.classList.contains('coaching')) placeCoach(); });
let lastFocus = null;
function openModal(id) { if (!$('.modal.open')) lastFocus = document.activeElement; $$('.modal.open').forEach(m => m.classList.remove('open')); hideTip(); $(id).classList.add('open'); $(id + ' .x').focus(); }
function closeModals() { let was = false; $$('.modal.open').forEach(m => { m.classList.remove('open'); was = true; }); if (was && lastFocus) lastFocus.focus(); return was; }
$$('.modal').forEach(m => { m.addEventListener('click', e => { if (e.target === m || e.target.closest('.x')) closeModals(); });
  m.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = [...m.querySelectorAll('button,a,summary')]; if (!f.length) return; if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } }); });
$('#helpbtn').addEventListener('click', () => { hideWelcome(); openModal('#howto'); });
$('#guidebtn').addEventListener('click', () => openModal('#howto'));
$('#howmethod').addEventListener('click', () => { $('#howto').classList.remove('open'); openModal('#method'); });
$('#methodbtn').addEventListener('click', () => openModal('#method'));
const openCov = () => { document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open')); openModal('#method'); setTimeout(() => $('#coverage')?.scrollIntoView({ block: 'start' }), 60); };
$('#covbtn').addEventListener('click', openCov);
document.addEventListener('click', e => { if (e.target.closest('[data-cov]')) openCov(); if (e.target.closest('[data-method]')) openModal('#method'); if (e.target.closest('[data-guide]')) openModal('#howto'); });
$('#wsurprise').addEventListener('click', surprise);
$('#whow').addEventListener('click', () => { hideWelcome(); openModal('#howto'); });
$('#wok').addEventListener('click', hideWelcome);
addEventListener('keydown', e => {
  const ae = document.activeElement, typing = ['SELECT', 'TEXTAREA'].includes(ae.tagName) || ae.isContentEditable || (ae.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'color'].includes(ae.type)); // only text entry blocks shortcuts
  if (e.key === 'Escape') { hideTip(); if ($('#sharepop').classList.contains('open')) { closeShare(); $('#bshare').focus(); return; } if (document.body.classList.contains('railopen')) { railOpen(false); $('#railbtn').focus(); return; } if (closeModals()) return; if (document.body.classList.contains('focus')) { setFocus(false); return; } if ($('#sugg').style.display === 'block') return; hideWelcome(); $('#fact').classList.remove('open'); if (S.sel || S.hl) select(null); return; }
  if (typing) return;
  if (e.key === '/') { e.preventDefault(); $('#search').focus(); }
  if (e.key === '+' || e.key === '=') { e.preventDefault(); stepZoom(1); }
  if (e.key === '-' || e.key === '_') { e.preventDefault(); stepZoom(-1); }
  if (e.key === '0') { e.preventDefault(); frame(active, 700); }
  if (e.key === 't' || e.key === 'T') { e.preventDefault(); railOpen(!document.body.classList.contains('railopen')); }
  if (e.key === '?') { e.preventDefault(); openModal('#howto'); }
  if (e.key === 'h' || e.key === 'H') { e.preventDefault(); setFocus(!document.body.classList.contains('focus')); }
});

// ---------------- controls
function subjOptions() {
  const subs = D.subs.filter(s => (S.field === 'ssh' ? SSHset.has(s.f) : s.f === +S.field) && D.topics.some(t => t.s === s.i)).sort((a, b) => a.n.localeCompare(b.n));
  const opt = s => `<option value="${s.i}">${esc(s.n)}</option>`;
  $('#subj').innerHTML = '<option value="all">All subjects</option>' + (S.field === 'ssh' ? [...new Set(subs.map(s => s.f))].sort((a, b) => D.fields[a].n.localeCompare(D.fields[b].n)).map(f => `<optgroup label="${esc(D.fields[f].n)}">${subs.filter(s => s.f === f).map(opt).join('')}</optgroup>`).join('') : subs.map(opt).join(''));
  if (S.subj !== 'all' && !subs.some(s => s.i === +S.subj)) S.subj = 'all';
  $('#subj').value = S.subj;
}
function selTab(b) { if (b.dataset.pane === 'colour') loadCuts(); $$('.ptabs button').forEach(x => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#p-' + x.dataset.pane).classList.toggle('on', on); }); moveTabInd(); store.set('atlas-tab', b.dataset.pane); }
function nsUI() { const n = $('#nscale'); n.style.setProperty('--p', ((S.nscale - .5) / 1.5 * 100) + '%'); $('#nsv').textContent = Math.round(S.nscale * 100) + '%'; }
const palSw = p => ((!darkNow && p.lcat) || p.cat).slice(0, 6).map(c => `<i style="background:${c}"></i>`).join('');
function setupControls() {
  $('#field').innerHTML = '<option value="ssh">All social sciences and humanities</option>' + [...SSHset].sort((a, b) => a - b).map(i => `<option value="${i}">${esc(D.fields[i].n)}</option>`).join('');
  $('#pals').innerHTML = Object.entries(PALS).map(([n, p]) => `<button data-p="${esc(n)}" aria-pressed="${n === S.pal}" aria-label="${esc(n)} node colours${p.note ? ', ' + esc(p.note) : ''}"${p.note ? ` title="${esc(n)}: ${esc(p.note)}"` : ''}><span>${esc(n)}${p.note ? `<small class="pn">${esc(p.note)}</small>` : ''}</span><span class="sw">${palSw(p)}</span></button>`).join('');
  const CH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  const PRE = [['universe', 'Whole universe', 'All of research, from medicine to music, by field.'], ['growing', 'What is growing', 'The 300 biggest topics that grew more than 15%.'], ['shrinking', 'What is shrinking', 'Topics whose output fell more than 10%.'], ['new', 'New since 2015', 'Topics that barely existed a decade ago.'], ['cited', 'Most cited', 'The 300 biggest topics by citations per paper.'], ['open', 'Most open', 'How much of each topic is free to read.'], ['humanities', 'Humanities up close', 'Arts and Humanities, one colour per subject.'], ['time', 'Play 25 years', 'Watch the map grow from 2000 to 2025.'], ['kwtrends', 'Keyword trends', 'Words rising and fading in the literature.']];
  $('#presets').innerHTML = PRE.map(([k, t, d], i) => `<button data-pre="${k}" aria-pressed="false"><span class="n">${String(i + 1).padStart(2, '0')}</span><span><b>${t}</b><small>${d}</small></span>${CH}</button>`).join('');
  $$('.ptabs button').forEach(b => b.addEventListener('click', () => selTab(b)));
  $('.ptabs').addEventListener('keydown', e => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const bs = $$('.ptabs button'), i = bs.indexOf(document.activeElement); if (i < 0) return; const n = bs[(i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length]; selTab(n); n.focus(); });
  $('#lens').addEventListener('change', e => setLens(e.target.value));
  $('#lensv').addEventListener('change', e => setLens(S.lens.k, e.target.value));
  $('#clearf').addEventListener('click', () => { resetFilters(); S.sel = null; S.hl = null; hideWin('info', true); syncUI(); refresh(); kwPanel(); frame(active, 1000); });
  $$('#mobview button').forEach(b => b.addEventListener('click', () => { hideWelcome(); $$('#presets button').forEach(x => x.setAttribute('aria-pressed', 'false')); setView(b.dataset.view); }));
  $('#built').textContent = 'Data: OpenAlex · CC0 · retrieved ' + D.meta.built; $('#built2').textContent = 'Data: OpenAlex, CC0, retrieved ' + D.meta.built + '.';
  $('#pulled').textContent = D.meta.pulled; $('#nfacts').textContent = D.facts.length;
  $('#mver').textContent = 'ScholarSky 3.3 · data retrieved ' + D.meta.pulled + '.';
  $$('.tabs button').forEach(b => b.addEventListener('click', () => { hideWelcome(); $$('#presets button').forEach(x => x.setAttribute('aria-pressed', 'false')); setView(b.dataset.view); }));
  const seg = (sel, fn, reframe) => $(sel).addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { fn(b); syncUI(); refresh(); if (reframe) frame(active, 900); } });
  seg('#colorby', b => { if (b.dataset.c === 'lens') { openMeasures(); return; } lensOpen = false; S.color = b.dataset.c; S.lens = null; S.lensKeep = null; $('#lens').value = ''; $('#lensvw').hidden = true; $('#lensnote').textContent = ''; });
  seg('#pals', b => { S.pal = b.dataset.p; save(); });
  seg('#trend', b => { S.trend = b.dataset.t; S.sel = null; S.hl = null; hideWin('info', true); }, true);
  seg('#count', b => { S.count = +b.dataset.n; S.sel = null; S.hl = null; hideWin('info', true); }, true);
  seg('#sizeby', b => S.sizeby = b.dataset.z);
  $('#field').addEventListener('change', e => { S.field = e.target.value; S.subj = 'all'; S.sel = null; S.hl = null; hideWin('info', true); syncUI(); refresh(); kwPanel(); frame(active, 1000); });
  $('#subj').addEventListener('change', e => { S.subj = e.target.value; S.sel = null; S.hl = null; hideWin('info', true); refresh(); kwPanel(); frame(active, 1000); });
  $('#year').addEventListener('input', e => { S.year = +e.target.value; S.yearKeep = null; yearUI(); refresh(); yearCard(); });
  $('#play').addEventListener('click', togglePlay);
  $('#showlinks').addEventListener('change', e => { S.links = e.target.checked; save(); });
  $('#showlabels').addEventListener('change', e => { S.labels = e.target.checked; save(); });
  $('#glow').addEventListener('change', e => { S.glow = e.target.checked; uni.uGlow.value = S.glow ? 1 : 0; save(); });
  $('#spin').addEventListener('change', e => { S.spin = e.target.checked; controls.autoRotate = S.spin && !RM; });
  if (RM) { const sp = $('#spin'); sp.checked = false; sp.disabled = true; sp.closest('label').dataset.tip = 'Off because your device asks for reduced motion.'; sp.setAttribute('aria-label', 'Slow spin, off because your device asks for reduced motion'); }
  $('#reset').addEventListener('click', () => { S.sel = null; S.hl = null; hideWin('info', true); refresh(); frame(active, 1100); });
  $('#listbtn').addEventListener('click', listView);
  $('#startover').addEventListener('click', startOver);
  $('#bfilters').addEventListener('click', () => { hideWelcome(); toggleWin('ctrl'); });
  $('#bthemes').addEventListener('click', () => { hideWelcome(); toggleWin('theme'); });
  $('#bfocus').addEventListener('click', () => setFocus(true));
  $('#zin').addEventListener('click', () => stepZoom(1)); $('#zout').addEventListener('click', () => stepZoom(-1));
  $('#railbtn').addEventListener('click', () => railOpen(!document.body.classList.contains('railopen')));
  $('#railx').addEventListener('click', () => { railOpen(false); $('#railbtn').focus(); });
  $('#zslider').addEventListener('input', e => { zDrag = true; e.target.style.setProperty('--p', (e.target.value / 10) + '%'); const p = sToZ(+e.target.value), d = Math.max(controls.minDistance, Math.min(controls.maxDistance, zoomRef / (p / 100))); fly = null; const dir = camera.position.clone().sub(controls.target).normalize(); camera.position.copy(controls.target).add(dir.multiplyScalar(d)); });
  $('#zslider').addEventListener('change', () => { zDrag = false; zoomShown = ''; });
  $('#zfit').addEventListener('click', () => frame(active, 700));
  $('#zoomval').addEventListener('click', () => zoomMenu(!$('#zoommenu').classList.contains('open')));
  $('#zoommenu').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; const z = +b.dataset.z; zoomMenu(false); if (z === 100) frame(active, 700); else setZoom(z); $('#zoomval').focus(); });
  $('#zoommenu').addEventListener('keydown', e => { const bs = $$('#zoommenu button'), i = bs.indexOf(document.activeElement); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].focus(); } if (e.key === 'Escape') { e.stopPropagation(); zoomMenu(false); $('#zoomval').focus(); } });
  addEventListener('pointerdown', e => { if (!e.target.closest('#zoommenu,#zoomval')) zoomMenu(false); });
  $('#bshare').addEventListener('click', () => $('#sharepop').classList.contains('open') ? closeShare() : openShare());
  $('#sharepop .x').addEventListener('click', closeShare);
  $('#copylink').addEventListener('click', async () => { const v = $('#sharelink').value; try { await navigator.clipboard.writeText(v); $('#sharemsg').textContent = 'Link copied.'; } catch (e) { $('#sharelink').select(); document.execCommand && document.execCommand('copy'); $('#sharemsg').textContent = 'Link selected; press Ctrl+C or Cmd+C to copy.'; } });
  $('#nativeshare').addEventListener('click', () => navigator.share({ title: 'ScholarSky: a global atlas for the humanities and social sciences', url: $('#sharelink').value }).catch(() => {}));
  $$('#sharepop [data-ex]').forEach(b => b.addEventListener('click', () => { const [w, h] = b.dataset.ex.split('x').map(Number); exportPNG(w, h).catch(e => { $('#sharemsg').textContent = 'Could not draw the image: ' + e.message; }); }));
  $('#unfocus').addEventListener('click', () => setFocus(false));
  $('#showstars').addEventListener('change', e => { S.stars = e.target.checked; stars.visible = S.stars && isDark(); save(); });
  $('#nscale').addEventListener('input', e => { S.nscale = +e.target.value; nsUI(); for (const k in layers) refresh(layers[k]); save(); });
  $('#resetlayout').addEventListener('click', resetLayout);
  $('#themes').innerHTML = Object.entries(THEMES).map(([k, t]) => { const bg = t.v ? `radial-gradient(120% 140% at 80% 0%,${t.v[7]},${t.v[0]} 70%)` : 'linear-gradient(135deg,#f3f1ec 50%,#07080c 50%)', pal = (P => (t.v && !t.dark && P.lcat) || P.cat)(PALS[t.pal || 'Nebula']); return `<button data-th="${k}" aria-pressed="${k === S.theme}"><span class="pv" style="background:${bg}">${pal.slice(0, 6).map(c => `<i style="background:${c};box-shadow:0 0 6px ${c}"></i>`).join('')}</span><small>${esc(t.n)}</small></button>`; }).join('');
  $('#themes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.theme = b.dataset.th; const t = THEMES[S.theme]; if (t.pal) S.pal = t.pal; if (t.glow != null) { S.glow = !!t.glow; $('#glow').checked = S.glow; uni.uGlow.value = S.glow ? 1 : 0; } else { S.glow = true; $('#glow').checked = true; uni.uGlow.value = 1; } $$('#themes button').forEach(x => x.setAttribute('aria-pressed', x === b)); syncUI(); applyTheme(); save(); });
  $('#presets').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; hideWelcome(); stopPlay(); S.yearKeep = null;
    $$('#presets button').forEach(x => x.setAttribute('aria-pressed', x === b));
    const p = { universe: ['universe', 'field', 'all', 0], growing: ['topics', 'growth', 'up', 300], shrinking: ['topics', 'growth', 'down', 0], new: ['topics', 'growth', 'new', 0], cited: ['topics', 'cites', 'all', 300], open: ['topics', 'oa', 'all', 0], humanities: ['topics', 'subject', 'all', 0], time: ['topics', 'field', 'all', 0], kwtrends: ['keywords', 'growth', 'all', 0] }[b.dataset.pre];
    [S.color, S.trend, S.count] = [p[1], p[2], p[3]]; S.subj = 'all'; S.sizeby = 'year'; S.year = 2025;
    S.field = b.dataset.pre === 'humanities' ? String(D.fields.findIndex(f => f.n === 'Arts and Humanities')) : 'ssh';
    presetSig = null; clearLensUI(); setView(p[0]); presetSig = sig(); if (b.dataset.pre === 'time') { S.year = 2000; syncUI(); refresh(); railOpen(true); setTimeout(startPlay, 500); }
  });
  bindTips();
}
let timer = null;
function stopPlay() { if (timer) togglePlay(); }
function startPlay() { stopPlay(); togglePlay(); } // always (re)starts, never pauses
function togglePlay() {
  const btn = $('#play'), icon = p => btn.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${p ? '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>' : '<path d="M7 4l13 8-13 8z"/>'}</svg>`;
  if (timer) { clearInterval(timer); timer = null; icon(false); btn.setAttribute('aria-label', 'Play years'); return; }
  if (S.year >= 2025) S.year = +$('#year').min; S.yearKeep = null;
  icon(true); btn.setAttribute('aria-label', 'Pause');
  const step = () => { yearUI(); refresh(); yearCard(); if (S.year >= 2025) { clearInterval(timer); timer = null; icon(false); btn.setAttribute('aria-label', 'Play years'); } else S.year++; };
  step(); timer = setInterval(step, RM ? 900 : 520);
}

// ---------------- floating windows
const WIN = ['ctrl', 'info', 'theme'];
const MQ_SHEET = matchMedia('(max-width:1000px)'), mobile = () => MQ_SHEET.matches;
let zTop = 0;
function front(id) { WIN.forEach(w => $('#' + w).classList.toggle('front', w === id)); }
function showWin(id) {
  const w = $('#' + id), was = w.classList.contains('open'); w.classList.add('open'); w.classList.remove('min'); front(id); if (id === 'ctrl') requestAnimationFrame(moveTabInd);
  if (mobile()) { WIN.filter(x => x !== id).forEach(x => $('#' + x).classList.remove('open')); $('#fact').classList.remove('open'); railOpen(false); }
  else if (!was) { if (innerWidth < 1100) WIN.filter(x => x !== id && $('#' + x).classList.contains('open')).forEach(x => $('#' + x).classList.add('min')); cascade(w); }
  clampWin(w); syncIcons(); saveWin(id); uiDirty = true;
}
// a window opened at its default place moves beside, not on top of, a window already there
function cascade(w) {
  if (w.style.left) return; const r = w.getBoundingClientRect();
  for (const o of WIN.map(x => $('#' + x)).filter(o => o !== w && o.classList.contains('open') && !o.classList.contains('min'))) {
    const q = o.getBoundingClientRect(); if (!(r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top)) continue;
    const l = q.left - r.width - 12, c = $('#ctrl'), cr = c.classList.contains('open') && c !== o && c !== w ? c.getBoundingClientRect().right + 12 : 8;
    w.style.right = 'auto'; if (l >= cr) { w.style.left = l + 'px'; w.style.top = q.top + 'px'; } else { w.style.left = Math.max(8, q.left - 28) + 'px'; w.style.top = (q.top + 36) + 'px'; }
    return;
  }
}
function hideWin(id, quiet) { $('#' + id).classList.remove('open'); syncIcons(); if (!quiet) saveWin(id); }
function toggleWin(id) { const w = $('#' + id); if (w.classList.contains('open') && !w.classList.contains('min')) hideWin(id); else showWin(id); }
function syncIcons() { $('#bfilters').setAttribute('aria-pressed', $('#ctrl').classList.contains('open')); $('#bthemes').setAttribute('aria-pressed', $('#theme').classList.contains('open')); }
function clampWin(w) {
  if (mobile()) return; let r = w.getBoundingClientRect();
  if (r.width > innerWidth - 16) { w.style.width = (innerWidth - 16) + 'px'; r = w.getBoundingClientRect(); }
  if (w.style.height && r.height > innerHeight - 90) { w.style.height = Math.max(150, innerHeight - 90) + 'px'; r = w.getBoundingClientRect(); }
  // keep the whole panel on screen and clear of the Time and zoom tab when it sits beside it
  const tab = $('#railbtn').getBoundingClientRect(), maxR = (r.bottom > tab.top && r.top < tab.bottom && !document.body.classList.contains('railopen')) ? tab.left - 8 : innerWidth - 8;
  if (!w.style.left && r.right <= maxR && r.left >= 4 && r.bottom <= innerHeight - 8) return;
  const l = Math.max(4, Math.min(r.left, maxR - r.width)), t = Math.max(70, Math.min(r.top, innerHeight - 8 - r.height));
  w.style.left = l + 'px'; w.style.top = t + 'px'; w.style.right = 'auto';
}
function saveWin(id) { if (mobile()) return; const w = $('#' + id), r = w.getBoundingClientRect(); store.set('atlas-win-' + id, JSON.stringify({ l: r.left, t: r.top, w: r.width, h: w.classList.contains('min') ? null : (w.style.height ? r.height : null), min: w.classList.contains('min'), open: w.classList.contains('open') })); }
function loadWin(id) {
  const raw = store.get('atlas-win-' + id); if (!raw || mobile()) return null;
  try { const o = JSON.parse(raw), w = $('#' + id); w.style.left = o.l + 'px'; w.style.top = o.t + 'px'; w.style.right = 'auto'; w.style.width = o.w + 'px'; if (o.h) w.style.height = o.h + 'px'; w.classList.toggle('min', !!o.min); return o; } catch (e) { return null; }
}
function resetLayout() { WIN.forEach(id => { const w = $('#' + id); ['left', 'top', 'right', 'width', 'height'].forEach(k => w.style[k] = ''); w.classList.remove('min'); try { localStorage.removeItem('atlas-win-' + id); } catch (e) {} }); showWin('ctrl'); }
WIN.forEach(id => {
  const w = $('#' + id), h = w.querySelector('.wh');
  w.addEventListener('pointerdown', () => front(id));
  h.querySelector('.wmin').addEventListener('click', () => { w.classList.toggle('min'); h.querySelector('.wmin').setAttribute('aria-label', (w.classList.contains('min') ? 'Expand ' : 'Minimise ') + w.getAttribute('aria-label')); saveWin(id); });
  h.querySelector('.wx').addEventListener('click', () => { hideWin(id); if (id === 'info' && (S.sel || S.hl)) select(null); });
  let drag = null;
  h.addEventListener('pointerdown', e => { if (mobile() || e.target.closest('button')) return; const r = w.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; h.setPointerCapture(e.pointerId); w.style.right = 'auto'; });
  h.addEventListener('pointermove', e => { if (!drag) return; w.style.left = Math.min(innerWidth - 80, Math.max(-w.offsetWidth + 80, e.clientX - drag.dx)) + 'px'; w.style.top = Math.min(innerHeight - 44, Math.max(56, e.clientY - drag.dy)) + 'px'; });
  h.addEventListener('pointerup', () => { if (drag) { drag = null; saveWin(id); } });
  h.addEventListener('dblclick', e => { if (!e.target.closest('button')) h.querySelector('.wmin').click(); });
  new ResizeObserver(() => { if (w.classList.contains('open') && !w.classList.contains('min') && w.style.height) saveWin(id); }).observe(w);
  w.addEventListener('mouseup', () => { if (w.classList.contains('open')) saveWin(id); });
});
function setFocus(on) { document.body.classList.toggle('focus', on); hideTip(); if (on) $('#unfocus').focus(); else $('#bfocus').focus(); }
function save() { store.set('atlas-look', JSON.stringify({ theme: S.theme, pal: S.pal, links: S.links, labels: S.labels, glow: S.glow, stars: S.stars, nscale: S.nscale })); }
function loadLook() {
  try { const o = JSON.parse(store.get('atlas-look') || 'null'); if (!o) return; Object.assign(S, o);
    $('#showlinks').checked = S.links; $('#showlabels').checked = S.labels; $('#glow').checked = S.glow; $('#showstars').checked = S.stars; $('#nscale').value = S.nscale; nsUI(); uni.uGlow.value = S.glow ? 1 : 0;
    $$('#themes button').forEach(x => x.setAttribute('aria-pressed', x.dataset.th === S.theme)); } catch (e) {}
}

// ---------------- theme and resize
let applying = false;
function applyTheme() {
  if (applying) return; applying = true;
  const t = THEMES[S.theme], root = document.documentElement;
  if (t && t.v) { VARS.forEach((k, i) => root.style.setProperty(k, t.v[i])); const want = t.dark ? 'dark' : 'light'; if (root.getAttribute('data-theme') !== want) root.setAttribute('data-theme', want); }
  else { VARS.forEach(k => root.style.removeProperty(k)); const want = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; if (root.getAttribute('data-theme') !== want) root.setAttribute('data-theme', want); } // Match device: follow the device, live
  applying = false;
  renderer.setClearColor(getComputedStyle(document.body).backgroundColor);
  darkNow = isDark(); uni.uRim.value = darkNow ? 0 : 1; $$('#pals button').forEach(b => { const sw = b.querySelector('.sw'); if (sw && PALS[b.dataset.p]) sw.innerHTML = palSw(PALS[b.dataset.p]); });
  stars.visible = S.stars && isDark(); ring.material.color.set(isDark() ? 0xffffff : 0x16131d);
  if (active) { for (const k in layers) if (layers[k] !== active) refresh(layers[k]); refresh(active); }
}
new MutationObserver(() => { if (!applying) applyTheme(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h); camera.aspect = w / h; voApplied = null; applyViewOffset(); camera.updateProjectionMatrix();
  uni.uScale.value = h * renderer.getPixelRatio() / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
}
addEventListener('resize', () => { resize(); uiDirty = true; WIN.forEach(id => { const w = $('#' + id); if (w.classList.contains('open')) clampWin(w); }); });

// ---------------- loop
let last = performance.now(), frames = 0, fpsT = last;
window.__atlas = { fps: 0, S, encodeView, exportPNG, surprise, undoSurprise, startOver, listView, setListMode: m => { listMode = m; }, activeFilters, setView, select: k => k ? goKey(k) : select(null), showCoach, deep: () => DEEP, loadDeep, setLens, gate: g => { LENS_GATE = g; gateLens(); }, loadCuts };
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  const k = RM ? 1 : 1 - Math.pow(.0004, dt);
  if (fly) { const t = Math.min(1, (now - fly.t0) / fly.ms), e = ease(t); camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.c0, fly.c1, e); if (t >= 1) fly = null; }
  controls.update();
  for (const n in layers) layers[n].step(k);
  const tk = S.hover || S.sel, L = active;
  if (tk && L && L.byKey.has(tk)) {
    const i = L.byKey.get(tk), p = L.nodes[i].p, dist = camera.position.distanceTo(v3.set(...p));
    ring.position.set(...p); ring.quaternion.copy(camera.quaternion); ring.scale.setScalar(Math.max(L.cur.size[i] * .5, dist * .006));
    ring.material.opacity += ((S.sel === tk ? .9 : .55) - ring.material.opacity) * k;
  } else ring.material.opacity += (0 - ring.material.opacity) * k;
  ring.visible = ring.material.opacity > .01;
  stars.rotation.y += dt * .004;
  uiTick(now); stepViewOffset(k);
  renderer.render(scene, camera);
  if (ptr && ptr.type === 'mouse' && !down) hover(ptr.x, ptr.y);
  drawLabels(); zoomUI();
  frames++; if (now - fpsT > 1000) { window.__atlas.fps = frames; frames = 0; fpsT = now; }
  requestAnimationFrame(loop);
}

// ---------------- controls: active-filter chips, empty state, counts, presets, resets, Surprise undo, share, journals list, touch copy, keys
const TRN = { up: 'Growing', down: 'Shrinking', new: 'New since 2015' };
const XS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';
let lensOpen = false, presetSig = null, preSurprise = null, curFact = null, listMode = 'items';
const pins = [];
function activeFilters() {
  const a = [];
  if (S.view !== 'universe') {
    if (S.field !== 'ssh') a.push(['field', 'Field', D.fields[+S.field].n]);
    if (S.subj !== 'all') a.push(['subj', 'Subject', D.subs[+S.subj].n]);
    if (S.trend !== 'all') a.push(['trend', 'Show', TRN[S.trend]]);
    if (S.count) a.push(['count', 'How many', 'Top ' + S.count]);
  }
  if (S.color === 'lens' && S.lens) a.push(['lens', 'Colour', lensLabel()]);
  if (S.year !== 2025) a.push(['year', 'Year', String(S.year)]);
  return a;
}
function chipsHTML() {
  const a = activeFilters(); if (!a.length) return '';
  return a.map(([k, lab, v]) => `<button data-rm="${k}" aria-label="Remove ${esc(lab)}: ${esc(v)}" title="${esc(lab)}: ${esc(v)}"><span>${esc(v)}</span>${XS}</button>`).join('') + (a.length > 1 ? '<button class="all" data-rm="all">Clear all</button>' : '');
}
function drawChips() { const el = $('#fchips'); if (!el) return; const h = chipsHTML(); if (el._h !== h) { el._h = h; el.innerHTML = h; } el.hidden = !h; }
function removeFilter(k) {
  const refilter = ['field', 'subj', 'trend', 'count', 'all', 'filters'].includes(k);
  if (k === 'field') { S.field = 'ssh'; S.subj = 'all'; }
  if (k === 'subj') S.subj = 'all';
  if (k === 'trend') S.trend = 'all';
  if (k === 'count') S.count = 0;
  if (k === 'filters') resetFilters();
  if (k === 'year' || k === 'all') { if (timer) togglePlay(); S.year = 2025; }
  if (k === 'all') resetFilters();
  if (k === 'lens' || k === 'all') { if (S.color === 'lens') S.color = 'field'; clearLensUI(); }
  syncUI(); refresh(); if (refilter) { kwPanel(); frame(active, 900); }
  if (S.sel && active.byKey.has(S.sel) && (k === 'year' || k === 'all')) details(active.nodes[active.byKey.get(S.sel)]);
}
document.addEventListener('click', e => {
  const b = e.target.closest('#fchips [data-rm],#fsum [data-rm],#empty [data-rm]'); if (b) { removeFilter(b.dataset.rm); return; }
  if (e.target.closest('#state .yrb')) railOpen(true);
});
function emptyState(n, what) {
  const el = $('#empty'); if (!el) return;
  if (n || S.view === 'universe' || !visNow[S.view]) { el.hidden = true; return; }
  const parts = activeFilters().filter(x => ['field', 'subj', 'trend', 'count'].includes(x[0])).map(x => x[2]);
  el.innerHTML = `<div class="mono">No ${what} match</div><p>${esc(parts.join(' · '))}</p><div class="acts">${S.trend !== 'all' ? '<button class="btn pri" data-rm="trend">Show all trends</button>' : ''}<button class="btn${S.trend === 'all' ? ' pri' : ''}" data-rm="filters">Clear filters</button></div>`;
  el.hidden = false;
}
// how many items each filter option would give, so options that give nothing say 0
const cntCache = {};
function optCounts() {
  const L = active; if (!L || L.name === 'universe') return null;
  const key = L.name + '|' + S.field + '|' + S.subj + '|' + S.trend; if (cntCache[key]) return cntCache[key];
  const tr = { all: 0, up: 0, down: 0, new: 0 }, sb = {}, t0 = S.trend;
  try {
    L.nodes.forEach(nd => {
      if (nd.type === 'anchor' || !inField(nd.f)) return; const r = rec(nd); if (nd.type === 'topic' && !(r.tot > 0)) return;
      const subs = nd.type === 'topic' ? [r.s] : r.subs;
      S.trend = t0; if (trendOk(r)) subs.forEach(x => sb[x] = (sb[x] || 0) + 1);
      if (S.subj === 'all' || subs.includes(+S.subj)) for (const t in tr) { S.trend = t; if (trendOk(r)) tr[t]++; }
    });
  } finally { S.trend = t0; }
  return cntCache[key] = { tr, sb };
}
function optZero() {
  const c = optCounts(); const off = S.view === 'universe';
  $$('#trend button').forEach(b => {
    if (!b.dataset.lab) b.dataset.lab = b.textContent;
    const z = !off && c && c.tr[b.dataset.t] === 0, h = esc(b.dataset.lab) + (z ? ' <small>· 0</small>' : '');
    if (b.innerHTML !== h) b.innerHTML = h;
    b.disabled = off || (z && b.getAttribute('aria-pressed') !== 'true');
    b.setAttribute('aria-label', b.dataset.lab + (z ? ', nothing matches' : ''));
  });
  $$('#subj option').forEach(o => {
    if (o.value === 'all') return; const z = !off && c && !c.sb[+o.value], t = D.subs[+o.value].n + (z ? ' · 0' : '');
    if (o.textContent !== t) o.textContent = t; o.disabled = !!z && o.value !== S.subj;
  });
}
// colour controls
function clearLensUI() { S.lens = null; lensOpen = false; $('#lens').value = ''; $('#lensvw').hidden = true; $('#lensnote').textContent = ''; }
function openMeasures() {
  lensOpen = true; if (S.view === 'keywords') $('#lensnote').textContent = 'Measures are for topics and subjects: choosing one switches to Topics.';
  loadCuts().then(() => { gateLens(); ctlSync(); if (!$('#lenswrap').hidden) $('#lens').focus(); });
}
function ctlSync() {
  const mb = $('#colorby [data-c=lens]');
  if (mb) { mb.setAttribute('aria-pressed', String(S.color === 'lens')); mb.setAttribute('aria-expanded', String(lensOpen || S.color === 'lens')); if (CUTS) mb.hidden = !(CUTS.cover >= LENS_GATE); }
  if (CUTS) gateLens();
  const fn = $('#fnote'); if (fn) fn.hidden = S.view !== 'universe';
}
// starting points lose their highlight once the user changes what they set
const sig = () => [S.view, S.color, S.field, S.subj, S.trend, S.count, S.sizeby, S.lens ? S.lens.k + S.lens.v : ''].join('|');
function presetCheck() { if (presetSig && sig() !== presetSig) { presetSig = null; $$('#presets button').forEach(x => x.setAttribute('aria-pressed', 'false')); } }
// one control back to the starting map
function startOver() {
  if (timer) togglePlay(); hideWelcome();
  resetFilters(); S.color = 'field'; S.sizeby = 'year'; S.year = 2025; clearLensUI();
  $('#fact').classList.remove('open'); preSurprise = null; curFact = null; presetSig = null;
  $$('#presets button').forEach(x => x.setAttribute('aria-pressed', 'false'));
  setView('topics'); selTab($('#t-start'));
}
// Surprise me: remember the view before it, so Undo can put it back
function snapView() { return { view: S.view, color: S.color, lens: S.lens ? { ...S.lens } : null, field: S.field, subj: S.subj, trend: S.trend, count: S.count, year: S.year, sizeby: S.sizeby, sel: S.sel, dtab, info: $('#info').classList.contains('open'), cam: camera.position.toArray(), tgt: controls.target.toArray(), pre: $('#presets button[aria-pressed=true]')?.dataset.pre || null, psig: presetSig }; }
function undoSurprise() {
  const o = preSurprise; $('#fact').classList.remove('open'); curFact = null; preSurprise = null; if (!o) return;
  Object.assign(S, { color: o.color === 'lens' ? 'field' : o.color, field: o.field, subj: o.subj, trend: o.trend, count: o.count, year: o.year, sizeby: o.sizeby }); clearLensUI();
  presetSig = null; setView(o.view, { keepCam: true }); kwPanel();
  if (o.color === 'lens' && o.lens) setLens(o.lens.k, o.lens.v);
  if (o.sel && active.byKey.has(o.sel)) { dtab = o.dtab; select(o.sel, false); if (!o.info) hideWin('info', true); }
  if (o.pre) { $$('#presets button').forEach(x => x.setAttribute('aria-pressed', x.dataset.pre === o.pre)); presetSig = o.psig; }
  const p1 = new THREE.Vector3(...o.cam), c1 = new THREE.Vector3(...o.tgt);
  if (RM) { fly = null; camera.position.copy(p1); controls.target.copy(c1); } else fly = { t0: performance.now(), ms: 900, p0: camera.position.clone(), p1, c0: controls.target.clone(), c1 };
  $('#surprise').focus({ preventScroll: true });
}
const factOn = () => curFact != null && $('#fact').classList.contains('open');
function factCard(fi) {
  const f = D.facts[fi], L = active, i = L.byKey.get(f.focus); let nd = i != null ? L.nodes[i] : null; curFact = fi;
  // a keyword that is not drawn on the map: light its topics and open its card
  if (!nd && /^k\d+$/.test(f.focus) && D.kws[+f.focus.slice(1)]) { const ki = +f.focus.slice(1); lightKeyword(ki); nd = { type: 'kw', i: ki, key: f.focus, name: D.kws[ki].n }; }
  const n = D.facts.length, pos = qi || 1;
  $('#fact').innerHTML = `<button class="x" aria-label="Close fact">${XI}</button><div class="k mono"><span>${esc(f.k)}</span><span class="num">${String(pos).padStart(3, '0')} / ${n}</span></div><p>${esc(f.t)}</p><div class="prog"><i style="width:${(pos / n * 100).toFixed(1)}%"></i></div>
    ${preSurprise ? '<p class="fsub">The map was set up to show this. Undo puts your own view, filters and colours back.</p>' : ''}
    <div class="acts"><button class="btn pri" id="again">Another surprise</button><button class="btn" id="factshare">Share this fact</button>${preSurprise ? '<button class="btn" id="factundo">Undo</button>' : ''}${nd && mobile() ? '<button class="btn" id="factgo">Details</button>' : ''}${nd ? `<a href="${esc(checkUrl(nd))}" target="_blank" rel="noopener">Verify in OpenAlex ${OUT}</a>` : ''}</div>`;
  $('#fact').dataset.key = nd ? nd.key : '';
  $('#fact').classList.add('open');
}
// share and export
const slug = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
function exportName(W, H) {
  const L = active, i = S.sel != null ? L.byKey.get(S.sel) : null;
  const what = i != null ? L.nodes[i].name : S.view === 'universe' ? 'all-research' : S.subj !== 'all' ? D.subs[+S.subj].n : S.field !== 'ssh' ? D.fields[+S.field].n : S.view;
  const tr = S.view !== 'universe' && S.trend !== 'all' ? '-' + slug(TRN[S.trend]) : '';
  const size = { '3840x2160': '4k', '1920x1080': 'hd', '2160x2160': 'square' }[W + 'x' + H] || W + 'x' + H;
  return `scholarsky-${slug(what)}${tr}-${S.year}-${size}.png`;
}
function frameSelFor(W, H) {
  const L = active, keys = S.hl && S.hl.size ? [...S.hl] : S.sel ? [S.sel] : [];
  const pts = keys.map(q => L.byKey.get(q)).filter(i => i != null && L.tgt.size[i] > 0).map(i => L.nodes[i].p); if (!pts.length) return null;
  const save = [camera.position.clone(), controls.target.clone()];
  const c = [0, 1, 2].map(j => pts.reduce((a, p) => a + p[j], 0) / pts.length), r = Math.max(140, ...pts.map(p => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])));
  const fv = THREE.MathUtils.degToRad(camera.fov / 2), fh = Math.atan(Math.tan(fv) * W / H), d = r / Math.sin(Math.min(fv, fh)) * 1.12;
  const dir = camera.position.clone().sub(controls.target).normalize();
  controls.target.set(...c); camera.position.copy(controls.target).add(dir.multiplyScalar(d)); camera.updateMatrixWorld();
  return save;
}
function drawHeadline(x, text, W, k, ink, bg) {
  const fs = 26 * k, lh = fs * 1.22, maxW = Math.min(W * .62, 900 * k), m = 32 * k; x.font = `400 ${fs}px Newsreader`;
  const lines = []; let line = '';
  for (const w of text.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line); if (lines.length > 4) { lines.length = 4; lines[3] = lines[3].replace(/\s*\S+$/, '') + '…'; }
  const h = lines.length * lh + 30 * k; x.globalAlpha = .78; x.fillStyle = bg; x.fillRect(0, 0, maxW + m * 2, h + 12 * k); x.globalAlpha = 1;
  x.fillStyle = ink; x.textBaseline = 'alphabetic'; lines.forEach((l, j) => x.fillText(l, m, 26 * k + fs + j * lh)); x.textBaseline = 'middle';
  return h + 40 * k;
}
function shareFill() {
  const t = $('#sharetitle'); if (!t) return; const L = active, i = S.sel != null ? L.byKey.get(S.sel) : null;
  t.value = factOn() ? D.facts[curFact].t : i != null ? L.nodes[i].name + ', ' + S.year : '';
  const hasSel = !!(S.sel || (S.hl && S.hl.size)); const sb = $('#shareframe [data-fr=sel]'); sb.disabled = !hasSel;
  $$('#shareframe button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.fr === (hasSel && factOn() ? 'sel' : 'view'))));
}
const shareOpts = () => ({ headline: ($('#sharetitle')?.value || '').trim(), frame: $('#shareframe [aria-pressed=true]')?.dataset.fr || 'view' });
let prevT = null, prevN = 0;
function sharePreview() {
  clearTimeout(prevT); prevT = setTimeout(async () => {
    const n = ++prevN, im = $('#sharethumb'); if (!im || !$('#sharepop').classList.contains('open')) return;
    try { const url = await exportPNG(960, 540, { ...shareOpts(), preview: true }); if (n === prevN) { im.src = url; im.hidden = false; } } catch (e) { im.hidden = true; }
  }, 250);
}
$('#sharetitle')?.addEventListener('input', sharePreview);
$('#shareframe')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; $$('#shareframe button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); sharePreview(); });
// the download buttons pass the title and framing (replaces the plain handler bound in setupControls)
document.addEventListener('click', e => {
  const b = e.target.closest('#sharepop [data-ex]'); if (!b) return; e.stopImmediatePropagation();
  const [w, h] = b.dataset.ex.split('x').map(Number); exportPNG(w, h, shareOpts()).catch(er => { $('#sharemsg').textContent = 'Could not draw the image: ' + er.message; });
}, true);
// list view: what is on screen, or the journals pooled over the topics in the current filter, with pin to compare
function listModeHTML() { return `<div class="seg" id="lmode" style="margin:4px 0 12px"><button data-lm="items" aria-pressed="${listMode === 'items'}">On screen</button><button data-lm="journals" aria-pressed="${listMode === 'journals'}">Journals in this filter</button></div>`; }
function journalList() {
  const el = $('#infobody'); $('#infotitle').textContent = 'List view'; showWin('info');
  if (!DEEP) { el.innerHTML = listModeHTML() + '<div class="skel"></div><div class="skel"></div>'; loadDeep().then(() => { if (listMode === 'journals') journalList(); }).catch(() => { el.innerHTML = listModeHTML() + '<p class="note">The journal lists could not load. Check your connection and try again.</p>'; }); return; }
  const L = layers.topics, vis = S.view === 'topics' && visNow.topics ? visNow.topics : visibleSet(L), agg = new Map(); let nt = 0, cov = 0, tot = 0;
  L.nodes.forEach((nd, i) => { if (!vis[i]) return; nt++; const o = DEEP.g.t[nd.i]; if (!o) return; cov++; tot += o.nj || 0; o.j.forEach(([x, c]) => { const a = agg.get(x) || [0, 0]; a[0] += c; a[1]++; agg.set(x, a); }); });
  const subj = S.subj !== 'all' ? +S.subj : null;
  let rows = [...agg].map(([x, [c, t]]) => ({ x, c, t, J: DEEP.S[x] }));
  rows.sort(jsort === 'papers' ? (a, b) => b.c - a.c : (a, b) => (b.J[jsort] ?? -1) - (a.J[jsort] ?? -1)); rows = rows.slice(0, 30);
  const mx = Math.max(1, ...rows.map(r => r.c));
  const scope = S.subj !== 'all' ? D.subs[+S.subj].n : S.field !== 'ssh' ? D.fields[+S.field].n : 'Social sciences and humanities';
  const cmp = pins.filter(x => DEEP.S[x]);
  const cell = (x, f) => cmp.map(j => `<td>${f(DEEP.S[j], agg.get(j))}</td>`).join('');
  const cmpHTML = cmp.length ? `<div class="sec cmp"><div class="mono"><span>Compare</span><button class="lnk" data-pinclear="1">Clear</button></div><div class="cmpw"><table><thead><tr><th></th>${cmp.map(j => `<th><button class="lnk" data-ent="S:${j}">${esc(DEEP.S[j].n)}</button></th>`).join('')}</tr></thead><tbody>
    <tr><th>Papers here</th>${cell(0, (J, a) => a ? fmt(a[0]) : '–')}</tr><tr><th>Topics here</th>${cell(0, (J, a) => a ? a[1] : '–')}</tr><tr><th>h-index</th>${cell(0, J => J.h ?? '–')}</tr><tr><th>2-yr cites / paper</th>${cell(0, J => J.c2 ?? '–')}</tr><tr><th>Works</th>${cell(0, J => fmt(J.w || 0))}</tr><tr><th>Open access</th>${cell(0, J => J.oa ? 'Yes' : 'No')}</tr><tr><th>In DOAJ</th>${cell(0, J => J.doaj ? 'Yes' : 'No')}</tr><tr><th>APC</th>${cell(0, J => J.apc != null ? '$' + J.apc.toLocaleString('en') : '–')}</tr>${subj != null ? `<tr><th>Atlas quartile</th>${cell(0, J => J.q && J.q[subj] ? 'Q' + J.q[subj][0] : '–')}</tr>` : ''}
    </tbody></table></div>${cmp.length < 2 ? '<p class="note">Pin one or two more journals to compare them side by side.</p>' : ''}</div>` : '';
  const sw = `<div class="seg three" style="margin:8px 0 2px">${[['papers', 'Most papers'], ['h', 'h-index'], ['c2', 'Citations / paper']].map(([k, n]) => `<button data-jsort="${k}" aria-pressed="${jsort === k}">${n}</button>`).join('')}</div>`;
  el.innerHTML = listModeHTML() + `<div class="dk mono">Journals in this filter</div><h2>${esc(scope)}</h2><p class="desc">Pooled from the 10 leading journals of each of the ${cov.toLocaleString('en')} topics in this filter${cov < nt ? ` (${nt - cov} more topics have no journal list yet)` : ''}, papers 2015–2025. A short list, not a complete one. Pin up to 3 to compare.</p>` + cmpHTML + sw +
    (rows.length ? rows.map((r, n) => `<div class="jrow"><button class="er" data-ent="S:${r.x}"><span class="rk">${n + 1}</span><span><b>${esc(r.J.n)}${subj != null ? qBadge(r.J, subj) : ''}</b><small>${esc(r.J.pub || 'Publisher not recorded')}${r.J.h != null ? ' · h-index ' + r.J.h : ''}${r.J.c2 != null ? ' · ' + r.J.c2 + ' cites / paper' : ''} · ${r.t} topic${r.t > 1 ? 's' : ''}</small></span><span class="v">${fmt(r.c)}<small>papers</small></span><span class="bar"><i style="width:${(r.c / mx * 100).toFixed(1)}%"></i></span></button><button class="pin" data-pin="${r.x}" aria-pressed="${pins.includes(r.x)}" aria-label="${pins.includes(r.x) ? 'Unpin' : 'Pin to compare'}: ${esc(r.J.n)}">${pins.includes(r.x) ? 'Pinned' : 'Pin'}</button></div>`).join('') : '<p class="note">No journals recorded for the topics in this filter.</p>');
  el.scrollTop = 0;
}
$('#info').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.lm) { listMode = b.dataset.lm; listView(); return; }
  if (b.dataset.pin) { const x = +b.dataset.pin, k = pins.indexOf(x); if (k >= 0) pins.splice(k, 1); else { if (pins.length >= 3) pins.shift(); pins.push(x); } journalList(); return; }
  if (b.dataset.pinclear) { pins.length = 0; journalList(); return; }
  if (b.dataset.jsort && listMode === 'journals' && $('#lmode')) { jsort = b.dataset.jsort; journalList(); }
});
// touch devices: tap and pinch wording instead of hover, scroll and keyboard hints
const TOUCH = matchMedia('(hover:none) and (pointer:coarse)').matches;
if (TOUCH) {
  $$('[data-touch]').forEach(el => { el.innerHTML = el.dataset.touch; });
  $$('[data-tip]').forEach(el => { el.dataset.tip = el.dataset.tip.replace(/\s*(Key|Keys|Shortcut): [^.]*\.?$/, '').replace(/\s*Press H to switch\./, '').replace(/drag the corner to resize\./, 'tap again to open it.').trim(); });
  const fq = $('#howto > div > p'); if (fq) fq.innerHTML = fq.innerHTML.replace('Click a question', 'Tap a question');
}
// more keys: 1 2 3 views, E Explore, L list, R re-centre
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !D || !active) return;
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName) || $('.modal.open')) return;
  const k = e.key.toLowerCase();
  if (k === '1' || k === '2' || k === '3') { e.preventDefault(); hideWelcome(); $$('#presets button').forEach(x => x.setAttribute('aria-pressed', 'false')); setView(SV[+k - 1]); }
  else if (k === 'e') { e.preventDefault(); toggleWin('ctrl'); }
  else if (k === 'l') { e.preventDefault(); listView(); }
  else if (k === 'r') { e.preventDefault(); $('#reset').click(); }
});

// ---------------- start
(async () => { try {
  D = await load();
  buildLayers(); resize(); setupControls(); loadLook(); makeIndex(); shuffle();
  applyTheme();
  const wc = loadWin('ctrl'); if (!wc || wc.open) { if (!mobile()) showWin('ctrl'); } loadWin('info'); const wt = loadWin('theme'); if (wt && wt.open && !mobile()) showWin('theme');
  active = layers.topics; layers.topics.opT = 1; syncUI(); refresh(); kwPanel(); nsUI();
  { const tb = $(`.ptabs button[data-pane="${(activeFilters().length ? store.get('atlas-tab') : null) || 'start'}"]`); if (tb) selTab(tb); }
  if (document.fonts) document.fonts.ready.then(() => { moveInd(); moveTabInd(); });
  if (mobile()) $('#search').placeholder = 'Search';
  addEventListener('resize', () => { moveInd(); moveTabInd(); });
  camera.position.set(600, 1100, 4200); controls.target.set(0, 0, 0);
  requestAnimationFrame(loop);
  const shared = location.hash.startsWith('#v=') && applyHash();
  // short links from the API and MCP server: '#s=t123' (topic), '#s=s12' (subject), '#s=k5' (keyword) open that card
  const short = !shared && (location.hash.match(/^#s=([tsk]\d+)$/) || [])[1];
  if (short && layers.topics.byKey.has(short) || short && layers.universe?.byKey.has(short) || short && layers.keywords?.byKey.has(short)) { store.set('atlas-welcomed', '1'); setTimeout(() => goKey(short), 300); }
  else if (!shared) frame(active, RM ? 0 : 2600); else store.set('atlas-welcomed', '1');
  $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 650);
  cvs.style.cursor = 'grab';
  if (!store.get('atlas-welcomed')) setTimeout(showCoach, RM ? 0 : 2200);
} catch (err) { $('#loadmsg').textContent = 'ScholarSky could not load: ' + err.message; console.error(err); } })();
