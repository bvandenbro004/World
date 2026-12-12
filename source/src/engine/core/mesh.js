// ============================================================================
// Mesh kit: one vertex format for every built mesh (trees, machines, animals), 20 bytes:
//   position f32 x3 | normal snorm8 x3 + w (snorm8: ambient occlusion, or bone index for skinned meshes) |
//   colour unorm8 x4 (rgb albedo or tint, a: part id / material)
// Builders push tubes, ellipsoids, boxes and prisms with an optional transform; everything is generated at load.
// ============================================================================
export class Mesh {
  constructor() { this.v = []; this.i = []; }
  get nv() { return this.v.length / 11; }
  vert(p, n, c, w = 1, a = 0) { this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], w, c[0], c[1], c[2], a); return this.nv - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // tapered tube from p0 to p1 (radii r0, r1), seg sides, optional bend function and per-ring tint
  tube(p0, p1, r0, r1, seg, col, o = {}) {
    const d = sub(p1, p0), L = len(d), ax = scale(d, 1 / L);
    const t0 = Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = norm(cross(ax, t0)), v = cross(ax, u);
    const rings = o.rings || 2, b0 = this.nv;
    for (let r = 0; r < rings; r++) {
      const f = r / (rings - 1), rad = r0 + (r1 - r0) * f, c = add(p0, scale(d, f));
      if (o.bend) { const b = o.bend(f); c[0] += b[0]; c[1] += b[1]; c[2] += b[2]; }
      for (let s = 0; s <= seg; s++) {
        const a = (s / seg) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a);
        const n = add(scale(u, cs), scale(v, sn));
        const k = o.knob ? 1 + o.knob(f, a) : 1;
        this.vert(add(c, scale(n, rad * k)), n, o.colAt ? o.colAt(f, n) : col, o.ao ? o.ao(f) : 1, o.part || 0);
      }
    }
    for (let r = 0; r + 1 < rings; r++) for (let s = 0; s < seg; s++) {
      const a = b0 + r * (seg + 1) + s, b = a + seg + 1;
      this.quad(a, a + 1, b + 1, b);
    }
    if (o.cap) { const c = this.vert(p1, ax, col, 1, o.part || 0); const top = b0 + (rings - 1) * (seg + 1); for (let s = 0; s < seg; s++) this.tri(top + s, top + s + 1, c); }
    return this;
  }
  // ellipsoid (icosphere of subdivision sub), radii r, displacement disp(n) in [0..], tint col, ao(n) 0..1
  ellipsoid(c, r, lev, col, o = {}) {
    const { P, T } = ico(lev), b0 = this.nv;
    for (const n of P) {
      const k = o.disp ? 1 + o.disp(n) : 1;
      const p = [c[0] + n[0] * r[0] * k, c[1] + n[1] * r[1] * k, c[2] + n[2] * r[2] * k];
      const nn = norm([n[0] / r[0], n[1] / r[1], n[2] / r[2]]);
      this.vert(p, nn, o.colAt ? o.colAt(n) : col, o.ao ? o.ao(n) : 1, o.part || 0);
    }
    for (const t of T) this.tri(b0 + t[0], b0 + t[1], b0 + t[2]);
    return this;
  }
  // box from min to max corner, optional matrix (3x4 rows) applied after
  box(mn, mx, col, o = {}) {
    const F = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
      [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
    for (const [n, a, b] of F) {
      if (o.skip && o.skip(n)) continue;
      const c = [0, 1, 2].map((k) => (n[k] > 0 ? mx[k] : n[k] < 0 ? mn[k] : (mn[k] + mx[k]) / 2));
      const ha = [0, 1, 2].map((k) => (a[k] * (mx[k] - mn[k])) / 2), hb = [0, 1, 2].map((k) => (b[k] * (mx[k] - mn[k])) / 2);
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => add(add(c, scale(ha, s)), scale(hb, t)));
      const id = q.map((p) => this.vert(o.m ? xf(o.m, p) : p, o.m ? xn(o.m, n) : n, col, o.ao ?? 1, o.part || 0));
      const nn = cross(sub(q[1], q[0]), sub(q[2], q[0]));
      if (dot(nn, n) > 0) this.quad(id[0], id[1], id[2], id[3]); else this.quad(id[0], id[3], id[2], id[1]);
    }
    return this;
  }
  // a six-sided slab from 8 corners: outer face u0y0 u1y0 u1y1 u0y1, then the same four on the inner face
  hexa(c, col, o = {}) {
    const F = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]];
    const ctr = scale(c.reduce((a, b) => add(a, b), [0, 0, 0]), 1 / 8);
    for (const f of F) {
      const q = f.map((k) => c[k]);
      let n = norm(cross(sub(q[1], q[0]), sub(q[3], q[0])));
      if (len(n) < 0.5) n = norm(cross(sub(q[2], q[1]), sub(q[0], q[1])));
      const fc = scale(add(add(q[0], q[1]), add(q[2], q[3])), 0.25);
      if (dot(n, sub(fc, ctr)) < 0) n = scale(n, -1);
      const id = q.map((p) => this.vert(p, n, o.colAt ? o.colAt(p, n) : col, o.ao ?? 1, o.part || 0));
      const w = cross(sub(q[1], q[0]), sub(q[2], q[0]));
      if (dot(w, n) > 0) this.quad(id[0], id[1], id[2], id[3]); else this.quad(id[0], id[3], id[2], id[1]);
    }
    return this;
  }
  // open surface of revolution about a vertical axis through (cx, cz): rings from y0 (t = 0) to y1 (t = 1), the
  // ring an ellipse prof(t) -> [rx, rz, dz] (dz shifts the ring along z), angles a0..a1 (rad, 0 = front -z,
  // clockwise from above); colAt(t, a) optional. Normals face outward. Used for cloaks, hoods and skirts.
  lathe(cx, cz, y0, y1, prof, a0, a1, rings, seg, col, o = {}) {
    const P = (t, a) => { const r = prof(t); return [cx + Math.sin(a) * r[0], y0 + (y1 - y0) * t, cz - Math.cos(a) * r[1] + (r[2] || 0)]; };
    const b0 = this.nv, e = 1e-3;
    for (let r = 0; r <= rings; r++) for (let s = 0; s <= seg; s++) {
      const t = r / rings, a = a0 + ((a1 - a0) * s) / seg, p = P(t, a);
      const ta = sub(P(t, a + e), P(t, a - e)), tt = sub(P(Math.min(1, t + e), a), P(Math.max(0, t - e), a));
      let n = norm(cross(tt, ta));
      if (n[0] * Math.sin(a) - n[2] * Math.cos(a) < 0) n = scale(n, -1);
      this.vert(p, n, o.colAt ? o.colAt(t, a) : col, 1, 0);
    }
    for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) {
      const a = b0 + r * (seg + 1) + s, b = a + seg + 1;
      this.quad(a, a + 1, b + 1, b);
    }
    return this;
  }
  // append another mesh with a matrix
  add(m, M) {
    const b0 = this.nv;
    for (let k = 0; k < m.v.length; k += 11) {
      const p = [m.v[k], m.v[k + 1], m.v[k + 2]], n = [m.v[k + 3], m.v[k + 4], m.v[k + 5]];
      this.vert(M ? xf(M, p) : p, M ? xn(M, n) : n, [m.v[k + 7], m.v[k + 8], m.v[k + 9]], m.v[k + 6], m.v[k + 10]);
    }
    for (const i of m.i) this.i.push(b0 + i);
    return this;
  }
  // pack into the 20-byte vertex format
  pack() {
    const n = this.nv, buf = new ArrayBuffer(n * 20), f = new Float32Array(buf), b = new Int8Array(buf), ub = new Uint8Array(buf);
    for (let k = 0; k < n; k++) {
      const s = k * 11, o = k * 5;
      f[o] = this.v[s]; f[o + 1] = this.v[s + 1]; f[o + 2] = this.v[s + 2];
      const nl = Math.hypot(this.v[s + 3], this.v[s + 4], this.v[s + 5]) || 1;
      for (let j = 0; j < 3; j++) b[o * 4 + 12 + j] = Math.round((this.v[s + 3 + j] / nl) * 127);
      b[o * 4 + 15] = Math.round(Math.max(-1, Math.min(1, this.v[s + 6])) * 127);
      for (let j = 0; j < 3; j++) ub[o * 4 + 16 + j] = Math.round(Math.max(0, Math.min(1, this.v[s + 7 + j])) * 255);
      ub[o * 4 + 19] = Math.round(Math.max(0, Math.min(255, this.v[s + 10])));
    }
    return { vb: new Uint8Array(buf), ib: new Uint32Array(this.i), nv: n, ni: this.i.length };
  }
}
export const VB20 = { arrayStride: 20, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'snorm8x4' }, { shaderLocation: 2, offset: 16, format: 'unorm8x4' }] };

