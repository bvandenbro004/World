// ============================================================================
// WGSL for the M1 performance test (WORLD-26). Greybox: neutral materials, no region content.
// ============================================================================

// Frame uniforms, shared by every pass. Positions on the GPU are relative to the camera (ADR 0002 render origin).
const W_U = /*wgsl*/`
struct U {
  vp: mat4x4f,              // jittered view-projection (camera-relative, reverse-Z, infinite far)
  vpNJ: mat4x4f,            // the same without jitter
  vpPrev: mat4x4f,          // last frame's, without jitter, relative to last frame's camera
  sh: array<mat4x4f, 3>,    // shadow cascades (camera-relative in, light clip out)
  cam: vec4f,               // camera position, w: time (s)
  camPrev: vec4f,           // last frame's camera, w: dt (s)
  right: vec4f,             // camera right * tan(fov x / 2)
  up: vec4f,                // camera up * tan(fov y / 2)
  fwd: vec4f,               // camera forward
  sun: vec4f,               // direction to the sun
  sunCol: vec4f,
  sky: vec4f,               // ambient sky light
  vpSize: vec4f,            // internal viewport w, h, 1/w, 1/h
  fog: vec4f,               // froxel near, far, 1/ln(far/near), slices
  splits: vec4f,            // cascade far ends (view depth)
  planes: array<vec4f, 4>,  // frustum side planes (camera-relative)
  misc: vec4f,              // x: walker count
}
`;

// noise and the polder layout: pure functions, used by terrain, walkers and mist
const W_LIB = /*wgsl*/`
fn hashU(x: u32) -> u32 { var h = x; h ^= h >> 16u; h *= 0x7feb352du; h ^= h >> 15u; h *= 0x846ca68bu; h ^= h >> 16u; return h; }
fn h2(i: vec2i) -> f32 { return f32(hashU((bitcast<u32>(i.x) * 1597334677u) ^ hashU(bitcast<u32>(i.y)))) * 2.3283064e-10; }
fn h3(i: vec3i) -> f32 { return f32(hashU((bitcast<u32>(i.x) * 1597334677u) ^ hashU((bitcast<u32>(i.y) * 3812015801u) ^ hashU(bitcast<u32>(i.z))))) * 2.3283064e-10; }
fn vnoise(p: vec2f) -> f32 {
  let i = vec2i(floor(p)); let f = fract(p); let s = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2i(1, 0)), s.x), mix(h2(i + vec2i(0, 1)), h2(i + vec2i(1, 1)), s.x), s.y);
}
fn vnoise3(p: vec3f) -> f32 {
  let i = vec3i(floor(p)); let f = fract(p); let s = f * f * (3.0 - 2.0 * f);
  let a = mix(mix(h3(i), h3(i + vec3i(1, 0, 0)), s.x), mix(h3(i + vec3i(0, 1, 0)), h3(i + vec3i(1, 1, 0)), s.x), s.y);
  let b = mix(mix(h3(i + vec3i(0, 0, 1)), h3(i + vec3i(1, 0, 1)), s.x), mix(h3(i + vec3i(0, 1, 1)), h3(i + vec3i(1, 1, 1)), s.x), s.y);
  return mix(a, b, s.z);
}
fn sstep(x: f32) -> f32 { let c = clamp(x, 0.0, 1.0); return c * c * (3.0 - 2.0 * c); }

// Greybox polders, rule-based per point (ADR 0003): units 1400 x 1000 m bounded by a single dike with a road
// (north-south, every 1400 m) and a canal between two dikes (east-west, every 1000 m). Each unit is cut into long
// strip fields with ditches between them and a cross ditch every 310 m. A walled city block sits south of the
// canal at the origin.
//   h: ground height, w: water level here, m: material, dd: distance to the nearest ditch centre (1e3: none),
//   hw: half width of that ditch's water
struct Ter { h: f32, w: f32, m: f32, dd: f32, hw: f32 }
const DITCH_W = -0.65;
const CANAL_W = 1.6;
fn terrain(p: vec2f) -> Ter {
  var t: Ter;
  let ux = p.x + 700.0;
  let cx = floor(ux / 1400.0); let lx = ux - cx * 1400.0;
  let cz = floor(p.y / 1000.0); let lz = p.y - cz * 1000.0;
  let dX = min(lx, 1400.0 - lx);
  let dZ = min(lz, 1000.0 - lz);
  let r = h2(vec2i(i32(cx), i32(cz)));
  let alongX = r < 0.5;
  let sw = 28.0 + floor(fract(r * 7.13) * 4.0) * 5.0;
  let s = select(lx, lz, alongX);
  let s2 = select(lz, lx, alongX);
  let k = floor(s / sw);
  let ds = abs(s - sw * round(s / sw));
  let dc = abs(s2 - 310.0 * round(s2 / 310.0));
  let hwS = 0.9 + fract(r * 3.7) * 0.4;
  let hwC = 1.7;
  // fields: slightly crowned strips, each at its own level
  let fr = h2(vec2i(i32(cx) * 131 + i32(k), i32(cz) * 7 + 3));
  let field = 0.05 + fr * 0.12 + 0.16 * sstep(ds / (sw * 0.5));
  // ditches: flat bottom at -1.25, banks out to the half width
  let xs = ds / hwS; let xc = dc / hwC;
  var h = min(mix(-1.25, field, sstep((xs - 0.3) / 0.7)), mix(-1.25, field, sstep((xc - 0.3) / 0.7)));
  t.m = select(0.0, 1.0, fract(k * 0.5) > 0.25);
  if (xs < xc) { t.dd = ds; t.hw = hwS * 0.62; } else { t.dd = dc; t.hw = hwC * 0.62; }
  // north-south dike with a road on top: +4.5 m, crest 6 m, slopes 1:3
  let dike = 4.5 * sstep((16.5 - dX) / 13.5);
  if (dike > h) { h = dike; t.m = select(2.0, 3.0, dX < 3.0); }
  // canal between two dikes: floor -1.2 m to 9 m out, inner bank up to the crest (+4 m, 21.5-26.5 m), outer slope
  if (dZ < 38.5) {
    var c = -1.2 + 5.2 * sstep((dZ - 9.0) / 12.5);
    if (dZ > 26.5) { c = 4.0 * sstep((38.5 - dZ) / 12.0); }
    if (dZ < 21.5) { h = c; t.m = 5.0; } else if (c > h) { h = c; t.m = select(2.0, 3.0, dZ < 26.5); }
  }
  // city ground: a flat +2.2 m platform with a 6 m edge
  let cd = max(max(-115.0 - p.x, p.x - 115.0), max(40.0 - p.y, p.y - 205.0));
  let cm = sstep(1.0 - cd / 6.0);
  if (cm > 0.0) { h = mix(h, 2.2, cm); if (cm > 0.5) { t.m = 4.0; } }
  if (h > field + 0.05) { t.dd = 1e3; }
  t.h = h;
  t.w = select(DITCH_W, CANAL_W, dZ < 21.5);
  return t;
}
`;

