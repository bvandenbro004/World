// ============================================================================
// Terrain clipmap (ADR 0003, WORLD-30): 13 nested levels of 512 x 512 texels, 0.25 m to 1024 m spacing, the
// coarsest ones doubling as the always-present backdrop over the whole region (ADR 0001). Each texel is a pure
// function of its world position, computed by the region's generator `gen(w, texelSize)` in a compute pass:
//   A rgba32float: ground height, water level (or -1e4), vegetation top above ground, edge distance
//   B rgba8unorm:  ground albedo (sqrt-encoded), material id
//   C rgba8unorm:  thin-water coverage (box-filtered), wetness, material aux, shell kind
//   D rgba8unorm:  height above the base level / 8 m, crown hash, water-body type, feature hash
// Levels are addressed toroidally (world texel index & 511), so when the camera moves only the strips that
// scrolled in are regenerated, under a per-frame texel budget, coarsest level first (streaming, WORLD-31).
// A level that is still behind keeps its old window and the samplers fall back to the next coarser one.
// ============================================================================
import { BU, TU, SS } from '../core/gpu.js';
import { CLIP_N, CLIP_LEVELS, U_ } from '../render/common.js';

const SNAP = 8, MAXR = 40;

export function createClipmap(G, region) {
  const { device } = G;
  const usage = TU.STORAGE_BINDING | TU.TEXTURE_BINDING;
  const tA = G.mkTex(CLIP_N, CLIP_N, 'rgba32float', usage, CLIP_LEVELS);
  const tB = G.mkTex(CLIP_N, CLIP_N, 'rgba8unorm', usage, CLIP_LEVELS);
  const tC = G.mkTex(CLIP_N, CLIP_N, 'rgba8unorm', usage, CLIP_LEVELS);
  const tD = G.mkTex(CLIP_N, CLIP_N, 'rgba8unorm', usage, CLIP_LEVELS);
  const views = [tA, tB, tC, tD].map((t) => t.createView({ dimension: '2d-array' }));

  const code = /*wgsl*/`
struct GP { L: i32, x0: i32, z0: i32, w: i32, h: i32, p0: i32, p1: i32, p2: i32 }
@group(0) @binding(0) var<uniform> gp: GP;
@group(0) @binding(1) var oA: texture_storage_2d_array<rgba32float, write>;
@group(0) @binding(2) var oB: texture_storage_2d_array<rgba8unorm, write>;
@group(0) @binding(3) var oC: texture_storage_2d_array<rgba8unorm, write>;
@group(0) @binding(4) var oD: texture_storage_2d_array<rgba8unorm, write>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (i32(id.x) >= gp.w || i32(id.y) >= gp.h) { return; }
  let ti = vec2i(gp.x0 + i32(id.x), gp.z0 + i32(id.y));
  let s = 0.25 * exp2(f32(gp.L));
  let g = gen(vec2f(ti) * s, s);
  let st = ti & vec2i(511);
  textureStore(oA, st, gp.L, vec4f(g.h, g.wl, g.veg, g.edge));
  textureStore(oB, st, gp.L, vec4f(sqrt(clamp(g.alb, vec3f(0.0), vec3f(1.0))), f32(g.mat) / 255.0));
  textureStore(oC, st, gp.L, vec4f(g.wcov, g.wet, g.aux, f32(g.kind) / 255.0));
  textureStore(oD, st, gp.L, vec4f(clamp(g.base / 8.0, 0.0, 1.0), g.crown, f32(g.wtype) / 255.0, g.feat));
}
`;
  const bgl0 = device.createBindGroupLayout({ entries: [
    { binding: 0, visibility: SS.COMPUTE, buffer: {} },
    ...['rgba32float', 'rgba8unorm', 'rgba8unorm', 'rgba8unorm'].map((format, k) => ({ binding: k + 1, visibility: SS.COMPUTE, storageTexture: { access: 'write-only', format, viewDimension: '2d-array' } }))] });
  const layout = device.createPipelineLayout({ bindGroupLayouts: [bgl0, region.genBGL] });
  const pipe = G.compute('terrain generator', G.mod('gen', region.W_GEN + code), 'main', layout);
  // one small uniform buffer + bind group per dispatch slot
  const slots = Array.from({ length: MAXR }, () => {
    const b = G.mkBuf(32, BU.UNIFORM);
    return { b, bg: null, d: new Int32Array(8) };
  });
  let p = null;
  const ready = async () => {
    p = await pipe;
    for (const s of slots) s.bg = device.createBindGroup({ layout: bgl0, entries: [{ binding: 0, resource: { buffer: s.b } }, ...views.map((v, k) => ({ binding: k + 1, resource: v }))] });
  };

  // per level: valid window min corner (world texel index), or null; wanted min corner
  const cur = Array.from({ length: CLIP_LEVELS }, () => null), want = Array.from({ length: CLIP_LEVELS }, () => [0, 0]);
  const rects = []; // reused: [L, x0, z0, w, h]
  for (let k = 0; k < MAXR; k++) rects.push(new Int32Array(5));
  let nr = 0, pending = 0;
  const addRect = (L, x0, z0, w, h) => { if (w > 0 && h > 0 && nr < MAXR) { const r = rects[nr++]; r[0] = L; r[1] = x0; r[2] = z0; r[3] = w; r[4] = h; } };
  const invalidate = () => { for (let L = 0; L < CLIP_LEVELS; L++) cur[L] = null; };

  // plan this frame's regeneration: camera at world (cx, cz); budget in texels
  function plan(cx, cz, budget) {
    nr = 0; pending = 0;
    for (let L = CLIP_LEVELS - 1; L >= 0; L--) {
      const s = 0.25 * 2 ** L;
      const wx = Math.floor((cx / s - CLIP_N / 2) / SNAP) * SNAP, wz = Math.floor((cz / s - CLIP_N / 2) / SNAP) * SNAP;
      want[L][0] = wx; want[L][1] = wz;
      const c = cur[L];
      if (c && c[0] === wx && c[1] === wz) continue;
      let cost;
      const full = !c || Math.abs(c[0] - wx) >= CLIP_N || Math.abs(c[1] - wz) >= CLIP_N;
      if (full) cost = CLIP_N * CLIP_N;
      else cost = Math.abs(c[0] - wx) * CLIP_N + Math.abs(c[1] - wz) * CLIP_N;
      if (cost > budget && budget < CLIP_N * CLIP_N * 0.99) { pending++; continue; }
      budget -= cost;
      if (full) addRect(L, wx, wz, CLIP_N, CLIP_N);
      else {
        // columns that scrolled in (full height of the new window), then rows (the remaining width)
        const dx = wx - c[0], dz = wz - c[1];
        let ix0 = wx, ix1 = wx + CLIP_N;
        if (dx > 0) { addRect(L, c[0] + CLIP_N, wz, dx, CLIP_N); ix1 = c[0] + CLIP_N; }
        else if (dx < 0) { addRect(L, wx, wz, -dx, CLIP_N); ix0 = c[0]; }
        if (dz > 0) addRect(L, ix0, c[1] + CLIP_N, ix1 - ix0, dz);
        else if (dz < 0) addRect(L, ix0, wz, ix1 - ix0, -dz);
      }
      cur[L] = [wx, wz];
    }
    return pending;
  }
  function encode(c) {
    if (!nr || !p) return;
    c.setPipeline(p); c.setBindGroup(1, region.genBG);
    for (let k = 0; k < nr; k++) {
      const r = rects[k], s = slots[k];
      s.d[0] = r[0]; s.d[1] = r[1]; s.d[2] = r[2]; s.d[3] = r[3]; s.d[4] = r[4];
      G.Q.writeBuffer(s.b, 0, s.d);
      c.setBindGroup(0, s.bg); c.dispatchWorkgroups(Math.ceil(r[3] / 8), Math.ceil(r[4] / 8));
    }
  }
  // frame uniforms: per level the valid window and the render origin, both in that level's texel units
  function writeUniforms(UBi, Rx, Rz) {
    for (let L = 0; L < CLIP_LEVELS; L++) {
      const s = 0.25 * 2 ** L, o = U_.clip + L * 4, c = cur[L];
      if (c) { UBi[o] = c[0]; UBi[o + 1] = c[1]; } else { UBi[o] = 1 << 30; UBi[o + 1] = 1 << 30; }
      UBi[o + 2] = Math.round(Rx / s); UBi[o + 3] = Math.round(Rz / s);
    }
  }
  return { tA, tB, tC, tD, views, ready, plan, encode, writeUniforms, invalidate, valid: (L) => !!cur[L], get dispatches() { return nr; } };
}

