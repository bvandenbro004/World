// ============================================================================
// Greybox content for the M1 performance test: one dense city block, walker lanes, figure meshes, camera route.
// Built once at load; nothing here runs per frame.
// ============================================================================
const { sin, cos, sqrt, floor, min, max, abs, hypot, atan2, asin, PI, exp, log, round, ceil } = Math;
// small deterministic RNG so every run builds the same block
let seed = 20261209;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const rr = (a, b) => a + (b - a) * rnd();

// ---------------------------------------------------------------- mesh builder
// vertex: position f32x3, normal snorm8x4, colour unorm8x4 (alpha 0 = glass) / figure part uint8x4: 20 bytes
class Mesh {
  constructor() { this.v = []; this.i = []; }
  get count() { return this.v.length / 5; }
  // quad from centre c and half-extent tangents t1, t2; the normal is t1 x t2 and the winding is CCW from outside
  quad(c, t1, t2, col, tag = 0) {
    const n = norm(cross(t1, t2)), b = this.count;
    for (const [s1, s2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.vert(c[0] + s1 * t1[0] + s2 * t2[0], c[1] + s1 * t1[1] + s2 * t2[1], c[2] + s1 * t1[2] + s2 * t2[2], n, col, tag);
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  // quad from four corners in CCW order seen from outside
  quad4(a, b, c, d, col) {
    const n = norm(cross(sub(b, a), sub(d, a))), k = this.count;
    for (const p of [a, b, c, d]) this.vert(p[0], p[1], p[2], n, col, 0);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  tri(a, b, c, col) {
    const n = norm(cross(sub(b, a), sub(c, a))), k = this.count;
    for (const p of [a, b, c]) this.vert(p[0], p[1], p[2], n, col, 0);
    this.i.push(k, k + 1, k + 2);
  }
  // axis-aligned box in the current frame; skip: bit mask of faces to leave out (+x -x +y -y +z -z)
  box(x0, y0, z0, x1, y1, z1, col, skip = 0, tag = 0) {
    const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, hz = (z1 - z0) / 2;
    const F = [
      [[hx, 0, 0], [0, 0, -hz], [0, hy, 0]], [[-hx, 0, 0], [0, 0, hz], [0, hy, 0]],
      [[0, hy, 0], [hx, 0, 0], [0, 0, -hz]], [[0, -hy, 0], [hx, 0, 0], [0, 0, hz]],
      [[0, 0, hz], [hx, 0, 0], [0, hy, 0]], [[0, 0, -hz], [-hx, 0, 0], [0, hy, 0]]];
    F.forEach(([o, t1, t2], k) => { if (!(skip >> k & 1)) this.quad(add(c, o), t1, t2, col, tag); });
  }
  vert(x, y, z, n, col, tag) {
    const [px, py, pz] = this.xf ? this.xf(x, y, z) : [x, y, z], [nx, ny, nz] = this.rf ? this.rf(n) : n;
    this.v.push(px, py, pz, packN(nx, ny, nz), tag ? packU(tag) : packC(col));
  }
  // interleaved GPU arrays
  build() {
    const n = this.count, f = new Float32Array(n * 5), u = new Uint32Array(f.buffer);
    for (let k = 0; k < n; k++) { f[k * 5] = this.v[k * 5]; f[k * 5 + 1] = this.v[k * 5 + 1]; f[k * 5 + 2] = this.v[k * 5 + 2]; u[k * 5 + 3] = this.v[k * 5 + 3]; u[k * 5 + 4] = this.v[k * 5 + 4]; }
    return { vb: f, ib: new Uint32Array(this.i), tris: this.i.length / 3 };
  }
}
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const s8 = (x) => (round(max(-1, min(1, x)) * 127) & 255);
const packN = (x, y, z) => s8(x) | s8(y) << 8 | s8(z) << 16;
const packC = (c) => (round(c[0] * 255) | round(c[1] * 255) << 8 | round(c[2] * 255) << 16 | round((c[3] ?? 1) * 255) << 24) >>> 0;
const packU = (t) => (t[0] | t[1] << 8 | (t[2] || 0) << 16) >>> 0;

// ---------------------------------------------------------------- the city block
// One dense block south of the canal: x -115..115, z 40..205, ground at +2.2 m (matches terrain() in shaders.js).
const GY = 2.2;
const STREETS = [ // walkable rectangles [x0, z0, x1, z1]
  [-115, 40, 115, 62],    // quay and quay street along the canal
  [-115, 118, 115, 126],  // main street
  [-115, 186, 115, 194],  // south street
  [-64, 62, -58, 186],    // west cross street
  [58, 62, 64, 186],      // east cross street
  [-3, 62, 3, 118],       // lane
];
const MARKET = [-30, 126, 30, 162];
const C_FRAME = [0.78, 0.77, 0.74], C_GLASS = [0.06, 0.07, 0.08, 0], C_ROOF = [0.27, 0.26, 0.26], C_DOOR = [0.22, 0.2, 0.18];

// A narrow gabled house in its local frame: frontage x 0..w, depth z 0..d (front facade at z = 0, facing -z),
// storeys of 3 m, stepped gables front and back, framed windows with sills and mullions on both facades.
function house(m, w, d, n, wall) {
  const H = 0.5 + n * 3, R = H + w * 0.62, ns = 5, hs = (R - H) / ns, sx = w / (2 * ns);
  m.box(0, -0.5, 0, w, H, d, wall, 8); // walls (no floor)
  m.quad4([0, H, 0], [0, H, d], [w / 2, R, d], [w / 2, R, 0], C_ROOF); // roof, two slopes
  m.quad4([w / 2, R, 0], [w / 2, R, d], [w, H, d], [w, H, 0], C_ROOF);
  for (const [z0, z1] of [[-0.12, 0.3], [d - 0.3, d + 0.12]]) {
    for (let k = 0; k < ns; k++) m.box(k * sx, H + k * hs - 0.02, z0, w - k * sx, H + (k + 1) * hs + 0.18, z1, wall, 8);
    m.box(w / 2 - 0.2, R + 0.18, z0, w / 2 + 0.2, R + 0.9, z1, wall, 8);
  }
  m.box(w * 0.7, R - 1.2, d * 0.55, w * 0.7 + 0.6, R + 0.8, d * 0.55 + 0.6, wall, 8); // chimney
  const nb = max(2, floor(w / 2.3));
  for (const back of [0, 1]) {
    // everything for the back facade is mirrored through z = d / 2
    const z = (a) => (back ? d - a : a), fz = (a, b) => (back ? [d - b, d - a] : [a, b]);
    for (let s = 0; s < n; s++) {
      const y0 = 0.5 + s * 3;
      const [c0, c1] = fz(-0.18, 0); m.box(-0.05, y0 + 2.75, c0, w + 0.05, y0 + 3, c1, C_FRAME, back ? 32 : 16); // cornice band
      for (let b = 0; b < nb; b++) {
        const cx = (b + 0.5) * w / nb, door = !back && s === 0 && b === 0;
        const ww = door ? 1.1 : 1.0, wh = door ? 2.3 : s === 0 ? 1.9 : 1.6, wy = door ? y0 : y0 + (s === 0 ? 0.6 : 0.8);
        const g = back ? 1 : -1;
        // glass (or door) just proud of the wall, then the frame around it and a sill below
        m.quad([cx, wy + wh / 2, z(-0.01)], [ww / 2 * g, 0, 0], [0, wh / 2, 0], door ? C_DOOR : C_GLASS);
        const [a0, a1] = fz(-0.1, 0);
        const fs = back ? 32 : 16;
        m.box(cx - ww / 2 - 0.1, wy - 0.05, a0, cx - ww / 2, wy + wh + 0.1, a1, C_FRAME, fs);
        m.box(cx + ww / 2, wy - 0.05, a0, cx + ww / 2 + 0.1, wy + wh + 0.1, a1, C_FRAME, fs);
        m.box(cx - ww / 2, wy + wh, a0, cx + ww / 2, wy + wh + 0.1, a1, C_FRAME, fs);
        if (!door) {
          const [b0, b1] = fz(-0.2, 0);
          m.box(cx - ww / 2 - 0.15, wy - 0.12, b0, cx + ww / 2 + 0.15, wy, b1, C_FRAME, fs);
          const [m0, m1] = fz(-0.06, 0);
          m.box(cx - 0.035, wy, m0, cx + 0.035, wy + wh, m1, C_FRAME, fs);
          m.box(cx - ww / 2, wy + wh * 0.62, m0, cx + ww / 2, wy + wh * 0.62 + 0.07, m1, C_FRAME, fs);
        }
      }
    }
  }
}

// sets the builder's frame: local x along the frontage, z into the plot (ez, unit, horizontal), origin o
function orient(m, o, ez) {
  const ex = [ez[2], 0, -ez[0]];
  m.xf = (x, y, z) => [o[0] + ex[0] * x + ez[0] * z, o[1] + y, o[2] + ex[2] * x + ez[2] * z];
  m.rf = (n) => [ex[0] * n[0] + ez[0] * n[2], n[1], ex[2] * n[0] + ez[2] * n[2]];
}

function buildCity() {
  const m = new Mesh(), placed = [];
  const hit = (r) => [...STREETS, MARKET, ...placed].some((q) => r[0] < q[2] - 0.05 && r[2] > q[0] + 0.05 && r[1] < q[3] - 0.05 && r[3] > q[1] + 0.05);
  const inside = (r) => r[0] >= -115 && r[2] <= 115 && r[1] >= 40 && r[3] <= 205;
  // the hall on the south side of the market and a tall block beside it (greybox stand-ins for big buildings)
  {
    const r = [-18, 162, 18, 178]; placed.push(r);
    orient(m, [-18, GY, 162], [0, 0, 1]);
    m.box(0, -0.5, 0, 36, 13, 16, [0.6, 0.58, 0.54], 8);
    m.quad4([36, 13, 0], [0, 13, 0], [0, 21, 8], [36, 21, 8], C_ROOF); m.quad4([36, 21, 8], [0, 21, 8], [0, 13, 16], [36, 13, 16], C_ROOF);
    m.tri([0, 13, 0], [0, 13, 16], [0, 21, 8], [0.6, 0.58, 0.54]); m.tri([36, 13, 16], [36, 13, 0], [36, 21, 8], [0.6, 0.58, 0.54]);
    for (let s = 0; s < 3; s++) for (let b = 0; b < 12; b++) {
      const cx = 1.5 + b * 3, y = 1 + s * 4;
      m.quad([cx, y + 1.2, -0.01], [-0.7, 0, 0], [0, 1.2, 0], C_GLASS);
      m.box(cx - 0.85, y - 0.15, -0.15, cx + 0.85, y, 0, C_FRAME, 32);
      m.box(cx - 0.85, y + 2.4, -0.15, cx + 0.85, y + 2.55, 0, C_FRAME, 32);
    }
    const t = [18.5, 162, 27.5, 171]; placed.push(t);
    orient(m, [18.5, GY, 162], [0, 0, 1]);
    m.box(0, -0.5, 0, 9, 46, 9, [0.56, 0.54, 0.5], 8);
    for (let k = 0; k < 4; k++) m.box(-0.3, 10 + k * 10, -0.3, 9.3, 10.6 + k * 10, 9.3, C_FRAME, 8);
    const T = 46, S = 62;
    m.tri([9, T, 0], [0, T, 0], [4.5, S, 4.5], C_ROOF); m.tri([9, T, 9], [9, T, 0], [4.5, S, 4.5], C_ROOF);
    m.tri([0, T, 9], [9, T, 9], [4.5, S, 4.5], C_ROOF); m.tri([0, T, 0], [0, T, 9], [4.5, S, 4.5], C_ROOF);
  }
  // houses along both sides of every street and around the market, facing the street
  const fronts = [];
  for (const [x0, z0, x1, z1] of STREETS) {
    if (x1 - x0 > z1 - z0) { fronts.push([x0, z0, x1, z0, [0, 0, -1]], [x0, z1, x1, z1, [0, 0, 1]]); }
    else { fronts.push([x0, z0, x0, z1, [-1, 0, 0]], [x1, z0, x1, z1, [1, 0, 0]]); }
  }
  fronts.push([MARKET[0], MARKET[1], MARKET[0], MARKET[3], [-1, 0, 0]], [MARKET[2], MARKET[1], MARKET[2], MARKET[3], [1, 0, 0]], [MARKET[0], MARKET[3], MARKET[2], MARKET[3], [0, 0, 1]]);
  let houses = 0;
  for (const [ax, az, bx, bz, ez] of fronts) {
    const len = hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let t = 0; t < len - 4;) {
      const w = rr(5, 8.5), d = rr(9, 14), n = 2 + floor(rnd() * 2.6);
      // footprint corners: along the street from t to t + w, back from the frontage by d
      const p0 = [ax + dx * t, az + dz * t], p1 = [ax + dx * (t + w) + ez[0] * d, az + dz * (t + w) + ez[2] * d];
      const r = [min(p0[0], p1[0]), min(p0[1], p1[1]), max(p0[0], p1[0]), max(p0[1], p1[1])];
      if (t + w > len || !inside(r) || hit(r)) { t += 1; continue; }
      placed.push(r); houses++;
      // origin: the frontage corner that makes local x run along the street with z into the plot
      const ex = [ez[2], -ez[0]];
      const o = ex[0] * dx + ex[1] * dz > 0 ? [p0[0], p0[1]] : [ax + dx * (t + w), az + dz * (t + w)];
      orient(m, [o[0], GY, o[1]], ez);
      const g = rr(0.5, 0.7), wall = [g + rr(0, 0.05), g, g - rr(0, 0.06)];
      house(m, w, d, n, wall);
      t += w;
    }
  }
  m.xf = m.rf = null;
  return { ...m.build(), houses };
}

// ---------------------------------------------------------------- walker lanes and walkers
// lane: [ax, az, bx, bz] + [half width, ground y, length, 1 = follow the terrain]
function buildWalkers(N) {
  const lanes = [], wt = [];
  const lane = (ax, az, bx, bz, hw, y, follow, weight) => { lanes.push([ax, az, bx, bz, hw, y, hypot(bx - ax, bz - az), follow]); wt.push(hypot(bx - ax, bz - az) * weight); };
  lane(-112, 58, 112, 58, 3.2, GY, 0, 1.0);    // quay street
  lane(-112, 47, 112, 47, 5.0, GY, 0, 0.6);    // quay
  lane(-112, 122, 112, 122, 3.2, GY, 0, 1.4);  // main street
  lane(-112, 190, 112, 190, 3.2, GY, 0, 0.8);  // south street
  lane(-61, 62, -61, 186, 2.2, GY, 0, 0.8); lane(61, 62, 61, 186, 2.2, GY, 0, 0.8); lane(0, 62, 0, 118, 2.0, GY, 0, 0.7);
  for (let k = 0; k < 10; k++) { // criss-crossing the market square
    const a = [rr(-28, 28), rr(127, 160)], b = [rr(-28, 28), rr(127, 160)];
    if (hypot(b[0] - a[0], b[1] - a[1]) > 15) lane(a[0], a[1], b[0], b[1], 1.5, GY, 0, 3.5); else k--;
  }
  const city = wt.reduce((a, b) => a + b, 0);
  // dike roads: the canal crests either side and the north-south dike east of the city, seen from afar
  lane(-1500, 24, 1500, 24, 2.0, 0, 1, 0); lane(-1500, -24, 1500, -24, 2.0, 0, 1, 0); lane(700, -1000, 700, 1000, 2.5, 0, 1, 0);
  const nDike = round(N * 0.13), per = [floor(nDike * 0.45), floor(nDike * 0.3)];
  per.push(nDike - per[0] - per[1]);
  const W = new Float32Array(N * 16);
  for (let i = 0; i < N; i++) {
    let s;
    if (i < N - nDike) { let r = rnd() * city; s = 0; while (r > wt[s]) r -= wt[s++]; }
    else { const j = i - (N - nDike); s = lanes.length - 3 + (j < per[0] ? 0 : j < per[0] + per[1] ? 1 : 2); }
    const L = lanes[s], t = rnd(), sp = rr(1.0, 1.6) * (rnd() < 0.5 ? -1 : 1), lat = rr(-L[4], L[4]);
    const x = L[0] + (L[2] - L[0]) * t, z = L[1] + (L[3] - L[1]) * t, hd = atan2((L[2] - L[0]) * sp, (L[3] - L[1]) * sp), ph = rr(0, 6.28);
    const o = i * 16, h = rr(1.55, 1.88), look = rnd();
    W.set([x, L[5], z, hd, x, L[5], z, hd, ph, ph, h, look, s, t, sp, lat], o);
  }
  const S = new Float32Array(lanes.length * 8);
  lanes.forEach((L, k) => S.set(L, k * 8));
  return { W, S };
}

// ---------------------------------------------------------------- figures
// parts: 0 torso, 1 head, 2/3 left/right leg, 4/5 left/right arm, 6 hat. Colour slots: 0 skin, 1 main, 2 legs, 3 hat
function buildFigures() {
  const m = new Mesh();
  const prism = (x, z, y0, y1, r0x, r0z, r1x, r1z, sides, part, slot, cap) => {
    const k0 = m.count;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * 2 * PI, c = cos(a), s = sin(a);
      // outward normal of an elliptical cone side, roughly
      const n = norm([c / ((r0x + r1x) / 2), (r0x - r1x) * 0.5, s / ((r0z + r1z) / 2)]);
      m.vert(x + c * r0x, y0, z + s * r0z, n, null, [part, slot]);
      m.vert(x + c * r1x, y1, z + s * r1z, n, null, [part, slot]);
    }
    for (let i = 0; i < sides; i++) { const b = k0 + i * 2; m.i.push(b, b + 1, b + 3, b, b + 3, b + 2); }
    if (cap) { // top cap
      const c0 = m.count; m.vert(x, y1, z, [0, 1, 0], null, [part, slot]);
      for (let i = 0; i <= sides; i++) { const a = (i / sides) * 2 * PI; m.vert(x + cos(a) * r1x, y1, z + sin(a) * r1z, [0, 1, 0], null, [part, slot]); }
      for (let i = 0; i < sides; i++) m.i.push(c0, c0 + 2 + i, c0 + 1 + i);
    }
  };
  const sphere = (x, y, z, r, part, slot) => {
    const k0 = m.count, R = 6, S = 8;
    for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) {
      const th = (j / R) * PI, ph = (i / S) * 2 * PI, n = [sin(th) * cos(ph), cos(th), sin(th) * sin(ph)];
      m.vert(x + n[0] * r, y + n[1] * r * 1.12, z + n[2] * r, n, null, [part, slot]);
    }
    for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = k0 + j * (S + 1) + i, b = a + S + 1; m.i.push(a, a + 1, b, a + 1, b + 1, b); }
  };
  // full figure (<= 40 m)
  for (const [sx, part] of [[-1, 2], [1, 3]]) prism(sx * 0.09, 0, 0.0, 0.95, 0.065, 0.075, 0.075, 0.08, 6, part, 2, false);
  prism(0, 0.0, 0.5, 1.0, 0.25, 0.2, 0.18, 0.13, 10, 0, 1, false);        // coat skirt
  prism(0, 0.0, 0.95, 1.48, 0.18, 0.12, 0.21, 0.12, 8, 0, 1, true);       // torso
  prism(0, 0.0, 1.46, 1.56, 0.05, 0.05, 0.045, 0.045, 6, 0, 0, false);    // neck
  for (const [sx, part] of [[-1, 4], [1, 5]]) prism(sx * 0.235, 0, 0.82, 1.45, 0.045, 0.045, 0.055, 0.055, 6, part, 1, true);
  sphere(0, 1.64, 0.01, 0.105, 1, 0);
  prism(0, 0.0, 1.71, 1.75, 0.16, 0.16, 0.15, 0.15, 10, 6, 3, true);      // hat brim
  prism(0, 0.0, 1.75, 1.83, 0.1, 0.1, 0.085, 0.085, 8, 6, 3, true);       // hat crown
  const fullIdx = m.i.length;
  // simple figure (<= 300 m): boxes
  m.box(-0.15, 0, -0.08, -0.02, 0.95, 0.08, null, 0, [2, 2]); m.box(0.02, 0, -0.08, 0.15, 0.95, 0.08, null, 0, [3, 2]);
  m.box(-0.22, 0.6, -0.14, 0.22, 1.5, 0.14, null, 0, [0, 1]);
  m.box(-0.1, 1.52, -0.1, 0.1, 1.78, 0.1, null, 0, [1, 0]);
  const g = m.build();
  return { ...g, full: [fullIdx, 0], simple: [g.ib.length - fullIdx, fullIdx] };
}

