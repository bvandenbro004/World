// ============================================================================
// Quadrupeds (K6, first slice of ADR 0007's figures): a body-plan builder and a vertex-shader skeleton (body,
// neck, head, tail, four two-part legs), a fixed animal instance pool and its draw. In WORLD-14 the only writer to
// the pool is the machine code (harness points on a drive circle, resting spots in a paddock); WORLD-21's agents
// write to the same pool later. Gait phase = arc length / stride, so hooves do not slide; the pose is a pure
// function of (phase, time), so last frame's pose for the motion vectors is one more evaluation.
// Pool entry: (x, y, z, heading) (phase, pose 0 walk / 1 idle, plan, seed) (prev phase, prev heading, prev x, prev z)
// ============================================================================
import { BU, SS } from '../core/gpu.js';
import { Mesh, VB20, hexc } from '../core/mesh.js';
import { W_FRAME } from '../render/common.js';

export const ANIM_MAX = 64;
// bones: 0 body, 1 neck, 2 head, 3 tail, 4-7 upper legs (FL FR HL HR), 8-11 lower legs
function buildPlan(P, lod) {
  const m = new Mesh(), sub = lod ? 1 : 2, coat = hexc(P.coat[0]), dark = hexc('#2A2622'), horn = hexc(P.horn || '#B8AE98');
  const L = P.L, Hw = P.Hw, b = P.barrel, B = (k) => k / 127;
  const ao = (n) => 0.55 + 0.45 * (0.5 + 0.5 * n[1]);
  m.ellipsoid([0, Hw * 0.7, 0], [b, b * 1.05, L * 0.34], sub, coat, { ao });
  m.ellipsoid([0, Hw * 0.74, -L * 0.2], [b * 0.92, b * 1.08, L * 0.2], sub, coat, { ao });
  m.ellipsoid([0, Hw * 0.73, L * 0.22], [b * 0.95, b * 1.0, L * 0.2], sub, coat, { ao });
  setBone(m, 0, 0);
  let s = m.nv;
  const nb = [0, Hw * 0.82, -L * 0.36], ne = [0, Hw * (0.78 + P.neckUp), -L * 0.36 - P.neck];
  m.tube(nb, ne, b * 0.62, b * 0.42, lod ? 6 : 10, coat, { rings: 3 });
  setBone(m, s, 1); s = m.nv;
  const hc = [0, ne[1] - P.head * 0.25, ne[2] - P.head * 0.42];
  m.ellipsoid(hc, [P.head * 0.27, P.head * 0.3, P.head * 0.55], sub, coat, { ao });
  m.ellipsoid([0, hc[1] - P.head * 0.12, hc[2] - P.head * 0.42], [P.head * 0.2, P.head * 0.18, P.head * 0.2], Math.max(0, sub - 1), coat.map((v) => v * 0.55));
  if (!lod) {
    for (const x of [-1, 1]) m.ellipsoid([x * P.head * 0.32, ne[1] + 0.02, ne[2] - 0.06], [0.1, 0.05, 0.05], 0, coat.map((v) => v * 0.85));
    if (P.horns) for (const x of [-1, 1]) m.tube([x * P.head * 0.18, ne[1] + 0.06, ne[2] - 0.1], [x * P.head * 0.55, ne[1] + 0.2, ne[2] - 0.2], 0.04, 0.015, 5, horn, { rings: 3, bend: (f) => [0, 0.06 * Math.sin(f * 3), 0] });
    if (P.mane) m.box([-0.04, ne[1] - 0.05, -L * 0.36 - P.neck * 0.95], [0.04, Hw * 0.92, -L * 0.36], hexc(P.mane), {});
  }
  setBone(m, s, 2); s = m.nv;
  if (!lod) {
    m.tube([0, Hw * 0.86, L * 0.36], [0, Hw * 0.3, L * 0.42], 0.035, 0.025, 4, coat, { rings: 3 });
    m.ellipsoid([0, Hw * 0.26, L * 0.42], [0.06, 0.16, 0.06], 0, P.tuft ? hexc(P.tuft) : dark);
  }
  setBone(m, s, 3); s = m.nv;
  const hipY = Hw * 0.72, kneeY = Hw * 0.36;
  const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  legs.forEach(([x, z], k) => {
    const px = x * b * 0.6, pz = z * L * 0.3;
    m.tube([px, hipY, pz], [px, kneeY, pz + z * 0.02], P.legR * (z < 0 ? 1.6 : 1.9), P.legR, lod ? 5 : 7, coat, { rings: 2 });
    setBone(m, s, 4 + k); s = m.nv;
    m.tube([px, kneeY, pz], [px, 0.06, pz], P.legR, P.legR * 0.8, lod ? 4 : 6, coat.map((v) => v * 0.8), { rings: 2 });
    m.box([px - P.legR, 0, pz - P.legR * 1.2], [px + P.legR, 0.08, pz + P.legR * 1.1], dark);
    setBone(m, s, 8 + k); s = m.nv;
  });
  return m;
  function setBone(mm, from, bone) { for (let i = from; i < mm.nv; i++) mm.v[i * 11 + 6] = B(bone); }
}

