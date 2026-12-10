// ============================================================================
// Frame uniforms and the shared WGSL every scene pass includes: clipmap sampling, sky, clouds, haze and mist,
// sun light with cascaded shadows. Positions on the GPU are relative to the render origin R (ADR 0002), a multiple
// of 1024 m that follows the camera; the camera itself is cam.xyz in that frame.
// ============================================================================
import { W_HASH } from '../core/hash.js';

export const CLIP_N = 512, CLIP_LEVELS = 13, CLIP_S0 = 0.25;
// float offsets into the frame uniform block (UB in renderer.js)
export const U_ = {
  vp: 0, vpNJ: 16, vpPrev: 32, sh: 48, cam: 96, camPrev: 100, right: 104, up: 108, fwd: 112, sun: 116, sunCol: 120, sky: 124,
  vpSize: 128, fog: 132, splits: 136, planes: 140, origin: 156, zen: 160, hor: 164, cloud: 168, wind: 172, haze: 176,
  player: 180, misc: 184, hazeCol: 188, clip: 192, size: 256,
};

export const W_U = /*wgsl*/`
struct U {
  vp: mat4x4f, vpNJ: mat4x4f, vpPrev: mat4x4f,   // camera-relative view-projection: jittered, plain, last frame's
  sh: array<mat4x4f, 3>,                         // shadow cascades (camera-relative in, light clip out)
  cam: vec4f,        // camera (render-origin frame), w: time (s)
  camPrev: vec4f,    // last frame's camera, w: dt (s)
  right: vec4f,      // camera right * tan(fov x / 2)
  up: vec4f,         // camera up * tan(fov y / 2)
  fwd: vec4f,        // camera forward
  sun: vec4f,        // direction to the sun, w: daylight 0..1
  sunCol: vec4f,     // direct sun radiance, w: exposure
  sky: vec4f,        // ambient sky light, w: ground bounce
  vpSize: vec4f,     // internal viewport w, h, 1/w, 1/h
  fog: vec4f,        // froxel near, far, 1/ln(far/near), slices
  splits: vec4f,     // cascade far ends (view depth), w: shadow map size
  planes: array<vec4f, 4>,
  origin: vec4f,     // render origin x, z (world m), w: earth curvature 1/2R
  zen: vec4f,        // sky colour overhead, w: cloud cover 0..1
  hor: vec4f,        // sky colour at the horizon, w: cloud base (m)
  cloud: vec4f,      // cloud underside colour, w: cloud type (0 thin high, 1 unbroken stratus, 2 broken stratocumulus)
  wind: vec4f,       // wind direction x, z (towards), speed m/s, gust time
  haze: vec4f,       // visibility (m), clear distance (m), mist density, mist depth (m)
  player: vec4f,     // player feet (render-origin frame), w: water depth at the player
  misc: vec4f,       // x frame number, y skip bits, z interior light factor, w machine drive daylight
  hazeCol: vec4f,    // haze tint, w: sun glow strength
  clip: array<vec4i, 13>, // per level: window min corner (world texel index x, z), render origin in texels (x, z)
}
`;