// Sun shadow from the cascades, for modules that bind the frame uniforms as u and the cascades as tSh / sCmp.
// Surfaces offset along their normal and take 4 taps; the mist takes one.
const W_SHADOWLOOK = /*wgsl*/`
fn shadowAt(rel: vec3f, n: vec3f, pcf: bool) -> f32 {
  let vd = dot(rel, u.fwd.xyz);
  if (vd > u.splits.z) { return 1.0; }
  var c = 0; var off = 0.04;
  if (vd > u.splits.x) { c = 1; off = 0.18; }
  if (vd > u.splits.y) { c = 2; off = 0.9; }
  let p = u.sh[c] * vec4f(rel + n * off, 1.0);
  let uv = p.xy * vec2f(0.5, -0.5) + 0.5;
  if (any(uv < vec2f(0.0)) || any(uv > vec2f(1.0)) || p.z > 1.0) { return 1.0; }
  let z = p.z - 0.0004;
  if (!pcf) { return textureSampleCompareLevel(tSh, sCmp, uv, c, z); }
  let o = 0.5 / 2048.0;
  return 0.25 * (textureSampleCompareLevel(tSh, sCmp, uv + vec2f(-o, -o), c, z) + textureSampleCompareLevel(tSh, sCmp, uv + vec2f(o, -o), c, z)
       + textureSampleCompareLevel(tSh, sCmp, uv + vec2f(-o, o), c, z) + textureSampleCompareLevel(tSh, sCmp, uv + vec2f(o, o), c, z));
}
`;