// ---------------------------------------------------------------- CDLOD patch selection (CPU)
// Leaf patches 8 m (32 x 32 cells of 0.25 m) up to 32 km; level L is drawn out to 24 * 2^L m, odd vertices morph
// onto the next level in the last quarter of that range. Roots tile the world around the camera.
export function createPatches(G) {
  const LEVELS = 13, LEAF = 8, RANGE = new Float64Array(LEVELS), MAXN = 3072;
  for (let l = 0; l < LEVELS; l++) RANGE[l] = 3 * LEAF * 2 ** l;
  const ix = [];
  for (const n of [32, 16]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * 33 + i, b = a + 33; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const ib = G.mkBuf(ix.length * 2, BU.INDEX, new Uint16Array(ix));
  const instF = new Float32Array(MAXN * 4), instQ = new Float32Array(MAXN * 4);
  const fb = G.mkBuf(MAXN * 16, BU.VERTEX), qb = G.mkBuf(MAXN * 16, BU.VERTEX);
  let nF = 0, nQ = 0, cx = 0, cy = 0, cz = 0, planes = null, pOff = 0, hiY = 40;
  const near = (x, z, s, R) => { const dx = Math.max(x - cx, 0, cx - x - s), dz = Math.max(z - cz, 0, cz - z - s), dy = Math.max(0, cy - hiY); return dx * dx + dy * dy + dz * dz <= R * R; };
  const inView = (x, z, s) => {
    for (let p = 0; p < 4; p++) {
      const o = pOff + p * 4, a = planes[o], b = planes[o + 1], c = planes[o + 2];
      const px = (a > 0 ? x + s : x) - cx, py = (b > 0 ? hiY : -30) - cy, pz = (c > 0 ? z + s : z) - cz;
      if (a * px + b * py + c * pz + planes[o + 3] < 0) return false;
    }
    return true;
  };
  const addF = (x, z, s, R) => { if (nF < MAXN) { const o = nF++ * 4; instF[o] = x; instF[o + 1] = z; instF[o + 2] = s / 32; instF[o + 3] = R; } };
  const addQ = (x, z, c, R) => { if (nQ < MAXN) { const o = nQ++ * 4; instQ[o] = x; instQ[o + 1] = z; instQ[o + 2] = c; instQ[o + 3] = R; } };
  function sel(x, z, s, L, cull) {
    if (!near(x, z, s, RANGE[L])) return false;
    if (cull && !inView(x, z, s)) return true;
    if (L === 0 || !near(x, z, s, RANGE[L - 1])) { addF(x, z, s, RANGE[L]); return true; }
    const h = s / 2;
    for (let q = 0; q < 4; q++) {
      const qx = x + (q & 1) * h, qz = z + (q >> 1) * h;
      if (!sel(qx, qz, h, L - 1, cull) && (!cull || inView(qx, qz, h))) addQ(qx, qz, s / 32, RANGE[L]);
    }
    return true;
  }
  // camera (local frame), frustum planes (array + offset); cull=false selects all around (shadows)
  function select(camx, camy, camz, pl, off, cull = true, maxRange = 1e9, top = 40) {
    nF = nQ = 0; cx = camx; cy = camy; cz = camz; planes = pl; pOff = off; hiY = top;
    const s = LEAF * 2 ** (LEVELS - 1), R = Math.min(RANGE[LEVELS - 1], maxRange);
    const bx = Math.floor(cx / s), bz = Math.floor(cz / s), n = Math.ceil(R / s);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const x = (bx + i) * s, z = (bz + j) * s;
      if (maxRange < 1e9 && !near(x, z, s, maxRange)) continue;
      sel(x, z, s, LEVELS - 1, cull);
    }
    return [nF, nQ];
  }
  function upload(fOff = 0, qOff = 0) {
    if (nF) G.Q.writeBuffer(fb, fOff * 16, instF, 0, nF * 4);
    if (nQ) G.Q.writeBuffer(qb, qOff * 16, instQ, 0, nQ * 4);
    return [nF, nQ];
  }
  function draw(p, f, q, fOff = 0, qOff = 0) {
    p.setIndexBuffer(ib, 'uint16');
    if (f) { p.setVertexBuffer(0, fb); p.drawIndexed(6144, f, 0, 0, fOff); }
    if (q) { p.setVertexBuffer(0, qb); p.drawIndexed(1536, q, 6144, 0, qOff); }
  }
  return { select, upload, draw, MAXN, vbInst: { arrayStride: 16, stepMode: 'instance', attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x4' }] } };
}
