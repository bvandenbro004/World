// ============================================================================
// Flauma's map (WORLD-46, M key): the same control map the generator reads, drawn for engine/ui/map.js.
// Ground colour per point from the generator's own rules in their JS form (sea beyond the shore line, the range
// beyond its foot, woods on the rises, carr and the great fens, village islands and the cities' farm rings from
// placeIslands); vectors for the coast, rivers, the range's peaks, city sites and the names on map v9.
// Rivers are drawn along their control polylines; the generator meanders around them (a few hundred metres).
// ============================================================================
import { SHORE, RIVERS, CITIES, R3, GRID, shoreD, footD, rn, rfbm, islandE } from './controlmap.js';
import { h2u, u2f } from '../../engine/core/hash.js';

export const CITY_NAMES = ['Ruggia', 'Scluiys', 'Gwandul', 'Duergate', 'Macalin', 'Danverp', 'Riychsel'];
// sketch v9 names (map frame: x = (px - 688) * 240, z = (py - 548) * 240)
const SK = (px, py) => [(px - 688) * 240, (py - 548) * 240];
const LABELS = [
  ['Flauma', SK(650, 270), 30, 'italic 800'], ['POLDER BASIN', SK(620, 233), 13, '700'], ['COASTAL RANGE', SK(287, 713), 13, '700'],
  ['INLAND SEA', SK(1290, 533), 13, '700'], ['dwarven halls', SK(300, 453), 12, '600'], ['goblin tunnels', SK(378, 593), 12, '600'],
  ['marsh', SK(1070, 637), 12, '600'], ['great tunnel', SK(1080, 893), 12, '600'],
];
const TUNNEL = [SK(1000, 828), SK(1000, 958)];