// main-pass bindings and the shared lighting: sky, shadows, mist
const W_MAIN = W_U + W_LIB + W_SHADOWLOOK + /*wgsl*/`
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var sLin: sampler;
@group(0) @binding(2) var sCmp: sampler_comparison;
@group(0) @binding(3) var tSh: texture_depth_2d_array;
@group(0) @binding(4) var tFog: texture_3d<f32>;
@group(0) @binding(5) var<storage, read> walkers: array<Wk>;
@group(0) @binding(6) var<storage, read> vis: array<u32>;

// a walker: pos + heading, last frame's pos + heading, (phase, last phase, height, look), (segment, t, speed, lane)
struct Wk { a: vec4f, b: vec4f, c: vec4f, d: vec4f }

struct FOut { @location(0) c: vec4f, @location(1) v: vec2f }

fn skyCol(d: vec3f) -> vec3f {
  let mu = dot(d, u.sun.xyz);
  let y = d.y;
  let zen = vec3f(0.26, 0.38, 0.56); let hor = vec3f(0.80, 0.78, 0.74);
  var c = mix(hor, zen, pow(clamp(y, 0.0, 1.0), 0.5));
  c = mix(c, hor * 0.85, sstep(-y * 8.0));
  let m = max(mu, 0.0);
  c += u.sunCol.rgb * (0.10 * pow(m, 6.0) + 0.35 * pow(m, 48.0));
  c += u.sunCol.rgb * 30.0 * smoothstep(0.99965, 0.9998, mu);
  return c * 1.6;
}


// optical depth of the high haze (the mist's thin upper term, 0.0004 exp(-y / 150)) along a ray piece
fn hazeOD(y0: f32, dy: f32, len: f32) -> f32 {
  let a = exp(-max(y0, 0.0) / 150.0);
  if (abs(dy) < 1e-3) { return 0.0004 * a * len; }
  return max(0.0004 * 150.0 * (a - exp(-max(y0 + dy * len, 0.0) / 150.0)) / dy, 0.0);
}
// froxel mist in front of the point, then analytic haze for what lies beyond the froxel grid
fn applyFog(col: vec3f, rel: vec3f, fc: vec2f) -> vec3f {
  let dist = length(rel); let dn = rel / dist;
  let vd = max(dot(rel, u.fwd.xyz), u.fog.x);
  let w = log(vd / u.fog.x) * u.fog.z - 0.5 / u.fog.w;
  let f = textureSampleLevel(tFog, sLin, vec3f(fc * u.vpSize.zw, clamp(w, 0.0, 1.0)), 0.0);
  let d0 = min(dist, u.fog.y * dist / vd);
  let th = exp(-hazeOD(u.cam.y + dn.y * d0, dn.y, dist - d0));
  let haze = skyCol(normalize(vec3f(dn.x, 0.03, dn.z))) * 0.75;
  return (col * th + haze * (1.0 - th)) * f.a + f.rgb;
}

fn vel(cur: vec4f, prev: vec4f) -> vec2f { return (cur.xy / cur.w - prev.xy / prev.w) * vec2f(0.5, -0.5); }

fn light(alb: vec3f, n: vec3f, sh: f32) -> vec3f {
  let ndl = max(dot(n, u.sun.xyz), 0.0);
  let amb = u.sky.rgb * (0.55 + 0.45 * n.y) + vec3f(0.10, 0.09, 0.07) * (0.5 - 0.5 * n.y);
  return alb * (u.sunCol.rgb * ndl * sh + amb);
}
`;

