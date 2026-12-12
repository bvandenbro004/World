// ============================================================================
// Trees and shrubs (ADR 0010, WORLD-32 scope extended): one parametric woody-plant builder for every species the
// region lists, four LODs per species (L0 <= 60 m, L1 <= 150 m, L2 <= 600 m, L3 to the edge-tree radius), crowns as
// opaque lobed hulls (no cut-outs), variants by the instance hash in the vertex shader.
// Placement: the world is cut into 126 m tiles of 18 x 18 cells of 7 m; a compute pass fills a tile's slots the
// first time it comes within the edge-tree radius, asking the region's treeAt(cell) (which calls the terrain
// generator at the candidate, so trees and the canopy shell agree). Every frame a cull pass sorts the resident
// trees into per-species, per-LOD lists with indirect draws: interior wood trees only within the near radius
// (the canopy shell carries them beyond), edge trees, singles, rows and shrubs further out. Static lines (poplars)
// sit in a fixed tail of the pool and are drawn to the haze.
// ============================================================================
import { BU, SS } from '../core/gpu.js';
import { Mesh, VB20, hexc } from '../core/mesh.js';
import { QL } from '../quality/quality.js';
import { W_FRAME } from '../render/common.js';
import { W_HASH } from '../core/hash.js';

export const TILE_CELLS = 18, TCELL = 7, TILE = TILE_CELLS * TCELL, PER_TILE = TILE_CELLS * TILE_CELLS, NLOD = 4, STATIC_N = 512;
const LODCAP = [1536, 6144, 12288, 16384];