// clipmap: texture arrays, one layer per level; texel (i, j) of level L lies at world (i, j) * 0.25 * 2^L
export const W_CLIP = /*wgsl*/`
const CN: i32 = 512;
const CM: i32 = 511;
fn clipS(L: i32) -> f32 { return 0.25 * exp2(f32(L)); }
// finest level at or above minL whose window holds the local point p with a margin of m texels
fn clipLevel(p: vec2f, minL: i32, m: f32) -> i32 {
  for (var L = minL; L < 12; L++) {
    let c = u.clip[L];
    let t = p / clipS(L) + vec2f(c.zw - c.xy);
    if (all(t > vec2f(m)) && all(t < vec2f(f32(CN) - 1.0 - m))) { return L; }
  }
  return 12;
}
fn clipT(L: i32, p: vec2f) -> vec2f { let c = u.clip[L]; return p / clipS(L) + vec2f(c.zw); }
fn ldA(L: i32, t: vec2i) -> vec4f { return textureLoad(tA, t & vec2i(CM), L, 0); }
fn ldC(L: i32, t: vec2i) -> vec4f { return textureLoad(tC, t & vec2i(CM), L, 0); }
fn ldD(L: i32, t: vec2i) -> vec4f { return textureLoad(tD, t & vec2i(CM), L, 0); }
// bilinear of the float channels (rgba32float is not filterable everywhere)
fn bilA(L: i32, p: vec2f) -> vec4f {
  let t = clipT(L, p) ; let b = floor(t); let f = t - b; let i = vec2i(b);
  return mix(mix(ldA(L, i), ldA(L, i + vec2i(1, 0)), f.x), mix(ldA(L, i + vec2i(0, 1)), ldA(L, i + vec2i(1, 1)), f.x), f.y);
}
fn nearT(L: i32, p: vec2f) -> vec2i { return vec2i(floor(clipT(L, p) + 0.5)); }
fn groundH(p: vec2f) -> f32 { let L = clipLevel(p, 0, 2.0); return bilA(L, p).x; }
fn worldXZ(p: vec2f) -> vec2f { return p + u.origin.xy; }
fn curve(rel: vec3f) -> vec3f { return vec3f(rel.x, rel.y - dot(rel.xz, rel.xz) * u.origin.w, rel.z); }
`;
// filtered samples of the 8-bit channels (frame passes only)
export const W_CLIPS = /*wgsl*/`
fn smpB(L: i32, p: vec2f) -> vec4f { let t = clipT(L, p) + 0.5; return textureSampleLevel(tB, sRep, t / f32(CN), L, 0.0); }
fn smpC(L: i32, p: vec2f) -> vec4f { let t = clipT(L, p) + 0.5; return textureSampleLevel(tC, sRep, t / f32(CN), L, 0.0); }
`;