// ---------------------------------------------------------------- terrain (CDLOD patches, morphing)
const W_TERRAIN = W_MAIN + /*wgsl*/`
struct TOut { @builtin(position) pos: vec4f, @location(0) wp: vec3f, @location(1) cur: vec4f, @location(2) prev: vec4f }
@vertex fn vs(@builtin(vertex_index) vi: u32, @location(0) inst: vec4f) -> TOut {
  // inst: patch origin x z, cell size, LOD range. Odd grid vertices slide onto even ones as the range ends.
  let g = vec2f(f32(vi % 33u), f32(vi / 33u));
  let p0 = inst.xy + g * inst.z;
  let dist = length(vec3f(p0.x, 0.0, p0.y) - u.cam.xyz);
  let k = clamp((dist - 0.75 * inst.w) / (0.25 * inst.w), 0.0, 1.0);
  let gm = g - fract(g * 0.5) * 2.0 * k;
  let xz = inst.xy + gm * inst.z;
  let t = terrain(xz);
  let wp = vec3f(xz.x, t.h, xz.y);
  var o: TOut;
  let rel = wp - u.cam.xyz;
  o.pos = u.vp * vec4f(rel, 1.0);
  o.cur = u.vpNJ * vec4f(rel, 1.0);
  o.prev = u.vpPrev * vec4f(wp - u.camPrev.xyz, 1.0);
  o.wp = wp;
  return o;
}
@fragment fn fs(i: TOut) -> FOut {
  let p = i.wp.xz;
  let t = terrain(p);
  let fw = max(fwidth(t.dd), 1e-3);
  let fh = max(fwidth(t.h), 1e-3);
  let e = clamp(length(fwidth(p)) * 0.7, 0.06, 6.0);
  let n = normalize(vec3f(t.h - terrain(p + vec2f(e, 0.0)).h, e, t.h - terrain(p + vec2f(0.0, e)).h));
  let rel = i.wp - u.cam.xyz;
  let nz = vnoise(p * 0.31) * 0.6 + vnoise(p * 2.3) * 0.4;
  var alb = vec3f(0.34, 0.38, 0.27);
  if (t.m == 1.0) { alb = vec3f(0.39, 0.41, 0.29); }
  else if (t.m == 2.0) { alb = vec3f(0.31, 0.36, 0.24); }
  else if (t.m == 3.0) { alb = vec3f(0.47, 0.45, 0.41); }
  else if (t.m == 4.0) { alb = vec3f(0.42, 0.41, 0.39); }
  else if (t.m == 5.0) { alb = vec3f(0.36, 0.35, 0.31); }
  alb *= 0.8 + 0.4 * nz;
  alb = mix(alb, vec3f(0.20, 0.19, 0.16), sstep((t.w + 0.45 - t.h) * 2.5)); // wet banks
  let sh = shadowAt(rel, n, true);
  var col = light(alb, n, sh);
  // water: exact where the pixel resolves it, box-filtered coverage of the ditch band where it does not, so far
  // ditches stay thin bright lines instead of flickering
  let lo = max(t.dd - 0.5 * fw, -t.hw); let hi = min(t.dd + 0.5 * fw, t.hw);
  var cov = clamp((hi - lo) / fw, 0.0, 1.0);
  if (t.w == CANAL_W) { cov = clamp((t.w - t.h) / fh + 0.5, 0.0, 1.0); }
  if (cov > 0.0) {
    let V = normalize(rel);
    let tm = u.cam.w;
    let rn = vec2f(vnoise(p * 1.7 + vec2f(tm * 0.3, 0.0)) - 0.5, vnoise(p * 1.9 - vec2f(0.0, tm * 0.25) + 17.0) - 0.5) * 0.05;
    let nw = normalize(vec3f(rn.x, 1.0, rn.y));
    var R = reflect(V, nw); R.y = abs(R.y);
    let fres = 0.02 + 0.98 * pow(1.0 - max(dot(-V, nw), 0.0), 5.0);
    let spec = pow(max(dot(R, u.sun.xyz), 0.0), 400.0) * 12.0 * sh;
    let wat = mix(vec3f(0.035, 0.045, 0.045) * (u.sky.rgb + u.sunCol.rgb * 0.2), skyCol(R), fres) + u.sunCol.rgb * spec;
    col = mix(col, wat, cov);
  }
  var o: FOut;
  o.c = vec4f(applyFog(col, rel, i.pos.xy), 1.0);
  o.v = vel(i.cur, i.prev);
  return o;
}
`;

// ---------------------------------------------------------------- city block (one static mesh)
const W_CITY = W_MAIN + /*wgsl*/`
struct COut { @builtin(position) pos: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) col: vec4f, @location(3) cur: vec4f, @location(4) prev: vec4f }
@vertex fn vs(@location(0) p: vec3f, @location(1) n: vec4f, @location(2) c: vec4f) -> COut {
  var o: COut;
  let rel = p - u.cam.xyz;
  o.pos = u.vp * vec4f(rel, 1.0);
  o.cur = u.vpNJ * vec4f(rel, 1.0);
  o.prev = u.vpPrev * vec4f(p - u.camPrev.xyz, 1.0);
  o.wp = p; o.n = n.xyz; o.col = c;
  return o;
}
@fragment fn fs(i: COut) -> FOut {
  let n = normalize(i.n);
  let rel = i.wp - u.cam.xyz;
  let sh = shadowAt(rel, n, true);
  var col: vec3f;
  if (i.col.a < 0.5) {
    // glass: dark, reflects the sky
    let V = normalize(rel); let R = reflect(V, n);
    let fres = 0.04 + 0.96 * pow(1.0 - max(dot(-V, n), 0.0), 5.0);
    col = mix(i.col.rgb * u.sky.rgb, skyCol(R) * (0.3 + 0.7 * sh), fres * 0.8);
  } else {
    let q = i.wp * vec3f(4.0, 13.0, 4.0);
    let alb = i.col.rgb * (0.9 + 0.2 * vnoise(q.xy + q.z * 0.7));
    col = light(alb, n, sh);
  }
  var o: FOut;
  o.c = vec4f(applyFog(col, rel, i.pos.xy), 1.0);
  o.v = vel(i.cur, i.prev);
  return o;
}
`;

