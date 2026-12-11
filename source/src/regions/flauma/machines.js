// ============================================================================
// Flauma machines (build spec items 34-37, K6): the dwarven pump-house and the Goblin water-wheel, built at load
// with the mesh kit. Pump-house local frame: origin at the tower centre on the floor, local -z = the arch (island
// side), +z = the spout (creek side). Wheel local frame: origin on the creek's water surface, axle along local x.
// The arch is 3.4 x 7.3 m, not 4.5 x 7.5 m: a 4.5 m arch does not fit one face of an 11 m octagon (4.56 m at the
// foot, 3.6 m at the cornice); listed in the report.
// ============================================================================
import { Mesh, hexc, mRotY, mRotZ, mMul } from '../../engine/core/mesh.js';

const C = (h) => hexc(h);
const STONE = C('#6A6761'), FOOT = C('#5B5853'), LICHEN = C('#8A8A6E'), MOSS = C('#5F6B32'), TIMBER = C('#5E5248'), DARKT = C('#4A3B2E'),
  FRESH = C('#7A5E44'), WETT = C('#3A332C'), ROPE = C('#9A8A68'), RUST = C('#7A4A32'), SOCKET = C('#1E1C1A'), PALE = C('#706D66'),
  PAINT1 = C('#8A4A3E'), PAINT2 = C('#A8884A'), BRICK = C('#6A584A'), FLOOR = C('#4E4236');
// colour alpha codes: part * 16 + material (1 stone, 2 timber, 3 water)
const ST = 1, TB = 2, WA = 3, DRIVE = 16, WHEEL = 32, SCREW = 48;
export const PUMP = { apo: 5.5, inner: 4.2, cornice: 9, top: 13.5, archW: 3.4, archH: 7.3 };
export const W_MACH = /*wgsl*/`
const AXLE: f32 = 5.4;
const SCREW0 = vec3f(-9.0, 0.2, 6.0);
const SCREWD = vec3f(0.866, 0.5, 0.0);
`;

const T22 = Math.tan(Math.PI / 8);
const dirOf = (deg) => { const a = (deg * Math.PI) / 180; return [Math.sin(a), -Math.cos(a)]; };
const noise = (x, y, z) => 0.5 + 0.5 * Math.sin(x * 1.7 + Math.sin(y * 2.3) * 2 + z * 1.3) * Math.cos(y * 1.1 - z * 0.7);