// sky, clouds and haze: a cheap analytic sky lit by the weather state; the cloud deck is a 2.5D layer
export const W_SKY = /*wgsl*/`
fn skyBase(d: vec3f) -> vec3f {
  let y = max(d.y, 0.0);
  var c = mix(u.hor.rgb, u.zen.rgb, pow(y, 0.45));
  c = mix(c, u.hor.rgb * 0.92, sstep(-d.y * 6.0));
  let mu = max(dot(d, u.sun.xyz), 0.0);
  c += u.sunCol.rgb * u.hazeCol.w * (0.06 * pow(mu, 5.0) + 0.25 * pow(mu, 40.0)) * (1.0 - 0.7 * u.zen.w);
  return c;
}
// cloud density at a world point on the deck (0..1)
fn cloudDens(w: vec2f) -> f32 {
  let cov = u.zen.w; let ty = u.cloud.w;
  let q = w + u.wind.xy * u.cam.w * 4.0;
  if (ty < 0.5) {
    // thin high streaks: stretched along the wind
    let a = vec2f(u.wind.x, u.wind.y); let b = vec2f(-a.y, a.x);
    let s = vec2f(dot(q, a) / 9000.0, dot(q, b) / 1400.0);
    let n = fbm(s + 3.0) * 0.7 + vnoise(s * 4.0) * 0.3;
    return sstep((n - (1.0 - cov) * 0.75 - 0.3) * 4.0) * 0.55;
  }
  let n = fbm(q / 2600.0) * 0.62 + vnoise(q / 640.0) * 0.26 + vnoise(q / 170.0) * 0.12;
  if (ty < 1.5) { return 0.82 + 0.18 * n; }
  return sstep((n - (1.0 - cov) * 0.95 - 0.07) * 5.0);
}
fn skyCol(d: vec3f) -> vec3f {
  var c = skyBase(d);
  if (d.y > 0.0 && u.zen.w > 0.01) {
    let hgt = select(u.hor.w, 7000.0, u.cloud.w < 0.5);
    let t = (hgt - u.cam.y) / max(d.y, 0.02);
    let wp = worldXZ(u.cam.xz) + d.xz * t;
    let den = cloudDens(wp);
    let mu = max(dot(d, u.sun.xyz), 0.0);
    // underside lit by the sky, thinner parts let the sun through, edges near the sun glow
    var cc = u.cloud.rgb * (1.05 - 0.35 * den);
    cc += u.sunCol.rgb * (0.10 * (1.0 - den) + 0.6 * pow(mu, 12.0) * (1.0 - den) * den) * select(0.3, 1.0, u.cloud.w < 0.5);
    let fade = exp(-t / 45000.0);
    c = mix(c, cc, den * fade);
  }
  return c;
}
fn cloudShadow(w: vec2f, y: f32) -> f32 {
  if (u.cloud.w < 1.5 || u.zen.w < 0.05) { return 1.0; }
  let t = (u.hor.w - y) / max(u.sun.y, 0.1);
  return 1.0 - 0.92 * cloudDens(w + u.sun.xz * t);
}
// haze: Koschmieder extinction from the visibility, weaker with height, nothing inside the clear distance
fn hazeT(rel: vec3f) -> f32 {
  let dist = length(rel);
  let d = max(dist - u.haze.y, 0.0);
  // haze thins with height (scale height 300 m): the mean density along the ray, so far mountains rise out of it
  let y0 = max(u.cam.y, 0.0); let y1 = max(u.cam.y + rel.y, 0.0); let dy = y1 - y0;
  let hk = select(300.0 * (exp(-y0 / 300.0) - exp(-y1 / 300.0)) / dy, exp(-y0 / 300.0), abs(dy) < 1.0);
  return exp(-3.0 / u.haze.x * d * hk);
}
fn hazeColor(dn: vec3f) -> vec3f {
  let mu = max(dot(dn, u.sun.xyz), 0.0);
  return u.hazeCol.rgb * mix(u.hor.rgb, skyBase(normalize(vec3f(dn.x, 0.04, dn.z))), 0.5) + u.sunCol.rgb * u.hazeCol.w * 0.25 * pow(mu, 8.0);
}
fn applyFog(col: vec3f, rel: vec3f, fc: vec2f) -> vec3f {
  let th = hazeT(rel);
  var c = mix(hazeColor(normalize(rel)), col, th);
  if (u.haze.z > 0.0) {
    let vd = max(dot(rel, u.fwd.xyz), u.fog.x);
    let w = log(vd / u.fog.x) * u.fog.z - 0.5 / u.fog.w;
    let f = textureSampleLevel(tFog, sLin, vec3f(fc * u.vpSize.zw, clamp(w, 0.0, 1.0)), 0.0);
    c = c * f.a + f.rgb;
  }
  return c;
}
`;

// sun shadow from the cascades (surfaces: 4 taps, offset along the normal)
export const W_SHADOWLOOK = /*wgsl*/`
fn shadowAt(rel: vec3f, n: vec3f, pcf: bool) -> f32 {
  let vd = dot(rel, u.fwd.xyz);
  if (vd > u.splits.z || u.sun.w <= 0.0) { return 1.0; }
  var c = 0; var off = 0.05;
  if (vd > u.splits.x) { c = 1; off = 0.2; }
  if (vd > u.splits.y) { c = 2; off = 0.9; }
  let p = u.sh[c] * vec4f(rel + n * off, 1.0);
  let uv = p.xy * vec2f(0.5, -0.5) + 0.5;
  if (any(uv < vec2f(0.0)) || any(uv > vec2f(1.0)) || p.z > 1.0) { return 1.0; }
  let z = p.z - 0.0003 * f32(c + 1);
  if (!pcf) { return textureSampleCompareLevel(tSh, sCmp, uv, c, z); }
  let o = 0.75 / u.splits.w;
  return 0.25 * (textureSampleCompareLevel(tSh, sCmp, uv + vec2f(-o, -o), c, z) + textureSampleCompareLevel(tSh, sCmp, uv + vec2f(o, -o), c, z)
       + textureSampleCompareLevel(tSh, sCmp, uv + vec2f(-o, o), c, z) + textureSampleCompareLevel(tSh, sCmp, uv + vec2f(o, o), c, z));
}
`;