// ---------------------------------------------------------------- walkers (instanced from the GPU-culled lists)
// Shared by the full figure, the simple figure and their shadows: limbs swing about hip and shoulder.
const W_FIG = /*wgsl*/`
override LIST: u32 = 0u;
fn pose(p: vec3f, part: u32, ph: f32, hd: f32, s: f32) -> vec3f {
  var q = p;
  if (part >= 2u && part <= 5u) {
    let side = select(-1.0, 1.0, (part & 1u) == 1u);
    let pv = select(1.43, 0.93, part <= 3u);
    let a = sin(ph) * select(0.38, -0.5, part <= 3u) * side;
    let y = q.y - pv; let z = q.z;
    q.y = pv + y * cos(a) - z * sin(a);
    q.z = y * sin(a) + z * cos(a);
  }
  q *= s;
  q.y += abs(cos(ph)) * 0.025 * s;
  let ch = cos(hd); let sn = sin(hd);
  return vec3f(q.x * ch + q.z * sn, q.y, -q.x * sn + q.z * ch);
}
`;
const W_WALK = W_MAIN + W_FIG + /*wgsl*/`
struct WOut { @builtin(position) pos: vec4f, @location(0) wp: vec3f, @location(1) n: vec3f, @location(2) @interpolate(flat) col: vec3f, @location(3) cur: vec4f, @location(4) prev: vec4f }
fn pal(look: f32, slot: u32) -> vec3f {
  let h = hashU(u32(look * 16777216.0) + slot * 7919u);
  let v = f32(h & 255u) / 255.0; let w = f32((h >> 8u) & 255u) / 255.0;
  if (slot == 0u) { return mix(vec3f(0.62, 0.47, 0.38), vec3f(0.36, 0.25, 0.19), v); }
  let base = mix(vec3f(0.18, 0.17, 0.16), vec3f(0.62, 0.58, 0.52), v);
  return base * mix(vec3f(1.0), vec3f(1.15, 0.95, 0.8), w * 0.6);
}
@vertex fn vs(@location(0) p: vec3f, @location(1) n: vec4f, @location(2) at: vec4u, @builtin(instance_index) ii: u32) -> WOut {
  let w = walkers[vis[LIST + ii]];
  let s = w.c.z / 1.75;
  let wp = w.a.xyz + pose(p, at.x, w.c.x, w.a.w, s);
  let pp = w.b.xyz + pose(p, at.x, w.c.y, w.b.w, s);
  var o: WOut;
  let rel = wp - u.cam.xyz;
  o.pos = u.vp * vec4f(rel, 1.0);
  o.cur = u.vpNJ * vec4f(rel, 1.0);
  o.prev = u.vpPrev * vec4f(pp - u.camPrev.xyz, 1.0);
  o.wp = wp;
  o.n = pose(n.xyz, at.x, w.c.x, w.a.w, 1.0) - pose(vec3f(0.0), at.x, w.c.x, w.a.w, 1.0);
  o.col = pal(w.c.w, at.y);
  return o;
}
@fragment fn fs(i: WOut) -> FOut {
  let n = normalize(i.n);
  let rel = i.wp - u.cam.xyz;
  var o: FOut;
  o.c = vec4f(applyFog(light(i.col, n, shadowAt(rel, n, true)), rel, i.pos.xy), 1.0);
  o.v = vel(i.cur, i.prev);
  return o;
}
// beyond 300 m: a camera-facing sliver, two triangles
@vertex fn vsPt(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> WOut {
  let w = walkers[vis[LIST + ii]];
  let c = array<vec2f, 6>(vec2f(-1, 0), vec2f(1, 0), vec2f(1, 1), vec2f(-1, 0), vec2f(1, 1), vec2f(-1, 1))[vi];
  let rel0 = w.a.xyz - u.cam.xyz;
  let side = normalize(vec3f(-rel0.z, 0.0, rel0.x));
  let off = side * c.x * 0.24 * (1.0 - 0.4 * c.y) + vec3f(0.0, c.y * w.c.z, 0.0);
  var o: WOut;
  let rel = rel0 + off;
  o.pos = u.vp * vec4f(rel, 1.0);
  o.cur = u.vpNJ * vec4f(rel, 1.0);
  o.prev = u.vpPrev * vec4f(w.b.xyz + off - u.camPrev.xyz, 1.0);
  o.wp = w.a.xyz + off;
  o.n = -normalize(rel0);
  o.col = pal(w.c.w, 1u);
  return o;
}
`;