// ---------------------------------------------------------------- the builder (unit height; the instance scales by H)
function rnd(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) >>> 8) / 16777216; }
function buildSpecies(P, lod, seed) {
  const m = new Mesh(), r = rnd(seed * 977 + lod * 13 + 7);
  const segs = [8, 6, 4, 3][lod], sub = [2, 1, 1, 0][lod];
  const bark = [0, 0, 0], tr = P.trunk;
  const leafTint = (k) => [0.5 * k, 0.5 * k, 0.5 * k];
  const moss = (f, n) => [Math.max(0, -n[2]) * (1 - f) * 0.9, 0, 0];
  const lump = (s, a) => (n) => a * (Math.sin(5.1 * n[0] + s) * Math.sin(4.7 * n[1] + 2 * s) * Math.sin(5.3 * n[2] + 3 * s) + 0.5 * Math.sin(11 * n[0] + 3 * s) * Math.sin(10 * n[2] + s));
  const top = P.form === 'pollard' ? P.base : P.base + (1 - P.base) * 0.4;
  if (P.form === 'log') {
    m.tube([-4.5, 0.3, 0], [4.5, 0.32, 0.2], 0.33, 0.22, segs, bark, { rings: lod ? 2 : 5, colAt: (f, n) => [n[1] > 0.3 ? 0.9 : 0.3, 0, 0], ao: () => 0.7 });
    return m;
  }
  const H = 1, nst = lod >= 2 ? Math.min(P.stems, 2) : P.stems;
  for (let s = 0; s < nst; s++) {
    const a = r() * 6.283, lean = nst > 1 ? 0.06 + 0.08 * r() : 0.015;
    const t1 = [Math.cos(a) * lean, top * H * (nst > 1 ? 0.95 : 1), Math.sin(a) * lean];
    const knob = P.form === 'pollard' || P.form === 'snag' ? (f, ang) => 0.12 * Math.sin(ang * 3 + f * 9) * Math.sin(f * 13) : null;
    m.tube([0, -0.02, 0], t1, tr * (nst > 1 ? 0.75 : 1), tr * 0.62, segs, bark, { rings: lod ? 2 : 4, colAt: moss, ao: (f) => 0.55 + 0.45 * f, knob });
  }
  if (P.form === 'snag') {
    for (let k = 0; k < P.limbs; k++) { const a = r() * 6.28, y = 0.5 + 0.35 * r(); m.tube([0, y, 0], [Math.cos(a) * 0.14, y + 0.1, Math.sin(a) * 0.14], tr * 0.35, tr * 0.18, 4, bark, { colAt: moss }); }
    return m;
  }
  const rw = P.wid / 2, cb = P.base, ch = (1 - cb) / 2, cy = cb + ch;
  // leaf masses: many separate, flattened, lumpy clusters with gaps between them (sky and branches show through),
  // each on a twig from a limb; fewer and larger clusters further out (L0 16, L1 8, L2 5, L3 3)
  const csub = lod < 2 ? 1 : 0;
  // each cluster's normals lean toward the whole crown's outward direction, so the crown lights as one broken
  // mass (lit top and sun side, shaded underside) while each cluster still shows its own rounded edge
  const cluster = (c, rr, k, ao) => {
    const b0 = m.nv;
    m.ellipsoid(c, rr, csub, leafTint(k), { part: 255, disp: lod < 3 ? lump(r() * 6, lod ? 0.14 : 0.2) : null, ao: (n) => ao * (0.55 + 0.45 * (0.5 + 0.5 * n[1])) });
    for (let v = b0; v < m.nv; v++) {
      const o = v * 11, d = [m.v[o] / rw, (m.v[o + 1] - cy) / Math.max(ch, 0.1), m.v[o + 2] / rw], dl = Math.hypot(d[0], d[1], d[2]) || 1;
      const n = [m.v[o + 3] * 0.55 + 0.45 * d[0] / dl, m.v[o + 4] * 0.55 + 0.45 * d[1] / dl, m.v[o + 5] * 0.55 + 0.45 * d[2] / dl], nl = Math.hypot(n[0], n[1], n[2]) || 1;
      m.v[o + 3] = n[0] / nl; m.v[o + 4] = n[1] / nl; m.v[o + 5] = n[2] / nl;
    }
  };
  const twig = (from, to, r0) => { if (lod < 2) m.tube(from, to, r0, r0 * 0.35, lod ? 3 : 4, bark, { colAt: moss, ao: () => 0.6 }); };
  if (P.form === 'pollard') {
    // knobbly head on the short trunk, then a fan of shoot clumps splaying up and out, with the shoots showing
    m.ellipsoid([0, top, 0], [tr * 1.25, tr * 0.9, tr * 1.25], Math.min(sub, 1), bark, { disp: (n) => 0.25 * Math.sin(n[0] * 7) * Math.sin(n[2] * 6), ao: () => 0.8 });
    const n = [11, 7, 4, 3][lod];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283 + r() * 0.7, d = rw * (lod >= 2 ? 0.2 + 0.35 * r() : 0.35 + 0.55 * r()), up = lod >= 2 ? 0.08 + 0.18 * r() : 0.18 + 0.38 * r(), c = [Math.cos(a) * d, top + up, Math.sin(a) * d];
      twig([Math.cos(a) * tr * 0.6, top + 0.02, Math.sin(a) * tr * 0.6], [c[0] * 0.9, c[1] - 0.05, c[2] * 0.9], tr * 0.22);
      const s0 = rw * (0.2 + 0.1 * r()) * (lod >= 2 ? 1.9 : 1);
      cluster(c, [s0, s0 * (1.0 + 0.5 * r()), s0], 0.8 + 0.35 * r(), 0.75 + 0.25 * (d / rw));
    }
    return m;
  }
  // the crown's envelope by form: centre height, radius at a height fraction, and how many clusters
  const shape = {
    round: { y0: cb + ch * 0.1, y1: 1, R: (f) => rw * Math.sqrt(Math.max(0.05, 1 - (2 * f - 1) ** 2)) * 1.05, N: [16, 8, 5, 3], k: 1.5 },
    open: { y0: cb, y1: 1, R: (f) => rw * Math.sqrt(Math.max(0.05, 1 - (2 * f - 1) ** 2)) * 1.1, N: [14, 8, 5, 3], k: 1.25 },
    conic: { y0: cb, y1: 1, R: (f) => rw * (1.05 - 0.9 * f), N: [14, 8, 5, 3], k: 1.4 },
    column: { y0: cb, y1: 1, R: (f) => rw * (1.15 - 0.7 * f) * Math.min(1, 0.4 + f * 3), N: [14, 8, 5, 3], k: 1.5 },
    bush: { y0: 0.08, y1: 1, R: (f) => rw * Math.sqrt(Math.max(0.1, 1 - (1.6 * f - 0.6) ** 2)), N: [12, 7, 4, 3], k: 1.45 },
  }[P.form] || null;
  const S = shape || { y0: cb, y1: 1, R: () => rw, N: [12, 7, 4, 3], k: 1.3 };
  const N = S.N[lod];
  const Rm = Math.max(rw, (S.y1 - S.y0) / 2);
  // a leader up into the crown so the trunk reads among the clusters
  if (lod < 2 && P.form !== 'bush') m.tube([0, top * 0.98, 0], [(r() - 0.5) * 0.03, S.y0 + (S.y1 - S.y0) * 0.7, (r() - 0.5) * 0.03], tr * 0.6, tr * 0.18, Math.max(3, segs - 2), bark, { colAt: moss });
  // main limbs: from the trunk out toward groups of clusters
  const nl = lod === 0 ? Math.max(3, P.limbs + 2) : lod === 1 ? Math.max(2, P.limbs) : 0;
  const limbs = [];
  for (let k = 0; k < nl; k++) {
    const a = (k / nl) * 6.283 + r() * 0.8, f = 0.25 + 0.5 * r(), y = S.y0 + (S.y1 - S.y0) * f, R = S.R(f) * 0.6;
    const from = [0, Math.min(top, cb) * (0.85 + 0.15 * r()) + (P.form === 'bush' ? 0 : 0.02), 0], to = [Math.cos(a) * R, y, Math.sin(a) * R];
    if (P.form !== 'bush') m.tube(from, to, tr * 0.5, tr * 0.2, Math.max(3, segs - 3), bark, { colAt: moss, bend: (t) => [0, Math.sin(t * 3.14) * 0.03, 0] });
    limbs.push(P.form === 'bush' ? [Math.cos(a) * R * 0.3, 0.05, Math.sin(a) * R * 0.3] : to);
  }
  // clusters on a jittered spiral over the envelope's outer shell (0.55-0.95 of its radius), so the crown has an
  // uneven, broken outline with holes, not a closed ball
  const sz = S.k * Math.sqrt(rw * Rm) / Math.sqrt(N) * (lod >= 2 ? 1.2 : 1);
  for (let k = 0; k < N; k++) {
    const f = Math.min(0.97, Math.max(0.03, (k + 0.5) / N + (r() - 0.5) * 0.12));
    const y = S.y0 + (S.y1 - S.y0) * f, a = k * 2.39996 + r() * 0.9, R = S.R(f) * (lod >= 2 ? 0.3 + 0.35 * r() : 0.55 + 0.4 * r());
    const c = [Math.cos(a) * R, y + (r() - 0.5) * 0.05, Math.sin(a) * R];
    const s0 = sz * (0.75 + 0.5 * r()), rr = [s0, s0 * (0.7 + 0.25 * r()), s0 * (0.8 + 0.4 * r())];
    // outer and upper clusters are lit; inner and lower ones sit in the crown's own shade
    const out = Math.min(1, R / Math.max(S.R(f), 1e-3)), ao = 0.55 + 0.3 * out + 0.15 * f;
    cluster(c, rr, 0.82 + 0.36 * r(), ao);
    if (limbs.length) { let best = limbs[0], bd = 1e9; for (const L of limbs) { const d = (L[0] - c[0]) ** 2 + (L[1] - c[1]) ** 2 + (L[2] - c[2]) ** 2; if (d < bd) { bd = d; best = L; } }
      twig(best, [c[0] * 0.92, c[1] - rr[1] * 0.4, c[2] * 0.92], tr * 0.2); }
  }
  return m;
}

