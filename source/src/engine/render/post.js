// ============================================================================
// Post (ADR 0004 amendment A, WORLD-14 § K3 step 2): temporal upscaling rebuilt as two passes so the work per
// output pixel is small.
//  (a) compute at internal resolution, 8 x 8 tiles with a shared-memory border: composite the water target over the
//      opaque colour, and per internal pixel the YCoCg clip box (mean +- 1.25 sigma clamped to min/max) and the
//      velocity of the closest depth in its 3 x 3;
//  (b) one full-output fragment pass: bilinear current + box + velocity + 5-tap Catmull-Rom history, history write
//      (rg11b10ufloat where renderable, else rgba16float), tonemap, vignette, grain, display write.
// No depth read and no neighbourhood loop at output resolution; this is the frame's only full-output pass.
// ============================================================================
export const W_POSTPRE = /*wgsl*/`
struct PP { vp: vec4f, tex: vec4f, out: vec4f, jit: vec4f }
@group(0) @binding(0) var<uniform> pp: PP;
@group(0) @binding(1) var tCol: texture_2d<f32>;
@group(0) @binding(2) var tWat: texture_2d<f32>;
@group(0) @binding(3) var tVel: texture_2d<f32>;
@group(0) @binding(4) var tDep: texture_depth_2d;
@group(0) @binding(5) var oPre: texture_storage_2d<rgba16float, write>;
@group(0) @binding(6) var oLo: texture_storage_2d<rgba16float, write>;
@group(0) @binding(7) var oHi: texture_storage_2d<rgba16float, write>;
var<workgroup> sc: array<vec3f, 100>;
var<workgroup> sd: array<f32, 100>;
var<workgroup> sv: array<vec2f, 100>;
fn ycc(c: vec3f) -> vec3f { return vec3f(dot(c, vec3f(0.25, 0.5, 0.25)), dot(c, vec3f(0.5, 0.0, -0.5)), dot(c, vec3f(-0.25, 0.5, -0.25))); }
// compress bright pixels before the statistics so the sun and its glints do not blow the box open
fn tm(c: vec3f) -> vec3f { return c / (1.0 + max(c.r, max(c.g, c.b))); }
@compute @workgroup_size(8, 8) fn main(@builtin(local_invocation_index) li: u32, @builtin(workgroup_id) wg: vec3u, @builtin(local_invocation_id) lid: vec3u) {
  let mx = vec2i(pp.vp.xy) - 1;
  let base = vec2i(wg.xy) * 8 - 1;
  for (var k = li; k < 100u; k += 64u) {
    let q = clamp(base + vec2i(i32(k % 10u), i32(k / 10u)), vec2i(0), mx);
    let w = textureLoad(tWat, q, 0);
    let c = textureLoad(tCol, q, 0).rgb * (1.0 - w.a) + w.rgb;
    sc[k] = ycc(tm(max(c, vec3f(0.0)))); sd[k] = textureLoad(tDep, q, 0); sv[k] = textureLoad(tVel, q, 0).xy;
  }
  workgroupBarrier();
  let px = vec2i(wg.xy) * 8 + vec2i(lid.xy);
  if (px.x > mx.x || px.y > mx.y) { return; }
  var m1 = vec3f(0.0); var m2 = vec3f(0.0); var lo = vec3f(1e9); var hi = vec3f(-1e9); var bd = -1.0; var bv = vec2f(0.0);
  for (var dy = 0u; dy < 3u; dy++) {
    for (var dx = 0u; dx < 3u; dx++) {
      let k = (lid.y + dy) * 10u + lid.x + dx;
      let c = sc[k];
      m1 += c; m2 += c * c; lo = min(lo, c); hi = max(hi, c);
      if (sd[k] > bd) { bd = sd[k]; bv = sv[k]; }
    }
  }
  let mean = m1 / 9.0; let sdv = sqrt(max(m2 / 9.0 - mean * mean, vec3f(0.0)));
  lo = max(lo, mean - 1.25 * sdv); hi = min(hi, mean + 1.25 * sdv);
  let w = textureLoad(tWat, px, 0);
  let c = textureLoad(tCol, px, 0).rgb * (1.0 - w.a) + w.rgb;
  textureStore(oPre, px, vec4f(max(c, vec3f(0.0)), 1.0));
  textureStore(oLo, px, vec4f(lo, bv.x));
  textureStore(oHi, px, vec4f(hi, bv.y));
}
`;

