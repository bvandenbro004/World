// ============================================================================
// Basin mist (ADR 0006): a froxel grid lit by the sun (through the cascades) and the sky, integrated front to back.
// The density lies in a layer a few metres deep above the base level of the land (field or marsh level, from the
// clipmap), pooled over water, wet ground and carr, cut off at 0.8 x the height of raised ground such as dike
// crowns so they always stand clear (WORLD-14 § K3.9). Each froxel integrates the exponential layer analytically
// along its slice of the view ray, so a 2-4 m layer seen from 5 m up does not band.
// ============================================================================
import { W_U, W_CLIP, W_SHADOWLOOK } from '../render/common.js';
import { W_HASH } from '../core/hash.js';

const W_MISTCOMMON = W_U + W_HASH + /*wgsl*/`
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var sCmp: sampler_comparison;
@group(0) @binding(2) var tSh: texture_depth_2d_array;
@group(0) @binding(3) var tA: texture_2d_array<f32>;
@group(0) @binding(4) var tC: texture_2d_array<f32>;
@group(0) @binding(5) var tD: texture_2d_array<f32>;
@group(0) @binding(6) var tOut: texture_storage_3d<rgba16float, write>;
` + W_CLIP + W_SHADOWLOOK;

export const W_MIST = W_MISTCOMMON + /*wgsl*/`
const MH: f32 = 0.85;
@compute @workgroup_size(8, 8, 1) fn inject(@builtin(global_invocation_id) id: vec3u) {
  let dims = textureDimensions(tOut);
  if (id.x >= dims.x || id.y >= dims.y) { return; }
  let uv = (vec2f(id.xy) + 0.5) / vec2f(dims.xy);
  let ndc = vec2f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
  let dir = u.fwd.xyz + ndc.x * u.right.xyz + ndc.y * u.up.xyz;
  let vd0 = u.fog.x * exp(f32(id.z) / u.fog.w / u.fog.z);
  let vd1 = u.fog.x * exp(f32(id.z + 1u) / u.fog.w / u.fog.z);
  let vdm = 0.5 * (vd0 + vd1);
  let rel = dir * vdm;
  let p = u.cam.xyz + rel;
  // the land under the froxel: base level, raised ground, wetness and carr
  let L = clipLevel(p.xz, clamp(i32(log2(max(vdm * 0.02, 0.25) / 0.25)), 2, 9), 1.0);
  let t = nearT(L, p.xz);
  let a = ldA(L, t); let c = ldC(L, t); let d = ldD(L, t);
  let hb = d.x * 8.0;
  let base = a.x - hb;
  let kind = u32(c.a * 255.0 + 0.5);
  var pool = 1.0 + 0.6 * c.y + select(0.0, 0.5, a.y > a.x - 0.05) + select(0.0, 0.6, kind == 4u);
  let w = p.xz + u.origin.xy;
  let tm = u.cam.w;
  // wisps, not a sheet: broad pools, drifting banks and long streaks along the breeze, with clear gaps between
  let n1 = vnoise(w * 0.011 + vec2f(tm * 0.03, tm * 0.012));
  let n2 = vnoise(w * 0.047 - vec2f(tm * 0.05, 0.0));
  let n3 = vnoise(vec2f(w.x * 0.16, w.y * 0.055) + vec2f(tm * 0.12, tm * 0.02));
  let nz = n1 * 0.5 + n2 * 0.3 + n3 * 0.2;
  pool *= 0.04 + 2.0 * sstep((nz - 0.36) / 0.3);
  // far away the layer thins, so a long grazing view through it never adds up to a flat opaque band (which reads
  // as water): the land, the trees and the dikes stay visible through it
  pool *= mix(1.0, 0.4, sstep((vdm - 250.0) / 1500.0));
  // optical depth of the layer along this slice, analytically
  let len = (vd1 - vd0) * length(dir);
  let y0 = u.cam.y + dir.y * vd0 - base; let y1 = u.cam.y + dir.y * vd1 - base;
  let dy = y1 - y0;
  let D0 = u.haze.z * pool;
  var od: f32;
  if (abs(dy) < 1e-3) { od = D0 * exp(-max(y0, 0.0) / MH) * len; }
  else { od = max(D0 * MH * (exp(-max(y0, 0.0) / MH) - exp(-max(y1, 0.0) / MH)) / dy * len, 0.0); }
  // raised ground (dike crowns) stands clear above 0.8 of its height; nothing above the mist depth
  let z = p.y - base;
  if (hb > 0.5) { od *= 1.0 - sstep((z - 0.8 * hb) / 0.4); }
  // no hard top: the layer thins out over more than its depth, and stands higher among trees (wraps the trunks and
  // the lower crowns of carr and wood)
  // the top is ragged (higher in the banks, low in the gaps) and fades from a third of the way up
  let top = u.haze.w * select(1.0, 1.9, kind >= 4u) * (0.55 + 0.8 * n2);
  od *= 1.0 - sstep((z - 0.3 * top) / (0.9 * top));
  let ext = od / max(len, 1e-3);
  let mu = dot(normalize(dir), u.sun.xyz);
  let g = 0.55; let hg = (1.0 - g * g) / (12.566 * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
  let sunT = exp(-D0 * MH * exp(-max(z, 0.0) / MH) / max(u.sun.y, 0.04));
  let shm = shadowAt(rel, vec3f(0.0), false);
  // the upper mist catches the low sun: a warm top, shadowed where towers and trees stand between
  let sc = u.sunCol.rgb * (hg * 2.2 + 0.05 + 0.14 * sstep(z / max(top, 0.1))) * shm * sunT + mix(u.sky.rgb, u.hor.rgb, 0.65) * 0.6;
  textureStore(tOut, id, vec4f(sc * ext, ext));
}
`;

export const W_MISTINT = W_U + /*wgsl*/`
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
    let e = max(v.a, 1e-7); let a = exp(-e * len);
    s += tr * v.rgb * (1.0 - a) / e;
    tr *= a;
    textureStore(tOut, vec3u(id.xy, z), vec4f(s, tr));
  }
}
`;