// ---------------------------------------------------------------- shaders
const W_TREECOMMON = /*wgsl*/`
struct TOut { @builtin(position) pos: vec4f, @location(0) rel: vec3f, @location(1) n: vec3f, @location(2) col: vec4f, @location(3) cur: vec4f, @location(4) prev: vec4f, @location(5) lp: vec3f, @location(6) @interpolate(flat) sp: u32, @location(7) mk: vec2f }
@group(1) @binding(0) var<storage, read> ti: array<vec4f>;
@group(1) @binding(1) var<uniform> tb: vec4u;
fn rotY(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }
// whole-crown sway in the shared wind; leaf flutter only near
fn sway(lp: vec3f, H: f32, t: f32, ph: f32) -> vec3f {
  let wd = normalize(u.wind.xy + vec2f(1e-4));
  let s = u.wind.z / 6.0;
  let k = lp.y * lp.y * H * (0.012 + 0.01 * s);
  let g = 0.6 + 0.4 * sin(t * 0.7 + ph) + 0.25 * sin(t * 1.9 + ph * 2.3);
  return vec3f(wd.x, 0.0, wd.y) * k * g * s + vec3f(sin(t * 2.3 + ph * 5.0 + lp.x * 9.0), 0.0, cos(t * 2.1 + lp.z * 9.0)) * 0.004 * H * k * 4.0;
}
fn place(lp: vec3f, a: vec4f, b: vec4f, t: f32) -> vec3f {
  let hsh = b.y; let H = a.w;
  // per instance: uneven crown proportions, a lean that grows with height (wet-ground trees lean more)
  let sx = 0.8 + 0.4 * fract(hsh * 7.13); let sz = 0.8 + 0.4 * fract(hsh * 3.71);
  var q = rotY(vec3f(lp.x * sx, lp.y * (0.92 + 0.16 * fract(hsh * 5.3)), lp.z * sz), hsh * 6.2831853) * H;
  let sp = u32(b.x);
  let lean = select(0.035, 0.11, sp == 5u || sp == 6u || sp == 7u || sp == 4u) * fract(hsh * 11.7);
  let la = fract(hsh * 19.3) * 6.2831853;
  q += vec3f(cos(la), 0.0, sin(la)) * lean * lp.y * lp.y * H;
  q += sway(lp, H, t, hsh * 40.0);
  return a.xyz + q;
}
`;
function treeShader(region) {
  return W_FRAME + region.W_SURF + W_TREECOMMON + /*wgsl*/`
@vertex fn vs(@location(0) pos: vec3f, @location(1) nrm: vec4f, @location(2) col: vec4f, @builtin(instance_index) ii: u32) -> TOut {
  let k = (tb.x + ii) * 2u;
  let a = ti[k]; let b = ti[k + 1u];
  let wp = place(pos, a, b, u.cam.w);
  let pp = place(pos, a, b, u.cam.w - u.camPrev.w);
  var o: TOut;
  let rel = wp - u.cam.xyz;
  o.pos = u.vp * vec4f(curve(rel), 1.0);
  o.cur = u.vpNJ * vec4f(curve(rel), 1.0);
  o.prev = u.vpPrev * vec4f(curve(pp - u.camPrev.xyz), 1.0);
  o.rel = rel; o.n = rotY(nrm.xyz, b.y * 6.2831853);
  // per-instance hue and value of the leaves (a few percent, so a wood is not one green)
  let hv = vec3f(fract(b.y * 23.1), fract(b.y * 41.7), fract(b.y * 13.3)) - 0.5;
  o.col = vec4f(select(col.rgb, col.rgb * (vec3f(1.0) + vec3f(0.1 * hv.x, 0.06 * hv.x, -0.12 * hv.y) + 0.14 * hv.z), col.a > 0.5), col.a);
  o.mk = vec2f(select(0.0, 1.0, col.a > 0.5), nrm.w);
  o.lp = vec3f(pos.x * a.w, pos.y * a.w, pos.z * a.w) + vec3f(b.y * 97.0, 0.0, b.y * 41.0);
  o.sp = u32(b.x);
  return o;
}
@fragment fn fs(i: TOut) -> FOut {
  let isLeaf = i.mk.x > 0.5;
  var n = normalize(i.n);
  var alb: vec3f;
  var occ = clamp(i.mk.y, 0.25, 1.0);
  let dist = length(i.rel);
  if (isLeaf) {
    // leaf clusters of 0.3-0.6 m: shading and normals at a frequency the upscaler can hold
    let f = clamp(1.0 - dist / 120.0, 0.0, 1.0);
    let c1 = vnoise3(i.lp * 1.9); let c2 = vnoise3(i.lp * 4.3 + 7.0);
    n = normalize(n + (vec3f(c1, c2, vnoise3(i.lp * 2.3 + 3.0)) - 0.5) * 1.6 * f);
    alb = gradeLeaf(leafCol(i.sp) * i.col.rgb * 2.0 * (0.8 + 0.4 * mix(0.5, c1, f)));
    occ *= mix(1.0, 0.7 + 0.5 * c2, f);
    // close up: leaf-scale mottling, dark pockets between leaf sprays and lighter leaf faces
    let f2 = clamp(1.0 - dist / 70.0, 0.0, 1.0); let c3 = vnoise3(i.lp * 8.5 + 2.0);
    occ *= mix(1.0, 0.5 + 0.65 * smoothstep(0.28, 0.62, c3), f2);
    alb *= mix(1.0, 0.9 + 0.25 * vnoise3(i.lp * 17.0), f2);
  } else {
    let mo = i.col.r;
    alb = mix(barkCol(i.sp), vec3f(0.06, 0.075, 0.03), mo * 0.8) * (0.85 + 0.3 * vnoise3(i.lp * vec3f(3.0, 0.7, 3.0)));
    // birch: dark horizontal marks and blackened foot on the off-white bark
    if (i.sp == 4u) { let mk = step(0.62, vnoise3(i.lp * vec3f(2.5, 9.0, 2.5))) * 0.8 + 0.25 * vnoise3(i.lp * vec3f(0.9, 0.4, 0.9)) + (1.0 - smoothstep(0.0, 1.2, i.lp.y)); alb = mix(alb, vec3f(0.035, 0.032, 0.03), clamp(mk, 0.0, 0.85)); }
    n = normalize(n + (vnoise3(i.lp * vec3f(6.0, 1.5, 6.0)) - 0.5) * 0.5);
  }
  let sh = shadowAt(i.rel, n, true);
  var col = light(alb, n, i.rel, sh, occ) * interiorF(i.rel, n);
  if (isLeaf) { col += alb * u.sunCol.rgb * max(dot(normalize(i.rel), u.sun.xyz), 0.0) * 0.25 * sh * occ; }
  var o: FOut;
  o.c = vec4f(applyFog(col, curve(i.rel), i.pos.xy), 1.0);
  o.v = vel(i.cur, i.prev);
  return o;
}
`;
}
function treeShadowShader(region) {
  return W_FRAME + W_TREECOMMON + /*wgsl*/`
@group(2) @binding(0) var<uniform> cas: vec4u;
@vertex fn vs(@location(0) pos: vec3f, @location(1) nrm: vec4f, @location(2) col: vec4f, @builtin(instance_index) ii: u32) -> @builtin(position) vec4f {
  let k = (tb.x + ii) * 2u;
  let wp = place(pos, ti[k], ti[k + 1u], u.cam.w);
  return u.sh[cas.x] * vec4f(wp - u.cam.xyz, 1.0);
}
`;
}
// tile fill and cull (compute). The region gives treeAt(cell) -> TreeR in W_TREES (it may call gen()).
function treeCompute(region) {
  return region.W_GEN + region.W_TREES + `
struct TP { n: vec4u, t: array<vec4i, 32> }
@group(0) @binding(0) var<uniform> tp: TP;
@group(0) @binding(1) var<storage, read_write> pool: array<vec4f>;
@compute @workgroup_size(8, 8) fn fill(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= ${TILE_CELLS}u || id.y >= ${TILE_CELLS}u || id.z >= tp.n.x) { return; }
  let t = tp.t[id.z];
  let c = t.xy * ${TILE_CELLS} + vec2i(id.xy);
  let r = treeAt(c);
  let k = (u32(t.z) * ${PER_TILE}u + id.y * ${TILE_CELLS}u + id.x) * 2u;
  pool[k] = r.a; pool[k + 1u] = r.b;
}
`;
}
const W_CULL = W_HASH + `
struct CU { cam: vec4f, origin: vec4f, planes: array<vec4f, 4>, dist: vec4f, n: vec4u }
@group(0) @binding(0) var<uniform> cu: CU;
@group(0) @binding(1) var<storage, read> pool: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> inst: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> args: array<atomic<u32>>;
const LODCAP = array<u32, 4>(${LODCAP.join('u, ')}u);
const SPSTRIDE: u32 = ${LODCAP.reduce((a, b) => a + b)}u;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= cu.n.x) { return; }
  let a = pool[id.x * 2u]; let b = pool[id.x * 2u + 1u];
  if (a.w <= 0.0) { return; }
  let p = vec3f(a.x - cu.origin.x, a.y, a.z - cu.origin.y);
  let rel = p - cu.cam.xyz;
  let d = length(rel);
  let sp = u32(b.x); let fl = u32(b.z);
  let interior = (fl & 1u) != 0u; let isStatic = (fl & 2u) != 0u; let small = (fl & 4u) != 0u;
  if (interior && d > cu.dist.y) { return; }
  if (small && d > cu.dist.z) { return; }
  if (!isStatic && d > cu.dist.w) { return; }
  if (isStatic && d > 14000.0) { return; }
  let rad = a.w * 0.7 + 3.0;
  let c = rel + vec3f(0.0, a.w * 0.5, 0.0);
  for (var k = 0; k < 4; k++) { if (dot(cu.planes[k].xyz, c) + cu.planes[k].w < -rad) { return; } }
  var lod = 3u;
  if (d < cu.dist.x) { lod = 0u; } else if (d < cu.dist.y) { lod = 1u; } else if (d < cu.dist.z) { lod = 2u; }
  let bucket = sp * 4u + lod;
  let slot = atomicAdd(&args[bucket * 5u + 1u], 1u);
  if (slot >= LODCAP[lod]) { atomicSub(&args[bucket * 5u + 1u], 1u); return; }
  var base = sp * SPSTRIDE; for (var l = 0u; l < lod; l++) { base += LODCAP[l]; }
  let o = (base + slot) * 2u;
  inst[o] = vec4f(p, a.w);
  inst[o + 1u] = vec4f(b.x, b.y, f32(lod), 0.0);
}
`;