function pumpHouse(full, paddock) {
  const m = new Mesh();
  const A = PUMP.apo, AI = PUMP.inner, H = PUMP.cornice, ao = (y) => A - y / 8;
  // stone tint by face and height: wet foot, lichen patches, moss on the north faces (local 6 and 7)
  const stoneAt = (f) => (p) => {
    const n = noise(p[0], p[1], p[2]);
    let c = (p[1] < 1 ? FOOT : STONE).map((v) => v * (0.88 + 0.06 * ((f * 5) % 4)));   // each face a slightly different stone
    if (n > 0.78) c = c.map((v, k) => v * 0.5 + LICHEN[k] * 0.5);
    if ((f === 6 || f === 7) && p[1] < 4 && n < 0.45) c = c.map((v, k) => v * 0.45 + MOSS[k] * 0.55);
    return c;
  };
  // a wall slab of face f between tangent coordinates x0..x1 (metres; +-99 = the face corner) and heights y0..y1
  const piece = (f, x0, x1, y0, y1, outerOff = 0, innerA = AI, col) => {
    const [dx, dz] = dirOf(f * 45), tx = -dz, tz = dx;
    const P = (x, y, outer) => {
      const a = outer ? ao(y) + outerOff : innerA, W = a * T22, xx = Math.max(-W, Math.min(W, x));
      return [dx * a + tx * xx, y, dz * a + tz * xx];
    };
    const c = [P(x0, y0, 1), P(x1, y0, 1), P(x1, y1, 1), P(x0, y1, 1), P(x0, y0, 0), P(x1, y0, 0), P(x1, y1, 0), P(x0, y1, 0)];
    m.hexa(c, col || STONE, { colAt: col ? null : stoneAt(f), part: ST });
  };
  const E = 99, AW = PUMP.archW / 2, spring = PUMP.archH - AW;
  for (let f = 0; f < 8; f++) {
    if (!full) { piece(f, -E, E, 0, H, 0, 0.001); continue; }
    if (f !== 0) { piece(f, -E, E, 0, H); continue; }
    // the arch face: jambs in slices, round head, wall above
    const n = 10;
    for (let k = 0; k < n; k++) {
      const y0 = (k / n) * PUMP.archH, y1 = ((k + 1) / n) * PUMP.archH, ym = (y0 + y1) / 2;
      const xe = ym < spring ? AW : Math.sqrt(Math.max(0, AW * AW - (ym - spring) ** 2));
      piece(0, -E, -xe, y0, y1); piece(0, xe, E, y0, y1);
    }
    piece(0, -E, E, PUMP.archH, H);
  }
  // cornice (0.6 m out, 0.8 m deep) with a worn carved band of blocks under it; stepped stone cap
  for (let f = 0; f < 8; f++) piece(f, -E, E, H - 0.05, H + 0.75, 0.6, 0.001);
  // the carved band: one continuous low-relief course per face (no gaps, so it cannot read as slots or dentils)
  if (full) for (let f = 0; f < 8; f++) piece(f, -E, E, 8.05, 8.6, 0.05, ao(8.6) - 0.25);
  const steps = full ? [[9.7, 10.7, 4.5], [10.7, 11.7, 3.5], [11.7, 12.7, 2.4], [12.7, PUMP.top, 1.3]] : [[9.7, 11.7, 4.2], [11.7, PUMP.top, 2.2]];
  for (const [y0, y1, a] of steps) for (let f = 0; f < 8; f++) {
    const [dx, dz] = dirOf(f * 45), tx = -dz, tz = dx, W = a * T22, P = (x, y, r) => [dx * r + tx * x * (r / a), y, dz * r + tz * x * (r / a)];
    m.hexa([P(-W, y0, a), P(W, y0, a), P(W, y1, a), P(-W, y1, a), P(-0.01, y0, 0.01), P(0.01, y0, 0.01), P(0.01, y1, 0.01), P(-0.01, y1, 0.01)], STONE.map((v) => v * 0.95), { part: ST });
  }
  if (!full) {
    // simplified: the arch as a dark opening, the lean-to as a block
    const [dx, dz] = dirOf(0), a = ao(3) + 0.03;
    m.box([-AW, 0, dz * a - 0.02], [AW, PUMP.archH - 0.5, dz * a + 0.02], SOCKET);
    m.add(new Mesh().box([-3, 0, -1.8], [3, 3, 1.8], TIMBER), mRotY(Math.PI + (60 * Math.PI) / 180, [dirOf(-60)[0] * 7.3, 0, dirOf(-60)[1] * 7.3]));
    return m;
  }
  // interior: upper floor (timber), the shaft, the crown wheel with cogs, two sweeps with their yokes
  // (the floor's rim stops inside the wall: before, it ran out to the outer face and showed as a brown band)
  for (let f = 0; f < 8; f++) piece(f, -E, E, 7.6, 7.9, PUMP.inner + 0.05 - ao(7.75), 0.001, DARKT);
  m.tube([0, 0, 0], [0, 7.6, 0], 0.28, 0.27, 10, TIMBER, { part: DRIVE + TB, rings: 3 });
  const RW = 2.5, NS = 20;
  for (let k = 0; k < NS; k++) {
    const a0 = (k / NS) * 6.283, a1 = ((k + 1) / NS) * 6.283;
    const p0 = [Math.cos(a0) * RW, 5.8, Math.sin(a0) * RW], p1 = [Math.cos(a1) * RW, 5.8, Math.sin(a1) * RW];
    m.tube(p0, p1, 0.17, 0.17, 4, TIMBER, { part: DRIVE + TB });
    m.box([p0[0] - 0.07, 5.95, p0[2] - 0.07], [p0[0] + 0.07, 6.17, p0[2] + 0.07], FRESH, { part: DRIVE + TB });
  }
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; m.tube([0, 5.8, 0], [Math.cos(a) * RW, 5.8, Math.sin(a) * RW], 0.1, 0.09, 4, DARKT, { part: DRIVE + TB }); }
  for (const s of [1, -1]) {
    m.box([s > 0 ? 0.25 : -3.25, 1.35, -0.12], [s > 0 ? 3.25 : -0.25, 1.6, 0.12], TIMBER, { part: DRIVE + TB });
    m.box([s * 3.0 - 0.06, 1.0, -0.06], [s * 3.0 + 0.06, 1.38, 0.06], ROPE, { part: DRIVE });
    m.box([s * 3.0 - 0.45, 1.25, -0.08], [s * 3.0 + 0.45, 1.36, 0.08], DARKT, { part: DRIVE + TB });
    m.box([s * 1.2 - 0.04, 1.33, -0.14], [s * 1.2 + 0.04, 1.62, 0.14], RUST, { part: DRIVE });
  }
  // the pinion and the bucket-chain shaft out through the arch's upper corner to the collecting pool; the chain
  // hangs beside the opening (local +x), so the walking ox stays in plain view through the arch
  const CX = 2.9, SY = 5.95;
  m.tube([0, SY, -2.2], [CX, SY, -8.4], 0.13, 0.13, 6, DARKT, {});
  m.tube([CX - 0.45, SY, -8.4], [CX + 0.45, SY, -8.4], 0.42, 0.42, 10, TIMBER, { cap: true });
  for (const z of [-8.82, -7.98]) for (let k = 0; k < 9; k++) {
    const y = SY - 0.25 - k * 0.75; m.box([CX - 0.18, y - 0.24, z - 0.16], [CX + 0.18, y, z + 0.16], k % 3 ? TIMBER : DARKT, {});
  }
  m.box([CX - 0.03, -1.0, -8.86], [CX + 0.03, SY, -8.8], ROPE); m.box([CX - 0.03, -1.0, -8.0], [CX + 0.03, SY, -7.94], ROPE);
  for (const x of [CX - 1.1, CX + 1.1]) m.box([x - 0.12, -0.8, -8.5], [x + 0.12, SY + 0.35, -8.26], TIMBER, { part: TB });
  m.box([CX - 1.2, SY + 0.25, -8.5], [CX + 1.2, SY + 0.5, -8.26], TIMBER, { part: TB });
  // signs of the theft (subtle): empty sockets round the arch, pale patches, the bearing seat bridged by a beam
  const fa = (y) => -ao(y) - 0.015;
  // five sockets, irregularly spaced, on the lintel and round the arch (spec: 4-8, 0.25-0.3 m)
  for (const [x, y, r] of [[-1.05, 7.72, 0.13], [1.1, 7.55, 0.11], [1.92, 5.3, 0.13], [-1.96, 3.35, 0.15], [1.95, 1.75, 0.125]])
    m.box([x - r, y - r, fa(y) - 0.04], [x + r, y + r, fa(y) + 0.06], SOCKET, { part: ST });
  for (const [f, x, y, w, h] of [[1, 0.2, 3.4, 1.1, 0.8], [7, -0.3, 4.1, 0.8, 1.0], [7, 0.6, 2.2, 0.7, 0.7]]) {
    const [dx, dz] = dirOf(f * 45), a = ao(y) + 0.012, tx = -dz, tz = dx, M = mRotY(-(f * 45 * Math.PI) / 180, [dx * a + tx * x, y, dz * a + tz * x]);
    m.add(new Mesh().box([-w / 2, -h / 2, -0.01], [w / 2, h / 2, 0.01], PALE, { part: ST }), M);
  }
  m.tube([-0.0, 6.75, -AI + 0.02], [0, 6.75, -AI - 0.05], 0.42, 0.42, 14, C('#8A8478'));
  m.tube([0, 6.75, -AI + 0.04], [0, 6.75, -AI - 0.02], 0.3, 0.3, 14, SOCKET);
  m.box([-2.0, 6.95, -AI + 0.05], [2.0, 7.25, -AI + 0.4], TIMBER, { part: TB });
  // later human additions: brick and fieldstone patches, the lean-to on the north side, a door, a tethering post
  for (const [f, x, y, w, h] of [[2, 0.5, 1.6, 1.6, 1.2], [5, -0.6, 5.2, 1.2, 1.5], [3, 0.0, 6.6, 1.8, 0.9]]) {
    const [dx, dz] = dirOf(f * 45), a = ao(y) + 0.02, tx = -dz, tz = dx, M = mRotY(-(f * 45 * Math.PI) / 180, [dx * a + tx * x, y, dz * a + tz * x]);
    m.add(new Mesh().box([-w / 2, -h / 2, -0.03], [w / 2, h / 2, 0.03], BRICK, { part: ST }), M);
  }
  {
    const lean = new Mesh(), L = 6, D = 3.6, Hh = 3.2;
    lean.box([-L / 2, 0, -D / 2], [L / 2, Hh - 0.6, D / 2], TIMBER, { part: TB });
    lean.hexa([[-L / 2 - 0.2, Hh - 0.6, D / 2 + 0.3], [L / 2 + 0.2, Hh - 0.6, D / 2 + 0.3], [L / 2 + 0.2, Hh - 0.45, D / 2 + 0.3], [-L / 2 - 0.2, Hh - 0.45, D / 2 + 0.3],
      [-L / 2 - 0.2, Hh, -D / 2 - 0.1], [L / 2 + 0.2, Hh, -D / 2 - 0.1], [L / 2 + 0.2, Hh + 0.15, -D / 2 - 0.1], [-L / 2 - 0.2, Hh + 0.15, -D / 2 - 0.1]], DARKT, { part: TB });
    lean.box([-0.55, 0, D / 2 - 0.02], [0.55, 2.0, D / 2 + 0.06], DARKT, { part: TB });
    for (let k = -5; k <= 5; k++) lean.box([k * 0.55 - 0.02, 0.05, D / 2 + 0.005], [k * 0.55 + 0.02, Hh - 0.62, D / 2 + 0.03], DARKT);
    const [dx, dz] = dirOf(-60), r = ao(1.5) + D / 2 - 0.3;
    m.add(lean, mRotY(Math.PI + (60 * Math.PI) / 180, [dx * r, 0, dz * r]));
  }
  m.box([2.5, 0, -7.2], [2.72, 1.35, -6.98], TIMBER, { part: TB });
  m.box([2.45, 1.0, -7.25], [2.77, 1.06, -6.93], RUST);
  // the collecting pool's stone curb (island side) and the spout on the creek side, its timber trough and the fall
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * 6.283, x = Math.sin(a) * 4.3, z = -9.5 + Math.cos(a) * 3.3;
    m.add(new Mesh().box([-0.5, -0.7, -0.22], [0.5, 0.15, 0.22], FOOT, { part: ST }), mRotY(-a, [x, 0, z]));
  }
  m.box([-0.35, 2.45, ao(2.6) - 0.4], [0.35, 2.85, ao(2.6) + 0.75], STONE, { part: ST });
  m.box([-0.28, 2.5, ao(2.6) + 0.7], [0.28, 2.62, ao(2.6) + 1.6], WETT, { part: TB });
  m.box([-0.3, 2.5, ao(2.6) + 0.7], [-0.24, 2.78, ao(2.6) + 1.6], TIMBER, { part: TB });
  m.box([0.24, 2.5, ao(2.6) + 0.7], [0.3, 2.78, ao(2.6) + 1.6], TIMBER, { part: TB });
  {
    const z0 = ao(2.6) + 1.6, y0 = 2.55, yb = -0.75, n = 8;
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n;
      const P = (t, x) => [x * (1 - 0.3 * t), y0 + (yb - y0) * t, z0 + 0.55 * Math.sqrt(t)];
      const a = P(t0, -0.2), b = P(t0, 0.2), c = P(t1, 0.2), d = P(t1, -0.2);
      const i0 = m.vert(a, [0, 0, 1], [1, 1, 1], 1, WA), i1 = m.vert(b, [0, 0, 1], [1, 1, 1], 1, WA), i2 = m.vert(c, [0, 0, 1], [1, 1, 1], 1, WA), i3 = m.vert(d, [0, 0, 1], [1, 1, 1], 1, WA);
      m.quad(i0, i1, i2, i3);
    }
  }
  if (paddock) {
    // railed paddock against the lean-to (north-east), trough, a gate gap towards the arch path
    const pd = new Mesh(), W = 9, D = 8;
    const post = (x, z) => pd.box([x - 0.08, 0, z - 0.08], [x + 0.08, 1.35, z + 0.08], TIMBER, { part: TB });
    const rail = (x0, z0, x1, z1) => { for (const y of [0.6, 1.15]) pd.tube([x0, y, z0], [x1, y, z1], 0.045, 0.045, 4, FRESH); };
    const C4 = [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]];
    for (let s = 0; s < 4; s++) {
      const [x0, z0] = C4[s], [x1, z1] = C4[(s + 1) % 4], n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.2);
      for (let k = 0; k < n; k++) {
        const ta = k / n, tb = (k + 1) / n, xa = x0 + (x1 - x0) * ta, za = z0 + (z1 - z0) * ta, xb = x0 + (x1 - x0) * tb, zb = z0 + (z1 - z0) * tb;
        post(xa, za);
        if (!(s === 0 && k === 1)) rail(xa, za, xb, zb);
      }
    }
    pd.box([-1.1, 0, 2.6], [1.1, 0.55, 3.2], TIMBER, { part: TB });
    pd.box([-1.0, 0.4, 2.68], [1.0, 0.5, 3.12], WETT);
    const [dx, dz] = dirOf(-35);
    m.add(pd, mRotY(Math.PI + (35 * Math.PI) / 180, [dx * 12.5, 0, dz * 12.5]));
  }
  return m;
}

