// ============================================================================
// Terrain drawing: one CDLOD mesh sampled from the clipmap, used three ways.
//  - ground and vegetation shell: the mesh is lifted by the vegetation top where the near plants and trees are no
//    longer drawn (ADR 0010 canopy shell; the same trick for crops and reed beds beyond their blade radius), so
//    woods, carr, reed and grain keep their mass and silhouette to the horizon at the cost of terrain shading;
//  - water surfaces: the same mesh at each texel's own water level (ADR 0003), drawn after the opaque pass;
//  - shadow casting (depth only).
// The region supplies the look: groundSurf() and shellSurf() in W_SURF, and the water colours in W_WATERLOOK.
// ============================================================================
import { W_FRAME } from '../render/common.js';
import { QL } from '../quality/quality.js';

export const shellConsts = () => `
const CROP_R: f32 = ${QL.cropR.toFixed(1)};
const REED_R: f32 = ${QL.reedR.toFixed(1)};
const TREE_R: f32 = ${QL.treeNear.toFixed(1)};
const EDGE_R: f32 = ${QL.treeEdge.toFixed(1)};
`;

// shell kinds: 1 low crop, 2 tall herbs (reed), 3 shrubs (mantle, scrub), 4 wet wood, 5 wood
export const W_SHELL = /*wgsl*/`
// the lift of the shell: the vegetation top is bilinear, so next to a wood a crop or reed texel would borrow the
// crowns' height; low kinds are capped at their own tallest plant
fn vegLift(veg: f32, kind: u32, dist: f32, edge: f32) -> f32 { return select(min(veg, 3.5), veg, kind >= 4u) * shellK(kind, dist, edge); }
fn shellK(kind: u32, dist: f32, edge: f32) -> f32 {
  if (skip(1u)) { return 0.0; }
  if (kind == 1u) { return sstep((dist - CROP_R * 0.8) / (CROP_R * 0.4)); }
  if (kind == 2u) { return sstep((dist - REED_R * 0.8) / (REED_R * 0.35)); }
  if (kind == 3u) { return sstep((dist - TREE_R * 0.85) / (TREE_R * 0.3)); }
  if (kind >= 4u) {
    // set back inside the edge so the individual edge trees (drawn to EDGE_R) form the wood's outline, with their
    // own crowns against the sky, and the shell's rounded edge stays behind them
    let back = 16.0 * (1.0 - sstep((dist - EDGE_R * 0.6) / (EDGE_R * 0.4)));
    // the crowns round off over 14 m from the (set-back) edge (wider far away, where texels are coarse), so the
    // shell never stands as a wall
    let r = clamp((edge - back + 2.0) / max(14.0, dist * 0.045), 0.0, 1.0);
    return sstep((dist - TREE_R * 0.87) / (TREE_R * 0.27)) * r * (2.0 - r);
  }
  return 0.0;
}
fn kindAt(L: i32, p: vec2f) -> u32 { return u32(ldC(L, nearT(L, p)).a * 255.0 + 0.5); }
// ground height and shell lift of a patch vertex, sampled from the patch's level and blended into the next level
// by the morph factor, so a morphed boundary vertex matches the coarser neighbour exactly (the nearest-texel kind
// and the edge distance make the lift far from linear, so the two levels would otherwise tear open at wood edges)
fn vertH(xz: vec2f, Lp: i32, k: f32) -> vec2f {
  let L = clipLevel(xz, Lp, 1.0); let a = bilA(L, xz);
  let dist = length(vec3f(xz.x - u.cam.x, a.x - u.cam.y, xz.y - u.cam.z));
  var r = vec2f(a.x, vegLift(a.z, kindAt(L, xz), dist, a.w));
  if (k > 0.0) {
    let L2 = clipLevel(xz, Lp + 1, 1.0); let b = bilA(L2, xz);
    r = mix(r, vec2f(b.x, vegLift(b.z, kindAt(L2, xz), dist, b.w)), k);
  }
  return r;
}
`;

const W_TER_VS = /*wgsl*/`
struct TOut { @builtin(position) pos: vec4f, @location(0) rel: vec3f, @location(1) cur: vec4f, @location(2) prev: vec4f, @location(3) shell: f32 }
fn patchPoint(vi: u32, inst: vec4f) -> vec3f {
  let g = vec2f(f32(vi % 33u), f32(vi / 33u));
  let p0 = inst.xy + g * inst.z;
  let dist = length(vec3f(p0.x - u.cam.x, max(u.cam.y - 30.0, 0.0), p0.y - u.cam.z));
  let k = clamp((dist - 0.75 * inst.w) / (0.25 * inst.w), 0.0, 1.0);
  return vec3f(inst.xy + (g - fract(g * 0.5) * 2.0 * k) * inst.z, k);
}
fn patchLevel(inst: vec4f) -> i32 { return i32(round(log2(inst.z / 0.25))); }
`;