// ---------------------------------------------------------------- sky (drawn last where nothing else is)
const W_SKY = W_MAIN + /*wgsl*/`
struct SOut { @builtin(position) pos: vec4f }
@vertex fn vs(@builtin(vertex_index) vi: u32) -> SOut {
  var o: SOut;
  o.pos = vec4f(f32(vi & 1u) * 4.0 - 1.0, f32(vi >> 1u) * 4.0 - 1.0, 0.0, 1.0);
  return o;
}
@fragment fn fs(i: SOut) -> FOut {
  let ndc = (i.pos.xy * u.vpSize.zw * 2.0 - 1.0) * vec2f(1.0, -1.0);
  let d = normalize(u.fwd.xyz + ndc.x * u.right.xyz + ndc.y * u.up.xyz);
  var o: FOut;
  o.c = vec4f(applyFog(skyCol(d), d * 1e5, i.pos.xy), 1.0);
  o.v = vel(u.vpNJ * vec4f(d, 0.0), u.vpPrev * vec4f(d, 0.0));
  return o;
}
`;

// ---------------------------------------------------------------- shadow casters (depth only)
const W_SHADOW = W_U + W_FIG + /*wgsl*/`
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<uniform> cas: vec4u;
@group(0) @binding(5) var<storage, read> walkers: array<Wk>;
@group(0) @binding(6) var<storage, read> vis: array<u32>;
struct Wk { a: vec4f, b: vec4f, c: vec4f, d: vec4f }
@vertex fn vsCity(@location(0) p: vec3f) -> @builtin(position) vec4f { return u.sh[cas.x] * vec4f(p - u.cam.xyz, 1.0); }
@vertex fn vsWalk(@location(0) p: vec3f, @location(2) at: vec4u, @builtin(instance_index) ii: u32) -> @builtin(position) vec4f {
  let w = walkers[vis[LIST + ii]];
  return u.sh[cas.x] * vec4f(w.a.xyz + pose(p, at.x, w.c.x, w.a.w, w.c.z / 1.75) - u.cam.xyz, 1.0);
}
`;

// ---------------------------------------------------------------- agents: move along street lanes, cull, sort into LOD lists
const W_AGENTS = W_U + W_LIB + /*wgsl*/`
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read_write> walkers: array<Wk>;
@group(0) @binding(2) var<storage, read> segs: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> vis: array<u32>;
@group(0) @binding(4) var<storage, read_write> args: array<atomic<u32>>;
struct Wk { a: vec4f, b: vec4f, c: vec4f, d: vec4f }
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  let N = u32(u.misc.x);
  let i = id.x;
  if (i >= N) { return; }
  var w = walkers[i];
  let dt = u.camPrev.w;
  let s0 = segs[u32(w.d.x) * 2u]; let s1 = segs[u32(w.d.x) * 2u + 1u];
  let a = s0.xy; let b = s0.zw; let len = s1.z;
  var t = w.d.y + w.d.z * dt / len;
  if (t > 1.0) { t = 2.0 - t; w.d.z = -w.d.z; }
  if (t < 0.0) { t = -t; w.d.z = -w.d.z; }
  w.d.y = t;
  let dir = (b - a) / len;
  let xz = mix(a, b, t) + vec2f(-dir.y, dir.x) * w.d.w;
  var y = s1.y;
  if (s1.w > 0.5) { y = terrain(xz).h; }
  let mv = dir * sign(w.d.z);
  var dh = atan2(mv.x, mv.y) - w.a.w;
  dh -= 6.2831853 * round(dh / 6.2831853);
  w.b = w.a;
  w.a = vec4f(xz.x, y, xz.y, w.a.w + dh * min(dt * 5.0, 1.0));
  w.c.y = w.c.x;
  w.c.x = w.c.x + abs(w.d.z) * dt * 4.0;
  walkers[i] = w;
  // cull against the four side planes, then sort by distance into full figure / simple figure / point
  let c = w.a.xyz + vec3f(0.0, 0.9, 0.0) - u.cam.xyz;
  for (var k = 0; k < 4; k++) { if (dot(u.planes[k].xyz, c) + u.planes[k].w < -1.2) { return; } }
  let d = length(c);
  if (d < 40.0) { vis[atomicAdd(&args[1], 1u)] = i; }
  else if (d < 300.0) { vis[N + atomicAdd(&args[6], 1u)] = i; }
  else if (d < 1500.0) { vis[2u * N + atomicAdd(&args[11], 1u)] = i; }
}
`;