const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t, out) => { for (let k = 0; k < 3; k++) out[k] = a[k] + (b[k] - a[k]) * t; return out; };
const copy = (a, out) => { out[0] = a[0]; out[1] = a[1]; out[2] = a[2]; return out; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const SEA = hex('#B3C3C9'), SEA2 = hex('#93A9B5'), RANGE = hex('#CDB998'), RANGE2 = hex('#8C765A'), MEADOW = hex('#BDCC93'), FEN = hex('#A9BB8C'),
  WOOD = hex('#8A9E6C'), CARR = hex('#97AA84'), FIELD = hex('#D3D59D'), FIELD2 = hex('#C5CB8C'), CITYC = hex('#C9B9A0'), MARSH = hex('#B9C29C');

export function flaumaMap(isl) {
  // islands as ellipse-plus-noise shapes, bucketed on the placement grid; the fixed F1, F2, S1 and the city rings
  const { x0, z0, cell, nx, nz } = GRID;
  const buckets = Array.from({ length: nx * nz }, () => []);
  const add = (I, rad) => {
    const i0 = Math.floor((I.x - rad - x0) / cell), i1 = Math.floor((I.x + rad - x0) / cell), j0 = Math.floor((I.z - rad - z0) / cell), j1 = Math.floor((I.z + rad - z0) / cell);
    for (let j = Math.max(0, j0); j <= Math.min(nz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(nx - 1, i1); i++) buckets[j * nx + i].push(I);
  };
  for (const I of isl.list) add(I, Math.max(I.a, I.b) + 300);
  const u = R3.u;
  add({ x: -2000, z: 20500, a: 1700, b: 1000, c: u[0], s: u[1], seed: 0 }, 2000);
  add({ x: -8900, z: 13400, a: 900, b: 700, c: 0.743, s: -0.669, seed: 7 }, 1200);
  add({ x: 58500, z: 12200, a: 700, b: 500, c: 0, s: 1, seed: 3 }, 1000);
  const rings = CITIES.map((c, i) => ({ x: c[0], z: c[1], R: 2500 + 2500 * u2f(h2u(i, 77)), i }));
  for (const r of rings) add({ ...r, ring: true }, r.R + 800);
  const inIsland = (x, z) => {
    const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell);
    if (i < 0 || j < 0 || i >= nx || j >= nz) return 0;
    for (const I of buckets[j * nx + i]) {
      if (I.ring) { const d = Math.hypot(x - I.x, z - I.z); if (d < I.R + 600 && d - I.R + 500 * (rfbm(x / 900 + I.i * 5, z / 900 + I.i * 5) - 0.5) < 0) return d < 900 ? 2 : 1; continue; }
      const dx = x - I.x, dz = z - I.z, uu = dx * I.c + dz * I.s, vv = -dx * I.s + dz * I.c, h = Math.hypot(uu / I.a, vv / I.b);
      if ((h - 1) * Math.min(I.a, I.b) > 160) continue;
      if (islandE(I, x, z) < 0) return 1;
    }
    return 0;
  };
  // peaks for the range: a jittered lattice beyond the foot, higher inward
  const PEAKS = [];
  for (let z = -105000; z <= 100000; z += 5200) for (let x = -115000; x <= 135000; x += 5200) {
    const h = h2u((x / 100) | 0, (z / 100) | 0), jx = x + (u2f(h) - 0.5) * 3500, jz = z + (u2f(h2u(h, 1)) - 0.5) * 3500;
    const fd = footD(jx, jz);
    if (fd < 2500 || shoreD(jx, jz) > -2000) continue;
    PEAKS.push([jx, jz, 0.55 + 0.45 * Math.min(1, fd / 20000) * (0.6 + 0.4 * u2f(h2u(h, 2)))]);
  }
  function base(x, z, out) {
    const sd = shoreD(x, z);
    if (sd > 0) { mix(SEA, SEA2, ss(0, 18000, sd), out); return; }
    const fd = footD(x, z);
    if (fd > -1500) {
      const tR = Math.min(1, (fd + 1500) / 9000), r = 1 - Math.abs(2 * rfbm(x / 2600, z / 2600) - 1);
      mix(RANGE, RANGE2, tR * (0.35 + 0.65 * r), out);
      return;
    }
    const isl0 = inIsland(x, z);
    if (isl0) { if (isl0 === 2) { copy(CITYC, out); return; } mix(FIELD, FIELD2, Math.floor(rn(x / 240 + 3 * rfbm(x / 900, z / 900), z / 240) * 4) / 3, out); return; }   // field patchwork
    const fn1 = Math.hypot((x + 5800) / 6000, (z - 16800) / 5000) + 0.3 * (rfbm(x / 1500, z / 1500) - 0.5), inFN = 1 - ss(0.85, 1.05, fn1);
    const gf = Math.min(Math.hypot((x - 12480) / 9500, (z + 83520) / 5000) + 0.25 * (rfbm(x / 3000, z / 3000) - 0.5),
      Math.hypot((x - 43680) / 9500, (z - 5280) / 3500) + 0.25 * (rfbm(x / 3000 + 1, z / 3000 + 1) - 0.5));
    const inGF = 1 - ss(0.9, 1.1, gf);
    const ridge = rfbm(x / 2600 + 11, z / 2600 + 11) + Math.max(0, Math.min(0.3, (-x - 15000) / 40000)) - 0.45 * inFN - 0.6 * inGF;
    if (ridge > 0.55) { copy(WOOD, out); return; }
    const wet = rfbm(x / 900 + 3, z / 900 + 3), carrT = 0.53 + 0.15 * inFN + 0.12 * inGF;
    if (wet > carrT) { copy(CARR, out); return; }
    mix(MEADOW, FEN, Math.max(inFN, inGF, 0.5 * ss(0.35, 0.53, wet)), out);
    if (sd > -2500) mix(out, MARSH, ss(-2500, -600, sd), out);
  }
  function draw(c, v) {
    const s = v.scale;
    const line = (P, w, col) => { c.beginPath(); for (const p of P) c.lineTo(v.toX(p[0]), v.toY(p[1])); c.lineWidth = w; c.strokeStyle = col; c.lineJoin = c.lineCap = 'round'; c.stroke(); };
    // the range's peaks (sketch-style glyphs: a dark ridge line, shaded east flank), thinned when zoomed out
    const every = Math.max(1, Math.round(40 / (5200 / s)));
    PEAKS.forEach((p, k) => {
      if (k % every) return;
      const x = v.toX(p[0]), y = v.toY(p[1]), h = Math.max(6, Math.min(26, (2600 / s) * p[2] * 1.6)), w = h * 1.2;
      if (x < -w || y < -h || x > c.canvas.width || y > c.canvas.height + h) return;
      c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w * 0.1, y - h); c.lineTo(x + w * 0.2, y - h * 0.55); c.lineTo(x + w * 0.4, y - h * 0.75); c.lineTo(x + w, y); c.closePath();
      c.fillStyle = '#7A664e88'; c.fill();
      c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w * 0.1, y - h); c.lineTo(x + w * 0.2, y - h * 0.55); c.lineTo(x + w * 0.4, y - h * 0.75); c.lineTo(x + w, y);
      c.lineWidth = 1.3; c.strokeStyle = '#3B3024cc'; c.stroke();
    });
    const rw = Math.max(1.3, Math.min(7, 110 / s));
    for (const R of RIVERS) line(R, rw, '#4D6E82');
    line(SHORE, 2, '#3E4B3C');
    line(TUNNEL, 3, '#9E2A22');
    // names
    c.textAlign = 'center'; c.lineJoin = 'round';
    const text = (t, x, y, size, weight, col = '#1F2420') => {
      c.font = `${weight} ${size}px system-ui, sans-serif`; c.lineWidth = 3.5; c.strokeStyle = '#efe7d2d0'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y);
    };
    for (const [t, p, size, weight] of LABELS) text(t, v.toX(p[0]), v.toY(p[1]), size, weight, t === 'Flauma' ? '#2D3A26' : '#33382f');
    CITIES.forEach((p, i) => {
      const x = v.toX(p[0]), y = v.toY(p[1]);
      c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.fillStyle = '#8B2420'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#efe7d2'; c.stroke();
      text(CITY_NAMES[i], x, y - 11, 15, '800');
    });
  }
  return { title: 'Flauma', bounds: [-115000, -105000, 135000, 100000], base, draw };
}
