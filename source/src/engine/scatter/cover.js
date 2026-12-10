// ============================================================================
// Ground cover (ADR 0003, WORLD-32): grass, crops, flax, reeds, sedge, salt-marsh plants as clumps of blades, scattered
// on the GPU every frame from the clipmap's material around the camera (world-anchored cells, so nothing swims), in
// three rings of growing cell size. Blades are opaque geometry built in the vertex shader (no cut-outs, ADR 0010:
// they keep the M1's hidden-surface removal). One shared wind field bends near plants; reeds part around the player.
// Beyond the blade radius the terrain shell carries crops and reed beds (terrain.js).
// Region data: coverAt() decides what grows where, coverCol() its colours (W_COVER).
// ============================================================================
import { BU } from '../core/gpu.js';
import { QL } from '../quality/quality.js';
import { W_FRAME } from '../render/common.js';

export const COVER_CAP = 8192, COVER_RINGS = 3;
const CELL = [0.7, 1.4, 3.2], BLADES = [14, 7, 4];

const W_WIND = /*wgsl*/`
// the shared wind field: gusty waves rolling across the land in the wind direction (also used by the terrain shell)
fn windWave(w: vec2f, t: f32) -> f32 {
  let d = normalize(u.wind.xy + vec2f(1e-4));
  let s = dot(w, d);
  let g = vnoise(w * 0.035 - d * t * u.wind.z * 0.035);
  return (0.55 + 0.45 * sin(s * 0.18 - t * u.wind.z * 0.55 + g * 4.0)) * (0.4 + 0.8 * g) * clamp(u.wind.z / 7.0, 0.0, 1.5);
}
`;