export function terrainShaders(region) {
  const head = W_FRAME + shellConsts() + W_SHELL + region.W_SURF + W_TER_VS;
  const ground = head + /*wgsl*/`
@vertex fn vs(@builtin(vertex_index) vi: u32, @location(0) inst: vec4f) -> TOut {
  let pk = patchPoint(vi, inst); let xz = pk.xy;
  let hs = vertH(xz, patchLevel(inst), pk.z); let sh = hs.y;
  let wp = vec3f(xz.x, hs.x + sh, xz.y);
  var o: TOut;
  let rel = curve(wp - u.cam.xyz);
  o.pos = u.vp * vec4f(rel, 1.0);
  o.cur = u.vpNJ * vec4f(rel, 1.0);
  o.prev = u.vpPrev * vec4f(curve(wp - u.camPrev.xyz), 1.0);
  o.rel = wp - u.cam.xyz; o.shell = sh;
  return o;
}
fn hAt(L: i32, p: vec2f, kind: u32, dist: f32) -> f32 { let a = bilA(L, p); return a.x + vegLift(a.z, kind, dist, a.w); }
@fragment fn fs(i: TOut) -> FOut {
  let rel = i.rel;
  let p = u.cam.xz + rel.xz;
  let dist = length(rel);
  let fp = dist * 2.0 * length(u.up.xyz) * u.vpSize.w;
  let Lmin = clamp(i32(floor(log2(max(fp * 0.7, 0.25) / 0.25))), 0, 12);
  let L = clipLevel(p, Lmin, 2.0);
  let s = clipS(L);
  let nt = nearT(L, p);
  let c = smpC(L, p);
  var kind = u32(ldC(L, nt).a * 255.0 + 0.5);
  // high on a crown wall over a low texel (the wall spans the texel boundary): shade it as the wood next door
  if (i.shell > 4.0 && kind < 4u) {
    for (var q = 0; q < 4; q++) { let o = vec2i(select(-1, 1, (q & 1) == 1) * select(1, 0, q > 1), select(-1, 1, (q & 1) == 1) * select(0, 1, q > 1));
      kind = max(kind, u32(ldC(L, nt + o).a * 255.0 + 0.5)); }
  }
  let a = bilA(L, p);
  let k = shellK(kind, dist, a.w);
  // on a wood or reed shell the light comes from the shell's own scale (texels of 4 m and more), not from crown domes
  // finer than its triangles: those, seen side-on from far away, light up as vertical streaks like a rock face
  let Ln = select(L, clipLevel(p, max(Lmin, 4), 2.0), kind >= 2u && i.shell > 0.15);
  let e = max(clipS(Ln), fp);
  let n = normalize(vec3f(hAt(Ln, p - vec2f(e, 0.0), kind, dist) - hAt(Ln, p + vec2f(e, 0.0), kind, dist), 2.0 * e,
                          hAt(Ln, p - vec2f(0.0, e), kind, dist) - hAt(Ln, p + vec2f(0.0, e), kind, dist)));
  let b = smpB(L, p);
  let mat = u32(textureLoad(tB, nt & vec2i(CM), L, 0).a * 255.0 + 0.5);
  let d = textureLoad(tD, nt & vec2i(CM), L, 0);
  let w = worldXZ(p);
  var sf: Surf;
  let onShell = i.shell > 0.15 && k > 0.0;
  if (onShell) { sf = shellSurf(kind, w, d.y, c.z, b.rgb * b.rgb, n, dist, clamp(i.shell / max(bilA(Ln, p).z, 0.1), 0.0, 1.0)); }
  else { sf = groundSurf(mat, b.rgb * b.rgb, w, c, d, dist, fp); }
  let nn = normalize(n + vec3f(sf.bump.x, 0.0, sf.bump.y));
  let sh = select(1.0, shadowAt(rel, nn, true), u.sun.w > 0.0);
  var col = light(sf.alb, nn, rel, sh * sf.occ, sf.occ) * interiorF(rel, nn);
  // water too thin for this texel (ditches and creeks at distance): a reflective line, box-filtered by the generator
  // (near the camera the water pass draws the real surface, so the line fades out there)
  let thin = c.x * sstep((dist - 70.0) / 30.0);
  if (thin > 0.004 && !onShell) {
    let V = normalize(rel);
    var R = reflect(V, vec3f(0.0, 1.0, 0.0)); R.y = abs(R.y);
    let fres = 0.03 + 0.97 * pow(1.0 - max(-V.y, 0.0), 5.0);
    let wcol = mix(waterTint(u32(d.z * 255.0 + 0.5)) * (u.sky.rgb + u.sunCol.rgb * 0.15), skyCol(R), fres);
    col = mix(col, wcol, thin);
  }
  var o: FOut;
  o.c = vec4f(applyFog(col, curve(rel), i.pos.xy), 1.0);
  o.v = vel(i.cur, i.prev);
  return o;
}
`;
  const shadow = head + /*wgsl*/`
@group(1) @binding(0) var<uniform> cas: vec4u;
@vertex fn vs(@builtin(vertex_index) vi: u32, @location(0) inst: vec4f) -> @builtin(position) vec4f {
  let pk = patchPoint(vi, inst); let xz = pk.xy;
  let hs = vertH(xz, patchLevel(inst), pk.z);
  return u.sh[cas.x] * vec4f(vec3f(xz.x, hs.x + hs.y, xz.y) - u.cam.xyz, 1.0);
}
`;
  return { ground, shadow, head };
}
