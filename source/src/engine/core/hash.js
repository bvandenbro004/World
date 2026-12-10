// ============================================================================
// The one integer position hash of the engine (ADR 0010: trees, canopy shell, trunk collision and viewpoint snapping
// all use it), in a JavaScript and a WGSL form that agree bit for bit (test: source/test/hash-agree.mjs).
// PCG-style, integers only. Value noise and fbm on top of it are float maths and agree only approximately.
// ============================================================================

export const pcg = (v) => {
  const s = (Math.imul(v >>> 0, 747796405) + 2891336453) >>> 0;
  const w = Math.imul(((s >>> ((s >>> 28) + 4)) ^ s) >>> 0, 277803737) >>> 0;
  return ((w >>> 22) ^ w) >>> 0;
};
export const h2u = (x, y) => pcg(((x >>> 0) + pcg(y >>> 0)) >>> 0);
export const h3u = (x, y, z) => pcg(((x >>> 0) + pcg(((y >>> 0) + pcg(z >>> 0)) >>> 0)) >>> 0);
export const u2f = (h) => (h >>> 8) / 16777216;
export const h2f = (x, y) => u2f(h2u(x, y));

const fl = Math.floor;
const sm = (t) => t * t * (3 - 2 * t);
export const vnoise = (x, y) => {
  const ix = fl(x), iy = fl(y), fx = sm(x - ix), fy = sm(y - iy);
  const a = h2f(ix, iy), b = h2f(ix + 1, iy), c = h2f(ix, iy + 1), d = h2f(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
export const fbm = (x, y) => 0.5 * vnoise(x, y) + 0.25 * vnoise(x * 2.03 + 7.1, y * 2.03 + 7.1) + 0.125 * vnoise(x * 4.1 + 3.3, y * 4.1 + 3.3);

export const W_HASH = /*wgsl*/`
fn pcg(v: u32) -> u32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
fn h2u(x: i32, y: i32) -> u32 { return pcg(bitcast<u32>(x) + pcg(bitcast<u32>(y))); }
fn h3u(x: i32, y: i32, z: i32) -> u32 { return pcg(bitcast<u32>(x) + pcg(bitcast<u32>(y) + pcg(bitcast<u32>(z)))); }
fn u2f(h: u32) -> f32 { return f32(h >> 8u) / 16777216.0; }
fn h2f(c: vec2i) -> f32 { return u2f(h2u(c.x, c.y)); }
fn h3f(x: i32, y: i32, z: i32) -> f32 { return u2f(h3u(x, y, z)); }
fn vnoise(p: vec2f) -> f32 {
  let i = vec2i(floor(p)); let f = fract(p); let s = f * f * (3.0 - 2.0 * f);
  let a = h2f(i); let b = h2f(i + vec2i(1, 0)); let c = h2f(i + vec2i(0, 1)); let d = h2f(i + vec2i(1, 1));
  return a + (b - a) * s.x + (c - a) * s.y + (a - b - c + d) * s.x * s.y;
}
fn fbm(p: vec2f) -> f32 { return 0.5 * vnoise(p) + 0.25 * vnoise(p * 2.03 + 7.1) + 0.125 * vnoise(p * 4.1 + 3.3); }
fn vnoise3(p: vec3f) -> f32 {
  let i = vec3i(floor(p)); let f = fract(p); let s = f * f * (3.0 - 2.0 * f);
  let a = mix(mix(h3f(i.x, i.y, i.z), h3f(i.x + 1, i.y, i.z), s.x), mix(h3f(i.x, i.y + 1, i.z), h3f(i.x + 1, i.y + 1, i.z), s.x), s.y);
  let b = mix(mix(h3f(i.x, i.y, i.z + 1), h3f(i.x + 1, i.y, i.z + 1), s.x), mix(h3f(i.x, i.y + 1, i.z + 1), h3f(i.x + 1, i.y + 1, i.z + 1), s.x), s.y);
  return mix(a, b, s.z);
}
fn sstep(x: f32) -> f32 { let c = clamp(x, 0.0, 1.0); return c * c * (3.0 - 2.0 * c); }
fn lin(c: vec3f) -> vec3f { return c * c; }
`;