// vector helpers
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => scale(a, 1 / (len(a) || 1));
// matrices: 3x4 row-major [r0 r1 r2] each [x y z t]
export const mRotY = (a, t = [0, 0, 0]) => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, s, t[0]], [0, 1, 0, t[1]], [-s, 0, c, t[2]]]; };
export const mRotX = (a, t = [0, 0, 0]) => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0, t[0]], [0, c, -s, t[1]], [0, s, c, t[2]]]; };
export const mRotZ = (a, t = [0, 0, 0]) => { const c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0, t[0]], [s, c, 0, t[1]], [0, 0, 1, t[2]]]; };
export const mMul = (A, B) => [0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => A[r][0] * B[0][c] + A[r][1] * B[1][c] + A[r][2] * B[2][c] + (c === 3 ? A[r][3] : 0)));
export const xf = (M, p) => [0, 1, 2].map((r) => M[r][0] * p[0] + M[r][1] * p[1] + M[r][2] * p[2] + M[r][3]);
export const xn = (M, n) => [0, 1, 2].map((r) => M[r][0] * n[0] + M[r][1] * n[1] + M[r][2] * n[2]);
export const hexc = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// icosphere, cached per subdivision
const ICO = [];
function ico(lev) {
  if (ICO[lev]) return ICO[lev];
  const t = (1 + Math.sqrt(5)) / 2;
  let P = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
  let T = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let s = 0; s < lev; s++) {
    const mid = new Map(), NT = [];
    const m = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; if (!mid.has(k)) { mid.set(k, P.length); P.push(norm(scale(add(P[a], P[b]), 0.5))); } return mid.get(k); };
    for (const [a, b, c] of T) { const ab = m(a, b), bc = m(b, c), ca = m(c, a); NT.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); }
    T = NT;
  }
  // winding: outward
  T = T.map(([a, b, c]) => (dot(cross(sub(P[b], P[a]), sub(P[c], P[a])), P[a]) > 0 ? [a, b, c] : [a, c, b]));
  return (ICO[lev] = { P, T });
}
