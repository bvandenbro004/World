// ============================================================================
// Flauma control map (WORLD-14 build spec items 1-5), metres in the map frame of world/regions/flauma.md
// (x = (px - 688) * 240 east, z = (py - 548) * 240 south). Fixed features keep the positions of the region spec;
// village islands are placed here at load from the same ground rules the generator uses, one candidate per 6 km
// grid cell, and uploaded with the polylines as one storage buffer the WGSL generator reads.
// The region noise (rh / rn / rfbm) is the greybox's (world/prototypes/flauma-polders.html), so the showcase
// island F1, its fields, RD1 and the viewpoint spots come out where the approved greybox put them.
// ============================================================================
import { h2u, u2f } from '../../engine/core/hash.js';

export const SHORE = [[104400, -55440], [109200, -49200], [107760, -42720], [96480, -33120], [83760, -26640], [70800, -15600], [66000, -4320], [62880, -1200], [58080, 21360], [67680, 24480], [86880, 28560], [102960, 30960], [123600, 38880]];
export const FOOT = [[-85920, -87120], [-79920, -66720], [-72720, -45120], [-61920, -23520], [-47520, 2880], [-30720, 24480], [-11520, 43680], [14880, 63360], [65280, 67680], [101280, 62880], [122880, 38880]];
export const RIVERS = [
  [[-31920, -55200], [-16320, -43920], [480, -35040], [12480, -39600], [38880, -42240], [65280, -41520], [101000, -37900]],
  [[-49200, -9120], [-35520, -12480], [-9120, -18720], [18000, -28320], [38880, -29520], [64560, -23520], [74160, -18720]],
  [[-14640, 40560], [-4320, 24480], [11760, 10080], [22800, -4320], [35760, -11520], [46800, -9840], [62880, -1200]],
  [[45360, 61200], [64560, 56400], [78960, 50160], [93360, 40560], [102960, 37200], [123600, 38880]],
];
// GW1's tidal creek on the shore island S1 (region spec, Shore island and Goblin wheel)
export const GWCREEK = [[59390, 11500], [59410, 12440], [59450, 13300], [60500, 13900], [61500, 14200]];
export const CITIES = [[17280, -59520], [44160, -63840], [480, -34320], [-64320, -23040], [43920, -19920], [93480, -37920], [22080, 26880]];
export const FENS = [[12480, -83520, 9500, 5000], [43680, 5280, 9500, 3500]];
export const BAY = [55000, 0, 125000, 38000];
// F1 (in the R3 frame of the greybox), the fixed features near it, the shore island S1
export const R3 = { o: [-4320, 24480], u: [0.745, -0.667], n: [0.667, 0.745], sOff: 19107 };
export const F1 = { c: [-2000, 20500] };
export const PH1 = { x: -3516, z: 21368, arch: 60, spout: 240 };
export const GW1 = { x: 59404, z: 12440 };
export const K1 = [-3606, 21449];

// ---------------------------------------------------------------- the greybox's noise, JS form
const rh = (x, y) => {
  let h = (Math.imul((x + 100000) | 0, 1664525) ^ Math.imul((y + 100000) | 0, 1013904223)) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d) >>> 0; h ^= h >>> 15; h = Math.imul(h, 0x846ca68b) >>> 0; h ^= h >>> 16; return h >>> 0;
};
const rf = (x, y) => (rh(x, y) & 0xffffff) / 16777216;
export const rn = (x, y) => {
  const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = rf(ix, iy), b = rf(ix + 1, iy), c = rf(ix, iy + 1), d = rf(ix + 1, iy + 1);
  return a + (b - a) * fx + (c + (d - c) * fx - (a + (b - a) * fx)) * fy;
};
export const rfbm = (x, y) => 0.5 * rn(x, y) + 0.25 * rn(x * 2.03 + 7.1, y * 2.03 + 7.1) + 0.125 * rn(x * 4.1 + 3.3, y * 4.1 + 3.3);

// ---------------------------------------------------------------- polyline distances (JS, for placement)
const segD = (px, pz, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l2));
  const ex = px - a[0] - dx * t, ez = pz - a[1] - dz * t;
  return [Math.hypot(ex, ez), dx * ez - dz * ex, t, dx, dz];
};
const polyD = (px, pz, P) => {
  let best = [1e12, 0, 0, 1, 0];
  for (let k = 0; k + 1 < P.length; k++) { const r = segD(px, pz, P[k], P[k + 1]); if (r[0] < best[0]) best = r; }
  return best;
};
export const shoreD = (x, z) => { const r = polyD(x, z, SHORE); return r[1] < 0 ? r[0] : -r[0]; }; // sea +
export const footD = (x, z) => { const r = polyD(x, z, FOOT); return r[1] > 0 ? r[0] : -r[0]; };   // range +
const riverNear = (x, z) => { let b = [1e12, 0, 0, 1, 0]; for (const R of RIVERS) { const r = polyD(x, z, R); if (r[0] < b[0]) b = r; } return b; };
const ell = (x, z, e) => Math.hypot((x - e[0]) / e[2], (z - e[1]) / e[3]);