// ---------------------------------------------------------------- volumetric mist: froxel grid (ADR 0006)
const W_MIST = W_U + W_LIB + W_SHADOWLOOK + /*wgsl*/`
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var sCmp: sampler_comparison;
@group(0) @binding(2) var tSh: texture_depth_2d_array;
@group(0) @binding(3) var tOut: texture_storage_3d<rgba16float, write>;
// basin mist: a dense layer a few metres thick, thicker over the ditches and canals, drifting with the wind
fn mist(p: vec3f, tm: f32) -> f32 {
  let y = max(p.y, 0.0);
  let n = vnoise3(p * vec3f(0.011, 0.05, 0.011) + vec3f(tm * 0.12, 0.0, tm * 0.05)) * 0.65
        + vnoise3(p * vec3f(0.05, 0.12, 0.05) + vec3f(tm * 0.3, 0.0, 0.0)) * 0.35;
  let t = terrain(p.xz);
  let wet = 1.0 + 0.9 * exp(-min(t.dd, abs(p.z - 1000.0 * round(p.z / 1000.0))) / 12.0);
  return 0.0035 * exp(-y / 7.0) * (0.25 + 1.3 * n * n) * wet + 0.0004 * exp(-y / 150.0);
}
@compute @workgroup_size(8, 8, 1) fn inject(@builtin(global_invocation_id) id: vec3u) {
  let dims = textureDimensions(tOut);
  if (id.x >= dims.x || id.y >= dims.y) { return; }
  let uv = (vec2f(id.xy) + 0.5) / vec2f(dims.xy);
  let ndc = vec2f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
  let dir = u.fwd.xyz + ndc.x * u.right.xyz + ndc.y * u.up.xyz;
  let vd = u.fog.x * exp((f32(id.z) + 0.5) / u.fog.w / u.fog.z);
  let rel = dir * vd;
  let p = u.cam.xyz + rel;
  let dens = mist(p, u.cam.w);
  let mu = dot(normalize(dir), u.sun.xyz);
  let g = 0.6; let hg = (1.0 - g * g) / (12.566 * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
  let sunT = exp(-0.0035 * 7.0 * exp(-max(p.y, 0.0) / 7.0) * 0.8 / max(u.sun.y, 0.05));
  let sc = u.sunCol.rgb * (hg * 3.0 + 0.04) * shadowAt(rel, vec3f(0.0), false) * sunT + u.sky.rgb * 0.55;
  textureStore(tOut, id, vec4f(sc * dens, dens));
}
`;
const W_MISTINT = W_U + /*wgsl*/`
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var tIn: texture_3d<f32>;
@group(0) @binding(2) var tOut: texture_storage_3d<rgba16float, write>;
@compute @workgroup_size(8, 8, 1) fn main(@builtin(global_invocation_id) id: vec3u) {
  let dims = textureDimensions(tOut);
  if (id.x >= dims.x || id.y >= dims.y) { return; }
  let uv = (vec2f(id.xy) + 0.5) / vec2f(dims.xy);
  let ndc = vec2f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
  let stretch = length(u.fwd.xyz + ndc.x * u.right.xyz + ndc.y * u.up.xyz);
  var s = vec3f(0.0); var tr = 1.0; var d0 = u.fog.x;
  for (var z = 0u; z < dims.z; z++) {
    let d1 = u.fog.x * exp(f32(z + 1u) / u.fog.w / u.fog.z);
    let v = textureLoad(tIn, vec3u(id.xy, z), 0);
    let len = (d1 - d0) * stretch; d0 = d1;
    let e = max(v.a, 1e-6); let a = exp(-e * len);
    s += tr * v.rgb * (1.0 - a) / e;
    tr *= a;
    textureStore(tOut, vec3u(id.xy, z), vec4f(s, tr));
  }
}
`;