// ---------------------------------------------------------------- viewpoints and the benchmark route
// [position, look-at]
const VIEWS = [
  [[420, 1.7, 520], [60, 8, 130]],          // 1 polder at eye height in the mist, city ahead
  [[300, 5.7, 24], [0, 7, 40]],             // 2 on the canal dike crest, canal and city skyline
  [[96, 3.9, 121], [0, 4.2, 122]],          // 3 main street at eye height, crowd
  [[-22, 3.9, 157], [8, 6, 128]],           // 4 market square
  [[-150, 45, 265], [0, 5, 120]],           // 5 over the roofs
  [[500, 260, 900], [-700, 0, -1400]],      // 6 high over the polders: full draw distance
];
// keyframes every few seconds, Catmull-Rom through positions and look-at points: polders in the mist -> along the
// main street -> market -> up over the roofs -> high over the canal -> down onto a dike road
const ROUTE = [
  [0, [650, 1.8, 700], [100, 5, 180]],
  [6, [380, 1.8, 430], [60, 6, 160]],
  [12, [190, 4.2, 122], [0, 6, 122]],
  [17, [70, 3.9, 122], [0, 3.9, 122]],
  [23, [6, 3.9, 128], [-10, 3.5, 150]],
  [28, [-24, 22, 148], [0, 2, 125]],
  [33, [-120, 110, -200], [-600, 0, -1600]],
  [40, [-690, 6.4, -560], [-700, 6, -100]],
];
const ROUTE_T = 40;
// (helpers at module level: this runs every frame of the benchmark and must not allocate)
const routeKey = (i, j, c) => ROUTE[max(0, min(ROUTE.length - 1, i))][j][c];
const catmull = (a, b, c, d, s) => 0.5 * (2 * b + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s * s + (-a + 3 * b - 3 * c + d) * s * s * s);
function routeAt(t, out) {
  const n = ROUTE.length;
  let k = 0; while (k < n - 2 && t > ROUTE[k + 1][0]) k++;
  const t0 = ROUTE[k][0], t1 = ROUTE[k + 1][0], s = min(max((t - t0) / (t1 - t0), 0), 1);
  for (let j = 1; j <= 2; j++) for (let c = 0; c < 3; c++) out[(j - 1) * 3 + c] = catmull(routeKey(k - 1, j, c), routeKey(k, j, c), routeKey(k + 1, j, c), routeKey(k + 2, j, c), s);
  return out;
}
