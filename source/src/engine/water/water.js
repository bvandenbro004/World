// ============================================================================
// Water surfaces (ADR 0003, WORLD-33): the terrain mesh at each texel's own water level, drawn after the opaque pass
// into its own target (composited by the post pre-pass). Every ditch, creek, mere, river and the sea has its own
// level from the generator. Look by water-body type (region W_WATERLOOK): still, peat-dark, silty river, sea.
// Screen-space reflections against the opaque depth with a sky fallback (High/Medium), sky only on Low; the
// bed seen through the water from the opaque colour, absorbed by depth; ripples from the shared wind; wading rings
// around the player's legs.
// ============================================================================
import { shellConsts, W_SHELL } from '../terrain/terrain.js';
import { W_FRAME } from '../render/common.js';
import { QL } from '../quality/quality.js';

export function waterShader(region) {
  return W_FRAME + shellConsts() + W_SHELL + region.W_SURF + /*wgsl*/`
@group(1) @binding(0) var tOpq: texture_2d<f32>;
@group(1) @binding(1) var tDep: texture_depth_2d;
struct WOut { @builtin(position) pos: vec4f, @location(0) rel: vec3f }
fn wy(L: i32, t: vec2i) -> f32 { let a = ldA(L, t); return select(a.x - 2.0, a.y, a.y > a.x - 0.02); }
fn bilW(L: i32, p: vec2f) -> f32 {
  let t = clipT(L, p); let b = floor(t); let f = t - b; let i = vec2i(b);
  return mix(mix(wy(L, i), wy(L, i + vec2i(1, 0)), f.x), mix(wy(L, i + vec2i(0, 1)), wy(L, i + vec2i(1, 1)), f.x), f.y);
}
// the inland sea: a few long swells (0.2-0.5 m) moving with the wind
fn swell(w: vec2f, t: f32) -> vec3f {
  var h = 0.0; var g = vec2f(0.0);
  let wd = normalize(u.wind.xy + vec2f(1e-4));
  for (var k = 0; k < 4; k++) {
    let a = f32(k) * 0.7 - 1.0;
    let d = normalize(wd + vec2f(-wd.y, wd.x) * a * 0.5);
    let lam = 34.0 / (1.0 + f32(k) * 0.9);
    let kk = 6.2831853 / lam; let amp = 0.11 / (1.0 + f32(k));
    let ph = dot(d, w) * kk - t * sqrt(9.81 * kk);
    h += amp * sin(ph); g += amp * kk * cos(ph) * d;
  }
  return vec3f(h, g);
}
@vertex fn vs(@builtin(vertex_index) vi: u32, @location(0) inst: vec4f) -> WOut {
  let g = vec2f(f32(vi % 33u), f32(vi / 33u));
  let p0 = inst.xy + g * inst.z;
  let dist = length(vec3f(p0.x - u.cam.x, max(u.cam.y - 30.0, 0.0), p0.y - u.cam.z));
  let k = clamp((dist - 0.75 * inst.w) / (0.25 * inst.w), 0.0, 1.0);
  let xz = inst.xy + (g - fract(g * 0.5) * 2.0 * k) * inst.z;
  let L = clipLevel(xz, i32(round(log2(inst.z / 0.25))), 1.0);
  var y = bilW(L, xz);
  let wt = u32(ldD(L, nearT(L, xz)).z * 255.0 + 0.5);
  if (wt == 4u) { y += swell(worldXZ(xz), u.cam.w).x * (1.0 - sstep((dist - 800.0) / 800.0)); }
  var o: WOut;
  let wp = vec3f(xz.x, y, xz.y);
  o.rel = wp - u.cam.xyz;
  o.pos = u.vp * vec4f(curve(o.rel), 1.0);
  return o;
}
const NEARZ: f32 = 0.1;
fn ssr(rel: vec3f, R: vec3f, fc: vec2f) -> vec4f {
  // march the reflected ray in steps that grow with distance; hit where it passes behind the opaque depth
  let d0 = length(rel);
  var t = 0.4 + d0 * 0.01; var prev = 0.0;
  for (var k = 0; k < 28; k++) {
    let q = rel + R * t;
    let c = u.vpNJ * vec4f(q, 1.0);
    if (c.w <= 0.0) { break; }
    let uv = c.xy / c.w * vec2f(0.5, -0.5) + 0.5;
    if (any(uv < vec2f(0.0)) || any(uv > vec2f(1.0))) { break; }
    let px = vec2i(uv * u.vpSize.xy);
    let dz = textureLoad(tDep, px, 0);
    let sceneVD = select(1e7, NEARZ / dz, dz > 0.0);
    let rayVD = c.w;
    if (rayVD > sceneVD && rayVD - sceneVD < 0.6 + 0.08 * t) {
      let e = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
      return vec4f(textureLoad(tOpq, px, 0).rgb, sstep(e * 12.0) * (1.0 - f32(k) / 28.0));
    }
    prev = t;
    t = t * 1.22 + 0.25;
  }
  return vec4f(0.0);
}
@fragment fn fs(i: WOut) -> @location(0) vec4f {
  let rel = i.rel;
  let p = u.cam.xz + rel.xz;
  let w = worldXZ(p);
  let dist = length(rel);
  let L = clipLevel(p, 0, 2.0);
  let nt = nearT(L, p);
  let d = ldD(L, nt);
  let wt = u32(d.z * 255.0 + 0.5);
  let wl = rel.y + u.cam.y;
  let bed = bilA(L, p).x;
  let depth = max(wl - bed, 0.0);
  let V = normalize(rel);
  // ripples: wind-driven, finer and calmer on sheltered still water; swell on the sea
  let tm = u.cam.w;
  let ws = clamp(u.wind.z / 8.0, 0.05, 1.0) * select(0.45, 1.0, wt >= 3u);
  let fade = 1.0 - sstep((dist - 60.0) / 400.0);
  let wd = u.wind.xy * tm * 0.35;
  var g = vec2f(vnoise(w * 0.9 - wd) - 0.5, vnoise(w * 0.9 + 31.0 - wd.yx) - 0.5) * 0.10
        + vec2f(vnoise(w * 3.1 - wd * 1.7) - 0.5, vnoise(w * 3.3 + 7.0 - wd * 1.6) - 0.5) * 0.05;
  g *= ws * fade;
  if (wt == 4u) { g += swell(w, tm).yz * (1.0 - sstep((dist - 800.0) / 800.0)); }
  if (wt == 3u || wt == 5u) { g += vec2f(vnoise(w * 0.5 + vec2f(0.0, tm * 0.4)) - 0.5, 0.0) * 0.05 * fade; }
  // rings and a little splash around the legs while wading
  let pr = p - u.player.xz;
  let rr = length(pr);
  if (u.player.w > 0.05 && rr < 16.0) {
    // rings spreading out from the legs, readable a few metres out where the eye sees them
    let ring = sin(rr * 4.5 - tm * 3.2) * exp(-rr * 0.22) * 0.16 + sin(rr * 11.0 - tm * 5.0) * exp(-rr * 1.1) * 0.25;
    g += pr / max(rr, 1e-3) * ring;
  }
  let n = normalize(vec3f(-g.x, 1.0, -g.y));
  var R = reflect(V, n); R.y = abs(R.y) + 0.01; R = normalize(R);
  let cosv = max(dot(-V, n), 0.0);
  // under a carr or wood canopy the water is shaded, littered and barely reflects; silty river water shows its
  // own colour more than a mirror would
  let under = kindAt(L, p) >= 4u;
  // small still waters (ditches, creeks, pools; peat water other than the open meres, feat >= 0.85) are dark and
  // littered: they mirror the sky less than open water does
  let small = wt == 1u || wt == 5u || (wt == 2u && d.w < 0.85);
  let fres = (0.02 + 0.98 * pow(1.0 - cosv, 5.0)) * select(select(select(1.0, 0.5, small), 0.6, wt == 3u), 0.25, under);
  var refl = skyCol(R);
  if (SSR_ON && !skip(4096u) && dist < 1500.0) { let s = ssr(curve(rel), R, i.pos.xy); refl = mix(refl, s.rgb, s.a); }
  let sh = shadowAt(rel, vec3f(0.0, 1.0, 0.0), false);
  let spec = pow(max(dot(R, u.sun.xyz), 0.0), 600.0) * 40.0 * sh * cloudShadow(w, wl);
  // the bed through the water, then the water's own colour by depth
  let fcc = clamp(vec2i(i.pos.xy + n.xz * 6.0), vec2i(0), vec2i(u.vpSize.xy) - 1);
  let bedC = textureLoad(tOpq, fcc, 0).rgb;
  let absorb = waterAbsorb(wt);
  let path = depth / max(cosv, 0.2);
  let tr = exp(-absorb * path);
  let deep = waterTint(wt) * (u.sky.rgb * 0.9 + u.sunCol.rgb * max(u.sun.y, 0.0) * 0.25 * sh);
  var body = bedC * tr + deep * (1.0 - tr);
  if (wt == 3u) { body = mix(body, waterTint(wt) * 1.65 * (u.sky.rgb * 0.75 + u.sunCol.rgb * max(u.sun.y, 0.0) * 0.3 * sh), 0.55); }
  if (under) { body = mix(body, waterTint(2u) * 0.9 * u.sky.rgb, 0.6); }
  var col = mix(body, refl, fres) + u.sunCol.rgb * spec;
  // things floating on still water: duckweed, lily pads (region)
  let fl = waterFloat(wt, d.w, w, depth, dist);
  if (fl.a > 0.0) { col = mix(col, light(fl.rgb, vec3f(0.0, 1.0, 0.0), rel, sh, 1.0), fl.a); }
  // wading: a soft ring of froth where the legs break the surface
  if (u.player.w > 0.05) { col = mix(col, u.sky.rgb * 0.9 + u.sunCol.rgb * 0.3, sstep(1.0 - abs(rr - 0.35) * 6.0) * 0.35); }
  return vec4f(applyFog(col, curve(rel), i.pos.xy), 1.0);
}
`.replace('SSR_ON', QL.ssr ? 'true' : 'false');
}
