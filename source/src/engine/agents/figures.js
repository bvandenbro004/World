// ============================================================================
// Skinned figures (WORLD-46): a few hand-built meshes (the traveller, the hippogriff), each drawn once with its
// bone matrices from a storage buffer. Two bones per vertex (rig.js), this and last frame's matrices for the
// motion vectors, two-sided (cloak, feathers), shadows into the two near cascades. One draw per figure.
// Bone matrices are uploaded in the render-origin frame (ADR 0002): world (f64) minus R.
// ============================================================================
import { BU, SS } from '../core/gpu.js';
import { VB20 } from '../core/mesh.js';
import { W_FRAME } from '../render/common.js';

const MAXB = 32;
const W_SKIN = /*wgsl*/`
@group(1) @binding(0) var<storage, read> bm: array<vec4f>;
@group(1) @binding(1) var<uniform> fb: vec4u;   // x: first vec4 of this figure's current matrices, y: offset to last frame's
fn bx(o: u32, p: vec3f, w: f32) -> vec3f { return vec3f(dot(bm[o].xyz, p) + bm[o].w * w, dot(bm[o + 1u].xyz, p) + bm[o + 1u].w * w, dot(bm[o + 2u].xyz, p) + bm[o + 2u].w * w); }
struct SK { b1: u32, b2: u32, w: f32 }
fn skinOf(nrm: vec4f, col: vec4f) -> SK {
  let a = u32(round(col.a * 255.0));
  return SK(u32(round(nrm.w * 127.0)), a >> 3u, f32(a & 7u) / 14.0);
}
fn skinP(s: SK, p: vec3f, prev: bool) -> vec3f {
  let o = fb.x + select(0u, fb.y, prev);
  return mix(bx(o + s.b1 * 3u, p, 1.0), bx(o + s.b2 * 3u, p, 1.0), s.w);
}
`;
const shader = () => W_FRAME + W_SKIN + /*wgsl*/`
struct VO { @builtin(position) pos: vec4f, @location(0) rel: vec3f, @location(1) n: vec3f, @location(2) col: vec3f, @location(3) cur: vec4f, @location(4) prev: vec4f }
@vertex fn vs(@location(0) pos: vec3f, @location(1) nrm: vec4f, @location(2) col: vec4f) -> VO {
  let s = skinOf(nrm, col);
  let wp = skinP(s, pos, false);
  let pp = skinP(s, pos, true);
  let o0 = fb.x + s.b1 * 3u; let o1 = fb.x + s.b2 * 3u;
  let n = mix(bx(o0, nrm.xyz, 0.0), bx(o1, nrm.xyz, 0.0), s.w);
  var o: VO;
  let rel = wp - u.cam.xyz;
  o.pos = u.vp * vec4f(curve(rel), 1.0);
  o.cur = u.vpNJ * vec4f(curve(rel), 1.0);
  o.prev = u.vpPrev * vec4f(curve(pp - u.camPrev.xyz), 1.0);
  o.rel = rel; o.n = n; o.col = col.rgb * col.rgb;
  return o;
}
@fragment fn fs(i: VO, @builtin(front_facing) ff: bool) -> FOut {
  var n = normalize(i.n);
  if (!ff) { n = -n; }
  let sh = shadowAt(i.rel, n, true);
  // a soft wrap so cloth and feathers turned from the sun do not go flat black
  let col = light(i.col, n, i.rel, sh, 0.85) * interiorF(i.rel, n);
  var o: FOut;
  o.c = vec4f(applyFog(col, curve(i.rel), i.pos.xy), 1.0);
  o.v = vel(i.cur, i.prev);
  return o;
}
`;
const shadowShader = () => W_FRAME + W_SKIN + /*wgsl*/`
@group(2) @binding(0) var<uniform> cas: vec4u;
@vertex fn vs(@location(0) pos: vec3f, @location(1) nrm: vec4f, @location(2) col: vec4f) -> @builtin(position) vec4f {
  return u.sh[cas.x] * vec4f(skinP(skinOf(nrm, col), pos, false) - u.cam.xyz, 1.0);
}
`;