function wheel(full) {
  const m = new Mesh(), R = 6, AX = 5.4, Wd = 0.9;
  const rr = (a) => R * (1 + 0.05 * Math.sin(2 * a + 0.7));
  const P = (a, r, x) => [x, AX + Math.cos(a) * r, Math.sin(a) * r];
  const NR = full ? 24 : 12;
  for (const x of [-Wd + 0.05, Wd - 0.05]) for (let k = 0; k < NR; k++) {
    const a0 = (k / NR) * 6.283, a1 = ((k + 1) / NR) * 6.283;
    m.tube(P(a0, rr(a0), x), P(a1, rr(a1), x), 0.16, 0.16, 4, k % 5 ? TIMBER : FRESH, { part: WHEEL + TB });
  }
  const NSp = full ? 8 : 4;
  for (const x of [-Wd + 0.05, Wd - 0.05]) for (let k = 0; k < NSp; k++) { const a = (k / NSp) * 6.283 + (x > 0 ? 0.05 : 0); m.tube(P(a, 0.4, x), P(a, rr(a), x), 0.11, 0.09, 4, k % 3 ? TIMBER : DARKT, { part: WHEEL + TB }); }
  if (full) {
    for (let k = 0; k < 18; k++) {
      if (k === 5 || k === 13) continue;
      const a = (k / 18) * 6.283, r0 = rr(a) - 1.0, r1 = rr(a) + 0.12;
      const paint = k % 6 === 1 ? PAINT1 : k % 7 === 3 ? PAINT2 : k % 4 ? TIMBER : WETT;
      const c = [P(a - 0.012, r0, -Wd), P(a - 0.012, r0, Wd), P(a - 0.012, r1, Wd), P(a - 0.012, r1, -Wd), P(a + 0.012, r0, -Wd), P(a + 0.012, r0, Wd), P(a + 0.012, r1, Wd), P(a + 0.012, r1, -Wd)];
      m.hexa(c, paint, { part: WHEEL + TB });
    }
    for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283; m.tube(P(a, rr(a) * 0.98, -Wd), P(a, rr(a) * 0.98, -Wd - 0.06), 0.04, 0.04, 3, ROPE, { part: WHEEL }); }
  }
  m.tube([-1.4, AX, 0], [1.4, AX, 0], 0.5, 0.5, 10, DARKT, { part: WHEEL + TB, cap: true });
  m.tube([-5.3, AX + 0.05, 0], [2.4, AX, 0], 0.17, 0.17, 6, DARKT, { part: WHEEL + TB, rings: 4, bend: (f) => [0, 0.08 * Math.sin(f * 3), 0.06 * Math.sin(f * 5)] });
  // trestles, leaning, with bearing blocks; the timber race
  for (const x of [-1.6, 1.6]) {
    const t = new Mesh();
    for (const z of [-2.3, 2.3]) t.tube([0, -0.9, z], [0, AX + 0.2, z * 0.12], 0.14, 0.12, 5, TIMBER, { part: TB });
    t.box([-0.15, 1.4, -1.9], [0.15, 1.6, 1.9], DARKT, { part: TB });
    t.box([-0.25, AX - 0.35, -0.4], [0.25, AX - 0.15, 0.4], DARKT, { part: TB });
    t.box([-0.06, AX - 0.6, -0.42], [0.06, AX + 0.35, -0.36], RUST);
    m.add(t, mRotZ(x > 0 ? 0.05 : -0.035, [x, 0, 0]));
  }
  if (full) for (const x of [-1.25, 1.25]) for (let k = 0; k < 5; k++) m.box([x - 0.08, -0.9, -8 + k * 3.2], [x + 0.08, 0.4 - 0.05 * k, -8 + (k + 1) * 3.2 - 0.05], k % 2 ? WETT : DARKT, { part: TB });
  // grinding shed on stilts (west bank), two storeys, steep patched roof
  {
    const s = new Mesh(), Lz = 8, Wx = 6.5, F = 4.6, E2 = 8.6, RD = 11;
    for (const [x, z] of [[-Wx / 2, -Lz / 2], [Wx / 2, -Lz / 2], [-Wx / 2, Lz / 2], [Wx / 2, Lz / 2], [-Wx / 2, 0], [Wx / 2, 0]])
      s.tube([x, 0.2, z], [x * 0.98, F, z], 0.15, 0.13, 5, k2(x, z) ? DARKT : TIMBER, { part: TB });
    s.box([-Wx / 2 - 0.2, F, -Lz / 2 - 0.2], [Wx / 2 + 0.2, F + 0.3, Lz / 2 + 0.2], DARKT, { part: TB });
    s.box([-Wx / 2, F + 0.3, -Lz / 2], [Wx / 2, E2, Lz / 2], TIMBER, { part: TB });
    if (full) {
      s.box([-1.2, F + 1.2, -Lz / 2 - 0.03], [0.6, F + 2.6, -Lz / 2 + 0.02], FRESH, { part: TB });
      s.box([Wx / 2 - 0.01, F + 4.2, -1.5], [Wx / 2 + 0.03, F + 5.4, -0.3], FRESH, { part: TB });
      s.box([Wx / 2 - 0.02, F + 0.6, 1.0], [Wx / 2 + 0.04, F + 2.6, 2.1], SOCKET);
    }
    for (const sd of [-1, 1]) s.hexa([[0, RD, -Lz / 2 - 0.5], [0, RD, Lz / 2 + 0.5], [0, RD + 0.15, Lz / 2 + 0.5], [0, RD + 0.15, -Lz / 2 - 0.5],
      [sd * (Wx / 2 + 0.5), E2 - 0.35, -Lz / 2 - 0.5], [sd * (Wx / 2 + 0.5), E2 - 0.35, Lz / 2 + 0.5], [sd * (Wx / 2 + 0.5), E2 - 0.2, Lz / 2 + 0.5], [sd * (Wx / 2 + 0.5), E2 - 0.2, -Lz / 2 - 0.5]], sd > 0 ? DARKT : FRESH.map((v) => v * 0.85), { part: TB });
    for (const z of [-Lz / 2, Lz / 2]) s.hexa([[-Wx / 2, E2, z], [Wx / 2, E2, z], [0.01, RD, z], [-0.01, RD, z], [-Wx / 2, E2, z + 0.1], [Wx / 2, E2, z + 0.1], [0.01, RD, z + 0.1], [-0.01, RD, z + 0.1]], TIMBER, { part: TB });
    m.add(s, mRotY(0.04, [-8.6, 0, -1.5]));
  }
  if (!full) return m;
  // lifting screw at 30 degrees in an open trough, water spilling from its top end into the creek
  {
    const s0 = [-9, 0.2, 6], d = [0.866, 0.5, 0], L = 7.5, e = [s0[0] + d[0] * L, s0[1] + d[1] * L, s0[2]];
    m.tube(s0, e, 0.16, 0.16, 6, DARKT, { part: SCREW + TB });
    const n = 44;
    for (let k = 0; k < n; k++) {
      const t = (k / n) * L, a = k * 0.9, c = [s0[0] + d[0] * t, s0[1] + d[1] * t, s0[2]];
      const off = [-d[1] * Math.cos(a) * 0.5, d[0] * Math.cos(a) * 0.5, Math.sin(a) * 0.5];
      m.tube(c, [c[0] + off[0], c[1] + off[1], c[2] + off[2]], 0.05, 0.05, 3, k % 9 ? TIMBER : FRESH, { part: SCREW + TB });
    }
    const tr = new Mesh();
    tr.box([0, -0.62, -0.62], [L, -0.56, 0.62], WETT, { part: TB });
    tr.box([0, -0.62, -0.68], [L, 0.25, -0.62], TIMBER, { part: TB });
    tr.box([0, -0.62, 0.62], [L, 0.25, 0.68], TIMBER, { part: TB });
    m.add(tr, mMul(mRotZ(Math.PI / 6, s0), [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]));
    for (const t of [1.5, 5.5]) { const c = [s0[0] + d[0] * t, s0[1] + d[1] * t - 0.6, s0[2]]; m.tube([c[0], -0.6, c[2]], c, 0.1, 0.09, 4, TIMBER, { part: TB }); }
    for (let k = 0; k < 6; k++) {
      const t0 = k / 6, t1 = (k + 1) / 6, F = (t) => [e[0] + 0.4 + 0.5 * Math.sqrt(t), e[1] - (e[1] - 0.1) * t, 6];
      const a = F(t0), b = F(t1);
      const q = [m.vert([a[0], a[1], 5.75], [-1, 0, 0], [1, 1, 1], 1, WA), m.vert([a[0], a[1], 6.25], [-1, 0, 0], [1, 1, 1], 1, WA), m.vert([b[0], b[1], 6.25], [-1, 0, 0], [1, 1, 1], 1, WA), m.vert([b[0], b[1], 5.75], [-1, 0, 0], [1, 1, 1], 1, WA)];
      m.quad(q[0], q[1], q[2], q[3]);
    }
  }
  return m;
}
const k2 = (x, z) => (x * 3 + z * 7) % 2 === 0;

// kinds: 0 pump-house with paddock (PH1), 1 pump-house, 2 Goblin wheel
export function machineMeshes() {
  return [
    { full: pumpHouse(true, true).pack(), simple: pumpHouse(false).pack() },
    { full: pumpHouse(true, false).pack(), simple: pumpHouse(false).pack() },
    { full: wheel(true).pack(), simple: wheel(false).pack() },
  ];
}
export const FLOOR_COL = FLOOR;
