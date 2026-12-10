// ============================================================================
// Machines (WORLD-38 subset, build spec section D, K6): archetype meshes from the region, drawn as instances in
// two LODs (full <= machFull, simplified to 10 km). Animated parts are marked per vertex (colour alpha =
// part * 16 + material): part 1 turns about the local vertical axis by the drive angle, part 2 about the wheel
// axle, part 3 about the screw axis; materials 1 stone (courses), 2 timber (grain), 3 falling water (scrolling).
// The angles are pure functions of time, so last frame's pose (motion vectors) is one more evaluation.
// The region supplies the pivots in W_MACH: AXLE (wheel axle height, along local x) and SCREW0 / SCREWD.
// ============================================================================
import { BU, SS } from '../core/gpu.js';
import { VB20 } from '../core/mesh.js';
import { W_FRAME } from '../render/common.js';

export const MACH_MAX = 64;
const W_MACHCOMMON = /*wgsl*/`
struct MI { p: vec4f, a: vec4f }   // position (render-origin frame, y), heading (rad); drive angle, wheel angle, rate, flags
@group(1) @binding(0) var<storage, read> mi: array<MI>;
fn rY(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }
fn rX(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(v.x, c * v.y - s * v.z, s * v.y + c * v.z); }
fn rAxis(v: vec3f, k: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }
fn partPose(pos: vec3f, part: u32, m: MI, dtb: f32) -> vec3f {
  let th = m.a.x - m.a.z * dtb; let ph = m.a.y - m.a.w * dtb;
  var q = pos;
  if (part == 1u) { q = rY(pos, th); }
  if (part == 2u) { let c = vec3f(0.0, AXLE, 0.0); q = rX(pos - c, ph) + c; q = rY(q, 0.012 * sin(ph)) ; }
  if (part == 3u) { q = rAxis(pos - SCREW0, SCREWD, ph * 2.0) + SCREW0; }
  return q;
}
fn world(pos: vec3f, part: u32, m: MI, dtb: f32) -> vec3f {
  var base = m.p.xyz;
  if (base.y < -1000.0) { base.y = groundH(base.xz); }
  return base + rY(partPose(pos, part, m, dtb), -m.p.w);
}
`;
function machShader(region) {
  return W_FRAME + region.W_MACH + W_MACHCOMMON + /*wgsl*/`
struct VO { @builtin(position) pos: vec4f, @location(0) rel: vec3f, @location(1) n: vec3f, @location(2) col: vec3f, @location(3) cur: vec4f, @location(4) prev: vec4f, @location(5) lp: vec3f, @location(6) @interpolate(flat) mt: u32, @location(7) ao: f32 }
@vertex fn vs(@location(0) pos: vec3f, @location(1) nrm: vec4f, @location(2) col: vec4f, @builtin(instance_index) ii: u32) -> VO {
  let m = mi[ii];
  let code = u32(col.a * 255.0 + 0.5); let part = code >> 4u; let mt = code & 15u;
  let wp = world(pos, part, m, 0.0);
  let pp = world(pos, part, m, u.camPrev.w);
  var o: VO;
  let rel = wp - u.cam.xyz;
  o.pos = u.vp * vec4f(curve(rel), 1.0);
  o.cur = u.vpNJ * vec4f(curve(rel), 1.0);
  o.prev = u.vpPrev * vec4f(curve(pp - u.camPrev.xyz), 1.0);
  o.rel = rel;
  o.n = rY(partPose(nrm.xyz, part, m, 0.0), -m.p.w);
  o.col = col.rgb * col.rgb; o.lp = pos; o.mt = mt; o.ao = nrm.w;
  return o;
}
@fragment fn fs(i: VO) -> FOut {
  var alb = i.col; var n = normalize(i.n);
  let dist = length(i.rel);
  let k = 1.0 - sstep((dist - 30.0) / 120.0);
  if (i.mt == 1u) {
    // dressed stone in courses, worn; joints fade out with distance
    let row = floor(i.lp.y / 0.46); let off = fract(row * 0.37) * 1.3;
    let hz = (i.lp.x + i.lp.z) + off;
    let j = min(fract(i.lp.y / 0.46), fract(hz / 0.9));
    alb *= 1.0 - k * 0.35 * (1.0 - sstep(j * 18.0));
    alb *= 0.88 + 0.24 * h2f(vec2i(i32(floor(hz / 0.9)), i32(row)));
    alb *= 0.9 + 0.2 * vnoise(i.lp.xz * 0.7 + i.lp.y);
  } else if (i.mt == 2u) {
    alb *= 0.85 + 0.3 * vnoise(vec2f(i.lp.y * 9.0 + i.lp.x * 0.3, i.lp.x * 1.7 + i.lp.z * 9.0)) * k + 0.15 * (1.0 - k);
  } else if (i.mt == 3u) {
    // falling water: white streaks running down, edges thinner
    let s = vnoise(vec2f(i.lp.x * 14.0 + i.lp.z * 14.0, i.lp.y * 3.0 + u.cam.w * 6.0));
    let c = mix(vec3f(0.55, 0.58, 0.56), vec3f(0.95), s);
    var o2: FOut;
    o2.c = vec4f(applyFog(c * (u.sky.rgb * 1.6 + u.sunCol.rgb * 0.35), curve(i.rel), i.pos.xy), 1.0);
    o2.v = vel(i.cur, i.prev);
    return o2;
  }
  let sh = shadowAt(i.rel, n, true);
  let col = light(alb, n, i.rel, sh, clamp(i.ao, 0.2, 1.0)) * interiorF(i.rel, n);
  var o: FOut;
  o.c = vec4f(applyFog(col, curve(i.rel), i.pos.xy), 1.0);
  o.v = vel(i.cur, i.prev);
  return o;
}
`;
}
function machShadowShader(region) {
  return W_FRAME + region.W_MACH + W_MACHCOMMON + /*wgsl*/`
@group(2) @binding(0) var<uniform> cas: vec4u;
@vertex fn vs(@location(0) pos: vec3f, @location(1) nrm: vec4f, @location(2) col: vec4f, @builtin(instance_index) ii: u32) -> @builtin(position) vec4f {
  let code = u32(col.a * 255.0 + 0.5);
  if ((code & 15u) == 3u) { return vec4f(2.0, 2.0, 2.0, 1.0); }
  return u.sh[cas.x] * vec4f(world(pos, code >> 4u, mi[ii], 0.0) - u.cam.xyz, 1.0);
}
`;
}