export function coverShaders(region) {
  const consts = `const R0: f32 = ${QL.coverR[0].toFixed(1)}; const R1: f32 = ${QL.coverR[1].toFixed(1)}; const R2: f32 = ${QL.coverR[2].toFixed(1)}; const CAP: u32 = ${COVER_CAP}u;
const CROP_R: f32 = ${QL.cropR.toFixed(1)}; const REED_R: f32 = ${QL.reedR.toFixed(1)};\n`;
  const scatter = W_FRAME + consts + W_WIND + region.W_COVER + /*wgsl*/`
struct CP { ring: u32, n: u32, cs: f32, pad: f32, ox: i32, oz: i32, p1: i32, p2: i32 }
@group(1) @binding(0) var<uniform> cp: CP;
@group(1) @binding(1) var<storage, read_write> inst: array<vec4f>;
@group(1) @binding(2) var<storage, read_write> args: array<atomic<u32>>;
@compute @workgroup_size(8, 8) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= cp.n || id.y >= cp.n) { return; }
  let ci = vec2i(cp.ox + i32(id.x), cp.oz + i32(id.y));
  let hh = h2u(ci.x * 7 + i32(cp.ring), ci.y);
  let jit = vec2f(u2f(hh), u2f(pcg(hh))) ;
  let w = (vec2f(ci) + jit) * cp.cs;
  let p = w - u.origin.xy;
  let dv = p - u.cam.xz;
  let d = length(vec3f(dv.x, u.cam.y - 1.0, dv.y));
  var RI = array<f32, 3>(0.0, R0, R1);
  var RO = array<f32, 3>(R0, R1, R2);
  let rIn = RI[cp.ring]; let rOut = RO[cp.ring];
  if (d < rIn || d >= rOut) { return; }
  // frustum (sphere of 4 m around the clump)
  let c = vec3f(p.x, u.cam.y, p.y) - u.cam.xyz;
  for (var k = 0; k < 4; k++) { let pl = u.planes[k]; if (dot(pl.xyz, vec3f(c.x, 0.0, c.z)) + pl.w + abs(pl.y) * 60.0 < -4.0) { return; } }
  let L = clipLevel(p, 0, 2.0);
  let t = nearT(L, p);
  let a = ldA(L, t);
  let mat = u32(textureLoad(tB, t & vec2i(CM), L, 0).a * 255.0 + 0.5);
  let cc = ldC(L, t);
  let r = u2f(pcg(hh + 77u));
  let cv = coverAt(mat, a, cc, w, r, d);
  let ty = u32(cv.x);
  if (ty == 0u) { return; }
  // thin out towards each ring's outer edge (and the blade radius for crops and reeds) so nothing pops
  var edge = rOut;
  if (ty == 2u || ty == 3u || ty == 7u) { edge = min(edge, CROP_R); }
  if (ty == 4u) { edge = min(edge, REED_R); }
  if (d > edge) { return; }
  let fadeIn = select(1.0, sstep((d - rIn) / max(rIn * 0.15, 1.0)), cp.ring > 0u);
  let fadeOut = sstep((edge - d) / max(edge * 0.15, 1.0));
  if (r > cv.w * min(fadeOut, 1.0) || (cp.ring > 0u && r > 0.999)) { return; }
  let ground = a.x;
  let slot = atomicAdd(&args[cp.ring * 4u + 1u], 1u);
  if (slot >= CAP) { return; }
  let o = (cp.ring * CAP + slot) * 2u;
  inst[o] = vec4f(p.x, ground, p.y, f32(hh & 0xffffu));
  inst[o + 1u] = vec4f(f32(ty), cv.y, cv.z, cp.cs * 0.75 * mix(0.7, 1.0, fadeIn));
}
`;
  const draw = W_FRAME + consts + W_WIND + region.W_COVER + /*wgsl*/`
override BLADES: u32 = 8u;
override RING: u32 = 0u;
@group(1) @binding(0) var<storage, read> inst: array<vec4f>;
struct VOut { @builtin(position) pos: vec4f, @location(0) rel: vec3f, @location(1) n: vec3f, @location(2) col: vec3f, @location(3) cur: vec4f, @location(4) prev: vec4f, @location(5) ao: f32 }
fn bladePos(i0: vec4f, i1: vec4f, b: u32, k: u32, side: f32, out_n: ptr<function, vec3f>, tt: ptr<function, f32>, wv: f32) -> vec3f {
  let seed = u32(i0.w) * 131u + b * 7919u;
  let h1 = u2f(pcg(seed)); let h2 = u2f(pcg(seed + 1u)); let h3 = u2f(pcg(seed + 2u)); let h4 = u2f(pcg(seed + 3u));
  let ty = u32(i1.x);
  let ang = h1 * 6.2831853;
  let rad = sqrt(h2) * i1.w;
  let base = vec3f(i0.x + cos(ang) * rad, i0.y, i0.z + sin(ang) * rad);
  let H = i1.y * (0.7 + 0.5 * h3);
  // segment heights: 0, 0.45, 0.8, 1 (tip)
  var hs = array<f32, 4>(0.0, 0.45, 0.8, 1.0);
  let f = hs[min(k, 3u)];
  *tt = f;
  var wd = vec3f(0.03 + 0.02 * h4, 0.0, 0.0);
  if (ty == 1u || ty == 5u || ty == 6u || ty == 7u) { wd.x = 0.014 + 0.012 * h4; }
  if (ty == 2u || ty == 3u) { wd.x = 0.012; }
  if (ty == 4u) { wd.x = 0.03; }
  var width = wd.x * (1.0 - f * 0.85);
  if ((ty == 2u) && f > 0.7) { width = 0.035; }            // ear of grain
  if ((ty == 4u) && f > 0.7) { width = 0.09 * (1.0 - (f - 0.8) * 3.0); } // reed plume
  if ((ty == 3u) && f > 0.9 && h4 < i1.z) { width = 0.06; } // flax flower
  let fa = ang + h4 * 3.0;
  let side3 = vec3f(cos(fa), 0.0, sin(fa));
  // bend: own lean + wind wave + parting around the player
  let lean = vec2f(cos(ang * 1.7), sin(ang * 1.7)) * (0.12 + 0.25 * h2) * select(1.0, 0.4, ty == 2u || ty == 4u);
  var bend = lean + normalize(u.wind.xy + vec2f(1e-4)) * wv * select(0.25, 0.45, ty == 2u || ty == 4u || ty == 3u);
  let toP = base.xz - u.player.xz;
  let dp = length(toP);
  if (ty == 4u || ty == 7u) { bend += toP / max(dp, 0.1) * (1.0 - sstep((dp - 0.4) / 1.2)) * 1.2; }
  let fb = f * f;
  var p = base + vec3f(bend.x * fb * H, f * H * (1.0 - 0.18 * dot(bend, bend) * fb), bend.y * fb * H);
  p += side3 * width * side;
  let up = normalize(vec3f(bend.x * 2.0 * f, 1.0, bend.y * 2.0 * f));
  *out_n = normalize(cross(side3, up) * 0.6 + vec3f(0.0, 0.8, 0.0));
  return p;
}
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VOut {
  let o = (RING * CAP + ii) * 2u;
  let i0 = inst[o]; let i1 = inst[o + 1u];
  let b = vi / 15u; let q = vi % 15u;
  // two quads (base-mid, mid-upper) and a tip triangle
  var ks = array<u32, 15>(0u, 0u, 1u, 0u, 1u, 1u, 1u, 1u, 2u, 1u, 2u, 2u, 2u, 2u, 3u);
  var ss = array<f32, 15>(-1.0, 1.0, -1.0, 1.0, 1.0, -1.0, -1.0, 1.0, -1.0, 1.0, 1.0, -1.0, -1.0, 1.0, 0.0);
  let k = ks[q]; let side = ss[q];
  var n: vec3f; var f: f32;
  let w = worldXZ(i0.xz);
  let wv = windWave(w, u.cam.w);
  let wvp = windWave(w, u.cam.w - u.camPrev.w);
  let p = bladePos(i0, i1, b, k, side, &n, &f, wv);
  var n2: vec3f; var f2: f32;
  let pp = bladePos(i0, i1, b, k, side, &n2, &f2, wvp);
  var out: VOut;
  let rel = p - u.cam.xyz;
  out.pos = u.vp * vec4f(curve(rel), 1.0);
  out.cur = u.vpNJ * vec4f(curve(rel), 1.0);
  out.prev = u.vpPrev * vec4f(curve(pp - u.camPrev.xyz), 1.0);
  out.rel = rel; out.n = n;
  let seed = u32(i0.w) * 131u + b * 7919u;
  out.col = coverCol(u32(i1.x), i1.z, u2f(pcg(seed + 3u)), f, w);
  out.ao = mix(0.45, 1.0, f);
  return out;
}
@fragment fn fs(i: VOut, @builtin(front_facing) ff: bool) -> FOut {
  var n = normalize(i.n);
  if (!ff) { n = normalize(vec3f(-n.x, n.y, -n.z)); }
  let sh = shadowAt(i.rel, vec3f(0.0, 1.0, 0.0), false);
  // light through the blades from behind (translucency), dimmed at the base
  let tl = max(dot(normalize(i.rel), u.sun.xyz), 0.0) * 0.35 * sh;
  var col = light(i.col, n, i.rel, sh, i.ao) * interiorF(i.rel, vec3f(0.0, 1.0, 0.0)) + i.col * u.sunCol.rgb * tl * i.ao;
  var o: FOut;
  o.c = vec4f(applyFog(col, curve(i.rel), i.pos.xy), 1.0);
  o.v = vel(i.cur, i.prev);
  return o;
}
`;
  return { scatter, draw };
}