// figs: [{ mesh (Mesh with skin weights), rig (Rig) }]
export function createFigures(G, frameBGL, figs, fmt) {
  const { device } = G, NF = figs.length;
  const meshes = figs.map((f) => { const m = f.mesh.pack(); return { vb: G.mkBuf(m.vb.byteLength, BU.VERTEX, m.vb), ib: G.mkBuf(m.ib.byteLength, BU.INDEX, m.ib), ni: m.ni, tris: m.ni / 3 }; });
  const PER = MAXB * 3;                           // vec4s per matrix set
  const D = new Float32Array(NF * 2 * PER * 4), buf = G.mkBuf(D.byteLength, BU.STORAGE);
  const prev = figs.map((f) => new Float64Array(f.rig.n * 12)), hasPrev = new Uint8Array(NF);
  const baseU = G.mkBuf(NF * 256, BU.UNIFORM), bu = new Uint32Array(NF * 64);
  figs.forEach((_, k) => { bu[k * 64] = k * 2 * PER; bu[k * 64 + 1] = PER; });
  G.Q.writeBuffer(baseU, 0, bu);
  const bgl = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: SS.VERTEX, buffer: { type: 'read-only-storage' } }, { binding: 1, visibility: SS.VERTEX, buffer: { type: 'uniform', hasDynamicOffset: true } }] });
  const bglC = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: SS.VERTEX, buffer: {} }] });
  const bg = device.createBindGroup({ layout: bgl, entries: [{ binding: 0, resource: { buffer: buf } }, { binding: 1, resource: { buffer: baseU, size: 16 } }] });
  const mD = G.mod('figures', shader()), mS = G.mod('figure shadows', shadowShader());
  const pD = G.render('figures', { layout: device.createPipelineLayout({ bindGroupLayouts: [frameBGL, bgl] }),
    vertex: { module: mD, entryPoint: 'vs', buffers: [VB20] }, fragment: { module: mD, entryPoint: 'fs', targets: fmt.targets },
    primitive: { topology: 'triangle-list', cullMode: 'none' }, depthStencil: fmt.depth });
  const pS = G.render('figure shadows', { layout: device.createPipelineLayout({ bindGroupLayouts: [frameBGL, bgl, bglC] }),
    vertex: { module: mS, entryPoint: 'vs', buffers: [VB20] }, primitive: { topology: 'triangle-list', cullMode: 'none' }, depthStencil: fmt.shadowDepth });
  const show = new Uint8Array(NF);
  let PD, PS;
  const draw = (p, pipe) => {
    p.setPipeline(pipe);
    for (let k = 0; k < NF; k++) {
      if (!show[k]) continue;
      const m = meshes[k];
      p.setBindGroup(1, bg, [k * 256]); p.setVertexBuffer(0, m.vb); p.setIndexBuffer(m.ib, 'uint32'); p.drawIndexed(m.ni);
    }
  };
  return {
    tris: meshes.map((m) => m.tris),
    async ready() { [PD, PS] = await Promise.all([pD, pS]); },
    // after each figure's rig.solve(): visible flags, render origin R [x, z]; jump: no motion (after a teleport)
    update(vis, R, jump) {
      for (let k = 0; k < NF; k++) {
        show[k] = vis[k] ? 1 : 0;
        if (!show[k]) { hasPrev[k] = 0; continue; }
        const S = figs[k].rig.S, P = prev[k], n = figs[k].rig.n;
        if (!hasPrev[k] || jump) P.set(S);
        const o0 = k * 2 * PER * 4;
        for (let b = 0; b < n; b++) for (let pass = 0; pass < 2; pass++) {
          const M = pass ? P : S, o = o0 + pass * PER * 4 + b * 12, s = b * 12;
          for (let r = 0; r < 3; r++) {
            D[o + r * 4] = M[s + r * 4]; D[o + r * 4 + 1] = M[s + r * 4 + 1]; D[o + r * 4 + 2] = M[s + r * 4 + 2];
            D[o + r * 4 + 3] = M[s + r * 4 + 3] - (r === 0 ? R[0] : r === 2 ? R[1] : 0);
          }
        }
        P.set(S); hasPrev[k] = 1;
      }
      G.Q.writeBuffer(buf, 0, D);
    },
    draw: (p) => draw(p, PD),
    shadow(p, cascade, cbg) { if (cascade > 1) return; p.setBindGroup(2, cbg); draw(p, PS); },
  };
}