// ---------------------------------------------------------------- temporal upscaling + tonemap + grain (one pass)
const W_POST = /*wgsl*/`
struct P { vp: vec4f, tex: vec4f, out: vec4f, jit: vec4f }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var tCur: texture_2d<f32>;
@group(0) @binding(2) var tVel: texture_2d<f32>;
@group(0) @binding(3) var tDep: texture_depth_2d;
@group(0) @binding(4) var tHist: texture_2d<f32>;
@group(0) @binding(5) var sLin: sampler;
struct POut { @location(0) hist: vec4f, @location(1) col: vec4f }
@vertex fn vs(@builtin(vertex_index) vi: u32) -> @builtin(position) vec4f {
  return vec4f(f32(vi & 1u) * 4.0 - 1.0, f32(vi >> 1u) * 4.0 - 1.0, 0.0, 1.0);
}
fn ycc(c: vec3f) -> vec3f { return vec3f(dot(c, vec3f(0.25, 0.5, 0.25)), dot(c, vec3f(0.5, 0.0, -0.5)), dot(c, vec3f(-0.25, 0.5, -0.25))); }
fn rgb(c: vec3f) -> vec3f { return vec3f(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); }
fn hsamp(uv: vec2f) -> vec3f { return textureSampleLevel(tHist, sLin, uv, 0.0).rgb; }
// 5-tap Catmull-Rom of the history: keeps it sharp across frames
fn histCR(uv: vec2f) -> vec3f {
  let sp = uv * p.out.xy; let tp = floor(sp - 0.5) + 0.5; let f = sp - tp;
  let w0 = f * (-0.5 + f * (1.0 - 0.5 * f)); let w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  let w2 = f * (0.5 + f * (2.0 - 1.5 * f)); let w3 = f * f * (-0.5 + 0.5 * f);
  let w12 = w1 + w2; let o12 = w2 / w12;
  let t0 = (tp - 1.0) * p.out.zw; let t3 = (tp + 2.0) * p.out.zw; let t12 = (tp + o12) * p.out.zw;
  var r = hsamp(vec2f(t12.x, t0.y)) * w12.x * w0.y + hsamp(vec2f(t0.x, t12.y)) * w0.x * w12.y + hsamp(t12) * w12.x * w12.y
        + hsamp(vec2f(t3.x, t12.y)) * w3.x * w12.y + hsamp(vec2f(t12.x, t3.y)) * w12.x * w3.y;
  let ws = w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
  return max(r / ws, vec3f(0.0));
}
fn aces(x: vec3f) -> vec3f { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0)); }
@fragment fn fs(@builtin(position) fc: vec4f) -> POut {
  let uvO = fc.xy * p.out.zw;
  let pi = uvO * p.vp.xy;
  let ps = pi + p.jit.xy;
  let mx = vec2i(p.vp.xy) - 1;
  let ip = clamp(vec2i(floor(ps)), vec2i(0), mx);
  var m1 = vec3f(0.0); var m2 = vec3f(0.0); var lo = vec3f(1e9); var hi = vec3f(-1e9);
  var bd = 0.0; var bv = vec2f(0.0);
  for (var dy = -1; dy <= 1; dy++) {
    for (var dx = -1; dx <= 1; dx++) {
      let q = clamp(ip + vec2i(dx, dy), vec2i(0), mx);
      let c = ycc(textureLoad(tCur, q, 0).rgb);
      m1 += c; m2 += c * c; lo = min(lo, c); hi = max(hi, c);
      let d = textureLoad(tDep, q, 0);
      if (d > bd) { bd = d; bv = textureLoad(tVel, q, 0).xy; }
    }
  }
  if (bd == 0.0) { bv = textureLoad(tVel, ip, 0).xy; }
  let mean = m1 / 9.0; let sd = sqrt(max(m2 / 9.0 - mean * mean, vec3f(0.0)));
  lo = max(lo, mean - 1.25 * sd); hi = min(hi, mean + 1.25 * sd);
  // the current frame at this pixel: bilinear reconstruction, sharpened towards the nearest real sample
  let cBil = textureSampleLevel(tCur, sLin, min(ps, vec2f(mx) + 0.5) * p.tex.zw, 0.0).rgb;
  let cN = textureLoad(tCur, ip, 0).rgb;
  let off = (vec2f(ip) + 0.5 - p.jit.xy - pi) * p.out.x / p.vp.x;
  let ws = exp(-1.8 * dot(off, off));
  let cur = mix(cBil, cN, ws);
  let uvH = uvO - bv;
  var res = cur;
  if (p.jit.z < 0.5 && all(uvH > vec2f(0.0)) && all(uvH < vec2f(1.0))) {
    var h = ycc(histCR(uvH));
    // clip the history towards the neighbourhood box
    let cen = 0.5 * (hi + lo); let ext = max(0.5 * (hi - lo), vec3f(1e-4));
    let dv = h - cen; let sc = max(max(abs(dv.x) / ext.x, abs(dv.y) / ext.y), abs(dv.z) / ext.z);
    if (sc > 1.0) { h = cen + dv / sc; }
    let hr = rgb(h);
    let a = mix(0.05, 0.22, ws);
    let wc = a / (1.0 + dot(cur, vec3f(0.3, 0.6, 0.1))); let wh = (1.0 - a) / (1.0 + dot(hr, vec3f(0.3, 0.6, 0.1)));
    res = (cur * wc + hr * wh) / (wc + wh);
  }
  var o: POut;
  o.hist = vec4f(res, 1.0);
  var c = aces(res * 0.72);
  let vg = uvO - 0.5; c *= 1.0 - 0.35 * dot(vg, vg);
  c = pow(c, vec3f(1.0 / 2.2));
  let g = f32(hashU2(vec3u(vec2u(fc.xy), u32(p.jit.w)))) * 2.3283064e-10 - 0.5;
  o.col = vec4f(c + g * 0.025, 1.0);
  return o;
}
fn hashU2(v: vec3u) -> u32 { var h = (v.x * 1597334677u) ^ (v.y * 3812015801u) ^ (v.z * 2654435761u); h ^= h >> 16u; h *= 0x7feb352du; h ^= h >> 15u; return h; }
`;