// group 0 of every scene pass
export const W_FRAME = W_U + W_HASH + /*wgsl*/`
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var sLin: sampler;
@group(0) @binding(2) var sCmp: sampler_comparison;
@group(0) @binding(3) var tSh: texture_depth_2d_array;
@group(0) @binding(4) var tFog: texture_3d<f32>;
@group(0) @binding(5) var tA: texture_2d_array<f32>;
@group(0) @binding(6) var tB: texture_2d_array<f32>;
@group(0) @binding(7) var tC: texture_2d_array<f32>;
@group(0) @binding(8) var tD: texture_2d_array<f32>;
@group(0) @binding(9) var sRep: sampler;
@group(0) @binding(10) var<storage, read> mach: array<vec4f>;
struct FOut { @location(0) c: vec4f, @location(1) v: vec2f }
fn vel(cur: vec4f, prev: vec4f) -> vec2f { return (cur.xy / cur.w - prev.xy / prev.w) * vec2f(0.5, -0.5); }
fn skip(bit: u32) -> bool { return (bitcast<u32>(u.misc.y) & bit) != 0u; }
` + W_CLIP + W_CLIPS + W_SKY + W_SHADOWLOOK + /*wgsl*/`
// light at a surface: sun (shadowed, through cloud gaps), sky dome, ground bounce; occ: sky occlusion 0..1
fn light(alb: vec3f, n: vec3f, rel: vec3f, sh: f32, occ: f32) -> vec3f {
  let w = worldXZ(u.cam.xz + rel.xz);
  let cs = cloudShadow(w, u.cam.y + rel.y);
  let ndl = max(dot(n, u.sun.xyz), 0.0);
  let amb = u.sky.rgb * (0.6 + 0.4 * n.y) * occ + u.sky.rgb * u.sky.w * (0.5 - 0.5 * n.y);
  return alb * (u.sunCol.rgb * ndl * sh * cs + amb);
}
// inside a machine's hollow tower: per machine near the camera two entries, (x, z, inner apothem, top height) and
// (sides, heading, 0, 0); the distance is measured to the polygon (a battered outer face can come closer to the
// axis than the inner corners, so a round test would darken the outside or light the inside)
fn interiorF(rel: vec3f, n: vec3f) -> f32 {
  let p = u.cam.xyz + rel;
  let nm = u32(mach[0].x);
  for (var i = 0u; i < nm; i++) {
    let m = mach[1u + 2u * i]; let g = mach[2u + 2u * i];
    let v = p.xz - m.xy; let d = length(v);
    let seg = 6.2831853 / g.x;
    let t = atan2(v.y, v.x) - g.y + seg * 0.5;
    let dp = d * cos(t - floor(t / seg) * seg - seg * 0.5);
    if (dp < m.z && p.y < m.w) {
      // lit only through the arch (local -z, world hdir(heading)): faces turned to the arch and near it catch a rim
      // of daylight, the rest stays at the interior level (spec item 34: 15-25 % of outside light on average)
      let ad = vec2f(sin(g.y), -cos(g.y));
      let t = clamp(dot(v, ad) / m.z, -1.0, 1.0);
      let ta = 0.5 + 0.5 * t;
      // the back wall and the floor face the opening and take most of its light; faces near the arch catch a rim
      let fa = max(dot(n.xz, ad), 0.0);
      let lit = u.misc.z * (0.9 + 1.6 * fa * (0.45 + 0.55 * ta) + 0.9 * max(n.y, 0.0) * (0.5 + 0.5 * ta) + 2.2 * fa * ta * ta);
      return mix(lit, 1.0, sstep((dp - m.z + 0.08) / 0.08));
    }
  }
  return 1.0;
}
`;

export const SKIP_BITS = { shell: 1, trees: 2, fringe: 4, cover: 8, water: 16, mist: 32, clouds: 64, shadows: 128, machines: 256, animals: 512, post: 1024, gen: 2048, ssr: 4096 };