// plans data in WGSL: per plan (length, withers, barrel, neck), (neck rise, head, stride, leg swing)
function planWGSL(plans) {
  const rows = plans.map((P) => {
    const A = P.stride / (2 * Math.PI * P.Hw * 0.72) * 0.9;
    return [`vec4f(${P.L}, ${P.Hw}, ${P.barrel}, ${P.neck})`, `vec4f(${P.neckUp}, ${P.head}, ${P.stride}, ${A.toFixed(4)})`];
  });
  return `fn planA(i: u32) -> vec4f { switch i { ${rows.map((r, i) => `case ${i}u: { return ${r[0]}; }`).join(' ')} default: { return ${rows[0][0]}; } } }
fn planB(i: u32) -> vec4f { switch i { ${rows.map((r, i) => `case ${i}u: { return ${r[1]}; }`).join(' ')} default: { return ${rows[0][1]}; } } }
fn coat2(i: u32) -> vec3f { switch i { ${plans.map((P, i) => `case ${i}u: { return vec3f(${hexc(P.coat[1] || P.coat[0]).map((v) => (v * v).toFixed(4)).join(', ')}); }`).join(' ')} default: { return vec3f(0.2); } } }
`;
}
const W_SKEL = /*wgsl*/`
@group(1) @binding(0) var<storage, read> an: array<vec4f>;
@group(1) @binding(1) var<uniform> ab: vec4u;
fn rX(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(v.x, c * v.y - s * v.z, s * v.y + c * v.z); }
fn rZ(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(c * v.x - s * v.y, s * v.x + c * v.y, v.z); }
fn rY(v: vec3f, a: f32) -> vec3f { let c = cos(a); let s = sin(a); return vec3f(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }
fn rotAt(v: vec3f, p: vec3f, a: f32) -> vec3f { return rX(v - p, a) + p; }
// pose a rest-pose vertex: walk (pose 0) from the gait phase, idle (pose 1) grazing and tail switching from time
fn skin(v: vec3f, bone: u32, phase: f32, pose: f32, plan: u32, seed: f32, t: f32) -> vec3f {
  let A = planA(plan); let Bp = planB(plan);
  let L = A.x; let Hw = A.y;
  let hip = Hw * 0.72; let knee = Hw * 0.36;
  var q = v;
  let walk = pose < 0.5;
  let TAU = 6.2831853;
  if (bone >= 4u) {
    let k = (bone - 4u) % 4u;
    let off = select(select(0.0, 0.5, k == 3u), select(0.25, 0.75, k == 1u), k < 2u);
    let ph = TAU * (phase + off);
    let sw = select(0.03 * sin(t * 0.3 + seed * 9.0 + f32(k)), Bp.w * sin(ph), walk);
    let kb = select(0.0, max(0.0, sin(ph + 1.3)) * 0.55, walk) * select(1.0, -1.0, k >= 2u);
    let z = select(L * 0.3, -L * 0.3, k < 2u);
    if (bone >= 8u) { q = rotAt(q, vec3f(0.0, knee, z), kb); }
    q = rotAt(q, vec3f(0.0, hip, z), sw);
  }
  // grazing: neck and head down and up over 20-40 s; walking: a slight bob of the head
  let gp = 0.5 + 0.5 * sin(t * TAU / (20.0 + 20.0 * fract(seed * 3.7)) + seed * 17.0);
  let graze = select(sstep((gp - 0.35) * 4.0) * 0.95, 0.0, walk);
  let bob = select(0.0, 0.05 * sin(TAU * phase * 2.0), walk);
  if (bone == 1u || bone == 2u) {
    q = rotAt(q, vec3f(0.0, Hw * 0.82, -L * 0.36), -graze - bob);
    if (bone == 2u) { q = rotAt(q, vec3f(0.0, Hw * (0.78 + Bp.x) - graze * 0.5, -L * 0.36 - A.w), 0.2 * graze + bob * 0.5); }
  }
  if (bone == 3u) {
    let sw = select(0.35 * sin(t * 2.6 + seed * 5.0) * sstep(sin(t * 0.4 + seed * 3.0) * 3.0), 0.12 * sin(TAU * phase), walk);
    q = rZ(q - vec3f(0.0, Hw * 0.86, L * 0.36), sw) + vec3f(0.0, Hw * 0.86, L * 0.36);
  }
  // body bob and weight shift
  q.y += select(0.01 * sin(t * 0.5 + seed * 4.0), 0.025 * sin(TAU * phase * 2.0), walk);
  return q;
}
fn animWorld(v: vec3f, bone: u32, k: u32, prev: bool, t: f32) -> vec3f {
  let a = an[k * 3u]; let b = an[k * 3u + 1u]; let c = an[k * 3u + 2u];
  var pos = a.xyz; var hd = a.w; var ph = b.x;
  if (prev) { pos = vec3f(c.z, a.y, c.w); hd = c.y; ph = c.x; }
  let sc = 0.95 + 0.1 * fract(b.w * 5.3);
  let q = skin(v * sc, bone, ph, b.y, u32(b.z), b.w, t);
  var base = pos;
  base.y = groundH(base.xz);
  return base + rY(q, -hd);
}
`;
function animShader(region, plans) {
  return W_FRAME + planWGSL(plans) + W_SKEL + /*wgsl*/`
struct VO { @builtin(position) pos: vec4f, @location(0) rel: vec3f, @location(1) n: vec3f, @location(2) col: vec3f, @location(3) cur: vec4f, @location(4) prev: vec4f, @location(5) ao: f32 }
@vertex fn vs(@location(0) pos: vec3f, @location(1) nrm: vec4f, @location(2) col: vec4f, @builtin(instance_index) ii: u32) -> VO {
  let k = ab.x + ii;
  let bone = u32(round(nrm.w * 127.0));
  let wp = animWorld(pos, bone, k, false, u.cam.w);
  let pp = animWorld(pos, bone, k, true, u.cam.w - u.camPrev.w);
  let nn = animWorld(pos + nrm.xyz * 0.05, bone, k, false, u.cam.w) - wp;
  var o: VO;
  let rel = wp - u.cam.xyz;
  o.pos = u.vp * vec4f(curve(rel), 1.0);
  o.cur = u.vpNJ * vec4f(curve(rel), 1.0);
  o.prev = u.vpPrev * vec4f(curve(pp - u.camPrev.xyz), 1.0);
  o.rel = rel; o.n = nn;
  let b = an[k * 3u + 1u];
  let c1 = col.rgb * col.rgb;
  let mixc = fract(b.w * 7.7);
  o.col = select(c1, mix(c1, coat2(u32(b.z)) * dot(c1, vec3f(1.0)) / max(dot(coat2(u32(b.z)), vec3f(1.0)), 1e-3), mixc * mixc), dot(c1, vec3f(1.0)) > 0.02) * (0.88 + 0.24 * fract(b.w * 3.1));
  o.ao = select(0.75 + 0.25 * sstep(pos.y * 2.0), 1.0, bone < 4u);
  return o;
}
@fragment fn fs(i: VO) -> FOut {
  let n = normalize(i.n);
  let sh = shadowAt(i.rel, n, true);
  let col = light(i.col, n, i.rel, sh, i.ao) * interiorF(i.rel, n);
  var o: FOut;
  o.c = vec4f(applyFog(col, curve(i.rel), i.pos.xy), 1.0);
  o.v = vel(i.cur, i.prev);
  return o;
}
`;
}
function animShadowShader(plans) {
  return W_FRAME + planWGSL(plans) + W_SKEL + /*wgsl*/`
@group(2) @binding(0) var<uniform> cas: vec4u;
@vertex fn vs(@location(0) pos: vec3f, @location(1) nrm: vec4f, @location(2) col: vec4f, @builtin(instance_index) ii: u32) -> @builtin(position) vec4f {
  let wp = animWorld(pos, u32(round(nrm.w * 127.0)), ab.x + ii, false, u.cam.w);
  return u.sh[cas.x] * vec4f(wp - u.cam.xyz, 1.0);
}
`;
}