export function createTrees(G, frameBGL, region, fmt) {
  const { device } = G, sps = region.SPECIES, NS = sps.length;
  // meshes: every species x LOD in one vertex / index buffer
  const all = new Mesh(), ranges = [];
  sps.forEach((P, s) => { ranges[s] = []; for (let l = 0; l < NLOD; l++) { const m = buildSpecies(P, l, s + 1); const fi = all.i.length, bv = all.nv; all.add(m); ranges[s][l] = [m.i.length, fi, bv]; } });
  // indices were offset by add(); store firstIndex and baseVertex 0 (indices already absolute)
  const pk = all.pack();
  const vb = G.mkBuf(pk.vb.byteLength, BU.VERTEX, pk.vb), ib = G.mkBuf(pk.ib.byteLength, BU.INDEX, pk.ib);
  const NTI = 2 * Math.ceil(QL.treeEdge / TILE) + 2;
  const POOLN = NTI * NTI * PER_TILE + STATIC_N;
  const pool = G.mkBuf(POOLN * 32, BU.STORAGE);
  const SPSTRIDE = LODCAP.reduce((a, b) => a + b);
  const inst = G.mkBuf(NS * SPSTRIDE * 32, BU.STORAGE);
  const NB = NS * NLOD;
  const args = G.mkBuf(NB * 20, BU.STORAGE | BU.INDIRECT);
  const ARGS0 = new Uint32Array(NB * 5);
  for (let s = 0; s < NS; s++) for (let l = 0; l < NLOD; l++) { const o = (s * NLOD + l) * 5, r = ranges[s][l]; ARGS0[o] = r[0]; ARGS0[o + 2] = r[1]; }
  // per-bucket base index, as a dynamically offset uniform
  const bucketU = G.mkBuf(NB * 256, BU.UNIFORM);
  const bu = new Uint32Array(NB * 64);
  for (let s = 0; s < NS; s++) { let base = s * SPSTRIDE; for (let l = 0; l < NLOD; l++) { bu[(s * NLOD + l) * 64] = base; bu[(s * NLOD + l) * 64 + 1] = s; base += LODCAP[l]; } }
  G.Q.writeBuffer(bucketU, 0, bu);
  // pipelines
  const bglI = device.createBindGroupLayout({ entries: [
    { binding: 0, visibility: SS.VERTEX, buffer: { type: 'read-only-storage' } },
    { binding: 1, visibility: SS.VERTEX, buffer: { type: 'uniform', hasDynamicOffset: true } }] });
  const bglC = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: SS.VERTEX, buffer: {} }] });
  const mT = G.mod('trees', treeShader(region)), mS = G.mod('tree shadows', treeShadowShader(region));
  const pT = G.render('trees', { layout: device.createPipelineLayout({ bindGroupLayouts: [frameBGL, bglI] }),
    vertex: { module: mT, entryPoint: 'vs', buffers: [VB20] }, fragment: { module: mT, entryPoint: 'fs', targets: fmt.targets },
    primitive: { topology: 'triangle-list', cullMode: fmt.cull }, depthStencil: fmt.depth });
  const pS = G.render('tree shadows', { layout: device.createPipelineLayout({ bindGroupLayouts: [frameBGL, bglI, bglC] }),
    vertex: { module: mS, entryPoint: 'vs', buffers: [VB20] }, primitive: { topology: 'triangle-list', cullMode: 'none' }, depthStencil: fmt.shadowDepth });
  const mF = G.mod('tree fill', treeCompute(region)), mC = G.mod('tree cull', W_CULL);
  const bglF = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: SS.COMPUTE, buffer: {} }, { binding: 1, visibility: SS.COMPUTE, buffer: { type: 'storage' } }] });
  const pF = G.compute('tree fill', mF, 'fill', device.createPipelineLayout({ bindGroupLayouts: [bglF, region.genBGL] }));
  const pC = G.compute('tree cull', mC, 'main');
  const tpU = G.mkBuf(16 + 32 * 16, BU.UNIFORM), TPd = new Int32Array(4 + 32 * 4);
  const cuU = G.mkBuf(128, BU.UNIFORM), CUd = new Float32Array(32), CUu = new Uint32Array(CUd.buffer);
  const bgI = device.createBindGroup({ layout: bglI, entries: [{ binding: 0, resource: { buffer: inst } }, { binding: 1, resource: { buffer: bucketU, size: 16 } }] });
  const bgF = device.createBindGroup({ layout: bglF, entries: [{ binding: 0, resource: { buffer: tpU } }, { binding: 1, resource: { buffer: pool } }] });
  let PT, PS, PF, PC, bgC;
  // static lines: written once into the pool's tail (world x, y = NaN -> ground from the probe later, z, H)
  const staticAt = NTI * NTI * PER_TILE;
  function setStatic(list) {
    const d = new Float32Array(STATIC_N * 8);
    list.slice(0, STATIC_N).forEach((t, k) => { d.set([t.x, t.y, t.z, t.h, t.sp, t.hash, 2 | (t.flags || 0), 0], k * 8); });
    G.Q.writeBuffer(pool, staticAt * 32, d);
  }
  // tile residency: slot (i, j) holds tile (tx, tz) with tx = i (mod NTI)
  const slotTile = new Int32Array(NTI * NTI * 2).fill(-1 << 30);
  const want = [];
  let ready = false;
  function schedule(wx, wz, budget) {
    const cx = Math.floor(wx / TILE), cz = Math.floor(wz / TILE), h = NTI >> 1;
    want.length = 0;
    for (let j = -h; j < NTI - h; j++) for (let i = -h; i < NTI - h; i++) {
      const tx = cx + i, tz = cz + j, s = (((tx % NTI) + NTI) % NTI) + (((tz % NTI) + NTI) % NTI) * NTI;
      if (slotTile[s * 2] !== tx || slotTile[s * 2 + 1] !== tz) want.push(i * i + j * j, tx, tz, s);
    }
    if (!want.length) return 0;
    const idx = []; for (let k = 0; k < want.length; k += 4) idx.push(k);
    idx.sort((a, b) => want[a] - want[b]);
    const n = Math.min(budget, idx.length, 32);
    TPd[0] = n;
    for (let k = 0; k < n; k++) { const o = idx[k]; TPd.set([want[o + 1], want[o + 2], want[o + 3], 0], 4 + k * 4); slotTile[want[o + 3] * 2] = want[o + 1]; slotTile[want[o + 3] * 2 + 1] = want[o + 2]; }
    G.Q.writeBuffer(tpU, 0, TPd);
    return n;
  }
  let nFill = 0;
  return {
    ranges, NTI,
    async ready() { [PT, PS, PF, PC] = await Promise.all([pT, pS, pF, pC]);
      bgC = device.createBindGroup({ layout: PC.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: cuU } }, { binding: 1, resource: { buffer: pool } }, { binding: 2, resource: { buffer: inst } }, { binding: 3, resource: { buffer: args } }] });
      ready = true; },
    setStatic,
    pending: () => want.length / 4,
    // stream: fill tiles near the camera (world metres); returns how many were dispatched
    stream(c, wx, wz, budget) {
      nFill = schedule(wx, wz, budget);
      if (!nFill || !ready) return nFill;
      c.setPipeline(PF); c.setBindGroup(0, bgF); c.setBindGroup(1, region.genBG); c.dispatchWorkgroups(3, 3, nFill);
      return nFill;
    },
    // cull: camera (render-origin frame), origin (world), planes (UB array + offset)
    cull(c, cam, origin, UB, pOff) {
      G.Q.writeBuffer(args, 0, ARGS0);
      CUd[0] = cam[0]; CUd[1] = cam[1]; CUd[2] = cam[2]; CUd[4] = origin[0]; CUd[5] = origin[1];
      for (let k = 0; k < 16; k++) CUd[8 + k] = UB[pOff + k];
      CUd[24] = QL.treeL0; CUd[25] = QL.treeNear; CUd[26] = QL.treeL2; CUd[27] = QL.treeEdge; CUu[28] = POOLN;
      G.Q.writeBuffer(cuU, 0, CUd);
      c.setPipeline(PC); c.setBindGroup(0, bgC); c.dispatchWorkgroups(Math.ceil(POOLN / 64));
    },
    draw(p) {
      p.setPipeline(PT); p.setVertexBuffer(0, vb); p.setIndexBuffer(ib, 'uint32');
      for (let b = 0; b < NB; b++) { p.setBindGroup(1, bgI, [b * 256]); p.drawIndexedIndirect(args, b * 20); }
    },
    shadow(p, cascade, cbg) {
      p.setPipeline(PS); p.setVertexBuffer(0, vb); p.setIndexBuffer(ib, 'uint32'); p.setBindGroup(2, cbg);
      const lods = cascade === 0 ? [0] : cascade === 1 ? [0, 1] : [1, 2];
      for (let s = 0; s < NS; s++) for (const l of lods) { const b = s * NLOD + l; p.setBindGroup(1, bgI, [b * 256]); p.drawIndexedIndirect(args, b * 20); }
    },
    bytes: pk.vb.byteLength + pk.ib.byteLength,
    tris: ranges.map((r) => r.map((x) => x[0] / 3)),
  };
}
export const TREE_TINT = hexc;