// ---------------------------------------------------------------- village islands (item 4b) and their machines (item 36)
export const GRID = { x0: -92000, z0: -92000, cell: 6000, nx: 37, nz: 27 };
export const MACH = { pump: 1, wheel: 2 };
export function placeIslands() {
  const { x0, z0, cell, nx, nz } = GRID;
  const cells = new Float32Array(nx * nz * 12), list = [], machines = [];
  const taken = [[F1.c[0], F1.c[1], 6000], [58500, 12200, 4000], [-8900, 13400, 3500], ...CITIES.map((c) => [c[0], c[1], 7500]), [-5800, 16800, 8000]];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const h = h2u(i * 7 + 3, j * 13 + 1), r = (k) => u2f(h2u(h, k));
    const x = x0 + (i + 0.15 + 0.7 * r(1)) * cell, z = z0 + (j + 0.15 + 0.7 * r(2)) * cell;
    const sd = shoreD(x, z), fd = footD(x, z);
    if (sd > -3000 || fd > -2500) continue;
    if (FENS.some((e) => ell(x, z, e) < 1.25)) continue;
    if (taken.some((t) => Math.hypot(x - t[0], z - t[1]) < t[2])) continue;
    if (list.some((t) => Math.hypot(x - t.x, z - t.z) < 5500)) continue;
    const rv = riverNear(x, z), nearRiver = rv[0] < 2600;
    const rise = rfbm(x / 2600 + 11, z / 2600 + 11) > 0.56;
    if (!(nearRiver ? r(3) < 0.85 : rise && r(3) < 0.6)) continue;
    const a = 750 + 1250 * r(4), b = a * (0.55 + 0.25 * r(5));
    const ang = nearRiver ? Math.atan2(rv[4], rv[3]) : r(6) * Math.PI;
    const dike = r(7) < (nearRiver ? 0.6 : 0.3);
    // machine kind by the distance from the range foot (item 36); wheels only where water flows
    const dF = -fd, dS = -sd;
    let kind = dF <= 40000 ? MACH.pump : dF <= 60000 ? (r(8) < 1 - (dF - 40000) / 20000 ? MACH.pump : MACH.wheel) : MACH.wheel;
    if (dS < 15000 && dF > 60000) kind = MACH.wheel;
    if (kind === MACH.wheel && rv[0] > 2600) kind = 0;
    const silent = kind === MACH.pump && r(9) < 1 / 8;
    // site on the lobed edge, on the side towards the river (or the long axis)
    let dx = Math.cos(ang), dz = Math.sin(ang);
    if (nearRiver) { const L = Math.hypot(rv[3], rv[4]), sg = -Math.sign(rv[1]) || 1; dx = sg * -rv[4] / L; dz = sg * rv[3] / L; }
    const isl = { x, z, a, b, c: Math.cos(ang), s: Math.sin(ang), dike, kind, silent, seed: r(10) * 1000 };
    const e = (px, pz) => islandE(isl, px, pz);
    let lo = 0, hi = 3 * a;
    for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (e(x + dx * m, z + dz * m) < -6) lo = m; else hi = m; }
    isl.mx = x + dx * lo; isl.mz = z + dz * lo; isl.mh = Math.atan2(-dx, dz) * 180 / Math.PI; // arch faces the island
    list.push(isl);
    if (kind) machines.push({ kind, x: isl.mx, z: isl.mz, head: isl.mh, silent, seed: isl.seed });
    const o = (j * nx + i) * 12;
    cells.set([x, z, a, b, isl.c, isl.s, 1 + (dike ? 2 : 0) + (kind === MACH.pump ? 4 : kind === MACH.wheel ? 8 : 0) + (silent ? 16 : 0), isl.seed, isl.mx, isl.mz, kind && !silent ? 1 : 0, 0], o);
  }
  return { cells, list, machines };
}
// island signed distance (m, negative inside), JS twin of islE in lowland.js
export function islandE(I, x, z) {
  const dx = x - I.x, dz = z - I.z, u = dx * I.c + dz * I.s, v = -dx * I.s + dz * I.c;
  return (Math.hypot(u / I.a, v / I.b) - 1) * Math.min(I.a, I.b) + 300 * (rfbm(x / 650 + I.seed, z / 650 + I.seed) - 0.5);
}

// ---------------------------------------------------------------- the storage buffer and its WGSL header
export function controlBuffer(cells) {
  const v = [];
  const push = (P, extra) => { const s0 = v.length / 4; let s = 0; for (let k = 0; k < P.length; k++) { if (k) s += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); v.push(P[k][0], P[k][1], s, extra ? extra(s) : 0); } return [s0, P.length, s]; };
  const riv = RIVERS.map((R, i) => { const r = push(R); for (let k = r[0]; k < r[0] + r[1]; k++) v[k * 4 + 3] = r[2]; return r; });
  const sh = push(SHORE), ft = push(FOOT), gw = push(GWCREEK);
  const gridOff = v.length / 4;
  const data = new Float32Array(v.length + cells.length);
  data.set(v); data.set(cells, v.length);
  // the meander phase of each river: R3 runs through the greybox frame (s measured from its second point)
  const sOff = [3000, 7000, R3.sOff, 11000];
  const head = `const NRIV: i32 = 4;
const RIVS = array<vec2i, 4>(${riv.map((r) => `vec2i(${r[0]}, ${r[1]})`).join(', ')});
const RIVOFF = array<f32, 4>(${sOff.map((x) => x.toFixed(1)).join(', ')});
const SHORE0: i32 = ${sh[0]}; const SHOREN: i32 = ${sh[1]};
const FOOT0: i32 = ${ft[0]}; const FOOTN: i32 = ${ft[1]};
const GWC0: i32 = ${gw[0]}; const GWCN: i32 = ${gw[1]};
const GRID0: i32 = ${gridOff}; const GNX: i32 = ${GRID.nx}; const GNZ: i32 = ${GRID.nz};
const GX0: f32 = ${GRID.x0.toFixed(1)}; const GZ0: f32 = ${GRID.z0.toFixed(1)}; const GCELL: f32 = ${GRID.cell.toFixed(1)};
const CITY = array<vec2f, 7>(${CITIES.map((c) => `vec2f(${c[0].toFixed(1)}, ${c[1].toFixed(1)})`).join(', ')});
`;
  return { data, head };
}