export function createAnimals(G, frameBGL, region, fmt) {
  const { device } = G, plans = region.PLANS, NP = plans.length;
  const meshes = [];
  for (let p = 0; p < NP; p++) for (let l = 0; l < 2; l++) { const m = buildPlan(plans[p], l).pack(); meshes.push({ vb: G.mkBuf(m.vb.byteLength, BU.VERTEX, m.vb), ib: G.mkBuf(m.ib.byteLength, BU.INDEX, m.ib), ni: m.ni }); }
  const BLK = ANIM_MAX / meshes.length;
  const pool = G.mkBuf(ANIM_MAX * 48, BU.STORAGE), D = new Float32Array(ANIM_MAX * 12);
  const baseU = G.mkBuf(meshes.length * 256, BU.UNIFORM), bu = new Uint32Array(meshes.length * 64);
  meshes.forEach((_, k) => (bu[k * 64] = k * BLK));
  G.Q.writeBuffer(baseU, 0, bu);
  const bgl = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: SS.VERTEX, buffer: { type: 'read-only-storage' } }, { binding: 1, visibility: SS.VERTEX, buffer: { type: 'uniform', hasDynamicOffset: true } }] });
  const bglC = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: SS.VERTEX, buffer: {} }] });
  const bg = device.createBindGroup({ layout: bgl, entries: [{ binding: 0, resource: { buffer: pool } }, { binding: 1, resource: { buffer: baseU, size: 16 } }] });
  const mD = G.mod('animals', animShader(region, plans)), mS = G.mod('animal shadows', animShadowShader(plans));
  const pD = G.render('animals', { layout: device.createPipelineLayout({ bindGroupLayouts: [frameBGL, bgl] }),
    vertex: { module: mD, entryPoint: 'vs', buffers: [VB20] }, fragment: { module: mD, entryPoint: 'fs', targets: fmt.targets },
    primitive: { topology: 'triangle-list', cullMode: fmt.cull }, depthStencil: fmt.depth });
  const pS = G.render('animal shadows', { layout: device.createPipelineLayout({ bindGroupLayouts: [frameBGL, bgl, bglC] }),
    vertex: { module: mS, entryPoint: 'vs', buffers: [VB20] }, primitive: { topology: 'triangle-list', cullMode: 'none' }, depthStencil: fmt.shadowDepth });
  const n = new Int32Array(meshes.length);
  let PD, PS;
  const draw = (p, pipe) => { p.setPipeline(pipe); meshes.forEach((m, k) => { if (!n[k]) return; p.setBindGroup(1, bg, [k * 256]); p.setVertexBuffer(0, m.vb); p.setIndexBuffer(m.ib, 'uint32'); p.drawIndexed(m.ni, n[k]); }); };
  return {
    async ready() { [PD, PS] = await Promise.all([pD, pS]); },
    // list entries: { plan, lod, x, y, z, head, phase, pose, seed, px, pz, phead, pphase }
    set(list) {
      n.fill(0);
      for (const a of list) {
        const blk = a.plan * 2 + a.lod; if (n[blk] >= BLK) continue;
        D.set([a.x, a.y, a.z, a.head, a.phase, a.pose, a.plan, a.seed, a.pphase, a.phead, a.px, a.pz], (blk * BLK + n[blk]++) * 12);
      }
      G.Q.writeBuffer(pool, 0, D);
    },
    draw: (p) => draw(p, PD),
    shadow(p, cascade, cbg) { if (cascade > 1) return; p.setBindGroup(2, cbg); draw(p, PS); },
  };
}