export function createCover(G, frameBGL, region, fmt) {
  const { device } = G;
  const sh = coverShaders(region);
  const inst = G.mkBuf(COVER_RINGS * COVER_CAP * 32, BU.STORAGE);
  const args = G.mkBuf(64, BU.STORAGE | BU.INDIRECT);
  const ARGS0 = new Uint32Array(16);
  for (let r = 0; r < COVER_RINGS; r++) ARGS0[r * 4] = BLADES[r] * 15;
  const bglS = device.createBindGroupLayout({ entries: [
    { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: {} },
    { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
    { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }] });
  const bglD = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }] });
  const mS = G.mod('cover scatter', sh.scatter), mD = G.mod('cover draw', sh.draw);
  const pS = G.compute('cover scatter', mS, 'main', device.createPipelineLayout({ bindGroupLayouts: [frameBGL, bglS] }));
  const layD = device.createPipelineLayout({ bindGroupLayouts: [frameBGL, bglD] });
  const pD = [0, 1, 2].map((r) => G.render('cover ' + r, { layout: layD,
    vertex: { module: mD, entryPoint: 'vs', constants: { BLADES: BLADES[r], RING: r } },
    fragment: { module: mD, entryPoint: 'fs', targets: fmt.targets },
    primitive: { topology: 'triangle-list', cullMode: 'none' }, depthStencil: fmt.depth }));
  const rings = [0, 1, 2].map((r) => {
    const b = G.mkBuf(32, BU.UNIFORM), d = new Int32Array(8), f = new Float32Array(d.buffer), u = new Uint32Array(d.buffer);
    const n = Math.ceil(2 * QL.coverR[r] / CELL[r]) + 2;
    return { b, d, f, u, n, bg: device.createBindGroup({ layout: bglS, entries: [{ binding: 0, resource: { buffer: b } }, { binding: 1, resource: { buffer: inst } }, { binding: 2, resource: { buffer: args } }] }) };
  });
  const bgD = device.createBindGroup({ layout: bglD, entries: [{ binding: 0, resource: { buffer: inst } }] });
  let PS, PD;
  return {
    async ready() { PS = await pS; PD = await Promise.all(pD); },
    // camera in world metres; bg = the frame bind group (group 0)
    scatter(c, wx, wz, bg) {
      G.Q.writeBuffer(args, 0, ARGS0);
      c.setPipeline(PS); c.setBindGroup(0, bg);
      for (let r = 0; r < COVER_RINGS; r++) {
        const R = rings[r], cs = CELL[r];
        R.u[0] = r; R.u[1] = R.n; R.f[2] = cs;
        R.d[4] = Math.floor(wx / cs) - (R.n >> 1); R.d[5] = Math.floor(wz / cs) - (R.n >> 1);
        G.Q.writeBuffer(R.b, 0, R.d);
        c.setBindGroup(1, R.bg); c.dispatchWorkgroups(Math.ceil(R.n / 8), Math.ceil(R.n / 8));
      }
    },
    draw(p) {
      p.setBindGroup(1, bgD);
      for (let r = 0; r < COVER_RINGS; r++) { p.setPipeline(PD[r]); p.drawIndirect(args, r * 16); }
    },
  };
}