export const W_POST = /*wgsl*/`
struct PP { vp: vec4f, tex: vec4f, out: vec4f, jit: vec4f, grade: vec4f }
@group(0) @binding(0) var<uniform> pp: PP;
@group(0) @binding(1) var tPre: texture_2d<f32>;
@group(0) @binding(2) var tLo: texture_2d<f32>;
@group(0) @binding(3) var tHi: texture_2d<f32>;
@group(0) @binding(4) var tHist: texture_2d<f32>;
@group(0) @binding(5) var sLin: sampler;
struct POut { @location(0) hist: vec4f, @location(1) col: vec4f }
@vertex fn vs(@builtin(vertex_index) vi: u32) -> @builtin(position) vec4f {
  return vec4f(f32(vi & 1u) * 4.0 - 1.0, f32(vi >> 1u) * 4.0 - 1.0, 0.0, 1.0);
}
fn ycc(c: vec3f) -> vec3f { return vec3f(dot(c, vec3f(0.25, 0.5, 0.25)), dot(c, vec3f(0.5, 0.0, -0.5)), dot(c, vec3f(-0.25, 0.5, -0.25))); }
fn rgb(c: vec3f) -> vec3f { return vec3f(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); }
fn tm(c: vec3f) -> vec3f { return c / (1.0 + max(c.r, max(c.g, c.b))); }
fn itm(c: vec3f) -> vec3f { return c / max(1.0 - max(c.r, max(c.g, c.b)), 1e-3); }
fn hsamp(uv: vec2f) -> vec3f { return textureSampleLevel(tHist, sLin, uv, 0.0).rgb; }
fn histCR(uv: vec2f) -> vec3f {
  let sp = uv * pp.out.xy; let tp = floor(sp - 0.5) + 0.5; let f = sp - tp;
  let w0 = f * (-0.5 + f * (1.0 - 0.5 * f)); let w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  let w2 = f * (0.5 + f * (2.0 - 1.5 * f)); let w3 = f * f * (-0.5 + 0.5 * f);
  let w12 = w1 + w2; let o12 = w2 / w12;
  let t0 = (tp - 1.0) * pp.out.zw; let t3 = (tp + 2.0) * pp.out.zw; let t12 = (tp + o12) * pp.out.zw;
  let r = hsamp(vec2f(t12.x, t0.y)) * w12.x * w0.y + hsamp(vec2f(t0.x, t12.y)) * w0.x * w12.y + hsamp(t12) * w12.x * w12.y
        + hsamp(vec2f(t3.x, t12.y)) * w3.x * w12.y + hsamp(vec2f(t12.x, t3.y)) * w12.x * w3.y;
  let ws = w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y;
  return max(r / ws, vec3f(0.0));
}
// a gentle filmic curve: natural, camera-like, no colour grade (Codex PL1)
fn film(x: vec3f) -> vec3f { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0)); }
fn hashU2(v: vec3u) -> u32 { var h = (v.x * 1597334677u) ^ (v.y * 3812015801u) ^ (v.z * 2654435761u); h ^= h >> 16u; h *= 0x7feb352du; h ^= h >> 15u; return h; }
@fragment fn fs(@builtin(position) fc: vec4f) -> POut {
  let uvO = fc.xy * pp.out.zw;
  let pi = uvO * pp.vp.xy;
  let ps = pi + pp.jit.xy;
  let mx = vec2i(pp.vp.xy) - 1;
  let ip = clamp(vec2i(floor(ps)), vec2i(0), mx);
  let cBil = textureSampleLevel(tPre, sLin, clamp(ps, vec2f(0.5), vec2f(mx) + 0.5) * pp.tex.zw, 0.0).rgb;
  let cN = textureLoad(tPre, ip, 0).rgb;
  let off = (vec2f(ip) + 0.5 - ps) * pp.out.x / pp.vp.x;
  let ws = exp(-1.8 * dot(off, off));
  let cur = mix(cBil, cN, ws * 0.6);
  let lo4 = textureLoad(tLo, ip, 0); let hi4 = textureLoad(tHi, ip, 0);
  let bv = vec2f(lo4.w, hi4.w);
  let uvH = uvO - bv;
  var res = cur;
  if (pp.jit.z < 0.5 && all(uvH > vec2f(0.0)) && all(uvH < vec2f(1.0))) {
    var h = ycc(tm(histCR(uvH)));
    let lo = lo4.xyz; let hi = hi4.xyz;
    let cen = 0.5 * (hi + lo); let ext = max(0.5 * (hi - lo), vec3f(1e-4));
    let dv = h - cen; let sc = max(max(abs(dv.x) / ext.x, abs(dv.y) / ext.y), abs(dv.z) / ext.z);
    if (sc > 1.0) { h = cen + dv / sc; }
    let hr = itm(rgb(h));
    let a = mix(0.06, 0.2, ws) + clamp(length(bv * pp.out.xy) * 0.02, 0.0, 0.3);
    let wc = a / (1.0 + dot(cur, vec3f(0.3, 0.6, 0.1))); let wh = (1.0 - a) / (1.0 + dot(hr, vec3f(0.3, 0.6, 0.1)));
    res = (cur * wc + hr * wh) / (wc + wh);
  }
  var o: POut;
  o.hist = vec4f(res, 1.0);
  var c = film(res * pp.grade.x);
  let vg = uvO - 0.5; c *= 1.0 - 0.28 * dot(vg, vg);
  c = pow(c, vec3f(1.0 / 2.2));
  let g = f32(hashU2(vec3u(vec2u(fc.xy), u32(pp.jit.w)))) * 2.3283064e-10 - 0.5;
  o.col = vec4f(c + g * 0.02, 1.0);
  return o;
}
`;