// kinds: [{ full: packed mesh, simple: packed mesh }]; draw groups: per kind and LOD one instance buffer
export function createMachines(G, frameBGL, region, fmt) {
  const { device } = G, kinds = region.MACHINE_MESHES;
  const meshes = [];
  for (const k of kinds) for (const m of [k.full, k.simple]) meshes.push({ vb: G.mkBuf(m.vb.byteLength, BU.VERTEX, m.vb), ib: G.mkBuf(m.ib.byteLength, BU.INDEX, m.ib), ni: m.ni });
  const bgl = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: SS.VERTEX, buffer: { type: 'read-only-storage' } }] });
  const bglC = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: SS.VERTEX, buffer: {} }] });
  const groups = meshes.map(() => { const b = G.mkBuf(MACH_MAX * 32, BU.STORAGE); return { b, bg: device.createBindGroup({ layout: bgl, entries: [{ binding: 0, resource: { buffer: b } }] }), d: new Float32Array(MACH_MAX * 8), n: 0 }; });
  const mD = G.mod('machines', machShader(region)), mS = G.mod('machine shadows', machShadowShader(region));
  const pD = G.render('machines', { layout: device.createPipelineLayout({ bindGroupLayouts: [frameBGL, bgl] }),
    vertex: { module: mD, entryPoint: 'vs', buffers: [VB20] }, fragment: { module: mD, entryPoint: 'fs', targets: fmt.targets },
    primitive: { topology: 'triangle-list', cullMode: 'none' }, depthStencil: fmt.depth });
  const pS = G.render('machine shadows', { layout: device.createPipelineLayout({ bindGroupLayouts: [frameBGL, bgl, bglC] }),
    vertex: { module: mS, entryPoint: 'vs', buffers: [VB20] }, primitive: { topology: 'triangle-list', cullMode: 'none' }, depthStencil: fmt.shadowDepth });
  let PD, PS;
  return {
    async ready() { [PD, PS] = await Promise.all([pD, pS]); },
    // list: [{ kind, lod (0 full, 1 simple), x, y, z (render-origin frame; y < -1000 = on the ground), head (rad), th, ph, wth, wph }]
    set(list) {
      for (const g of groups) g.n = 0;
      for (const m of list) {
        const g = groups[m.kind * 2 + m.lod];
        if (g.n >= MACH_MAX) continue;
        g.d.set([m.x, m.y, m.z, m.head, m.th, m.ph, m.wth, m.wph], g.n++ * 8);
      }
      for (const g of groups) if (g.n) G.Q.writeBuffer(g.b, 0, g.d, 0, g.n * 8);
    },
    draw(p) {
      p.setPipeline(PD);
      groups.forEach((g, k) => { if (!g.n) return; const m = meshes[k]; p.setBindGroup(1, g.bg); p.setVertexBuffer(0, m.vb); p.setIndexBuffer(m.ib, 'uint32'); p.drawIndexed(m.ni, g.n); });
    },
    shadow(p, cascade, cbg) {
      p.setPipeline(PS); p.setBindGroup(2, cbg);
      groups.forEach((g, k) => { if (!g.n) return; const m = meshes[k]; p.setBindGroup(1, g.bg); p.setVertexBuffer(0, m.vb); p.setIndexBuffer(m.ib, 'uint32'); p.drawIndexed(m.ni, g.n); });
    },
  };
}
