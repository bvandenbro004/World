// ============================================================================
// The hippogriff (WORLD-46; classic form, a PROPOSAL until the user accepts it): eagle head, neck, wings and
// forelegs, horse barrel, hindquarters and tail; grey-brown feathers fading into a dun coat with dark points.
// 27-bone rig. Ground gaits (walk, trot, gallop) with planted feet and two-bone IK (eagle forelegs bend back,
// horse hind legs keep the cannon upright); flight with flapping, gliding, banking, legs tucked; take-off and
// landing; the folded wing lies along the flank (the wing bones shorten by half when folded, rig.k).
// ============================================================================
import { Mesh, hexc } from '../core/mesh.js';
import { Rig, bind, bindW, chainW, ik2, mPoint, mDirInv, mEuler } from './rig.js';

const FL1 = 0.49, FL2 = 0.5, FFOOT = 0.06, HL1 = 0.42, HL2 = 0.4, HCAN = 0.38, HHOOF = 0.08;
// STAND: the body stands this much below the straight-legged rest pose, so the legs have room to reach
const STAND = 0.15, REACH = 0.62, FX = 0.22, FZ = -0.8, HX = 0.26, HZ = 0.85, BODY = 1.3, WSH = [0.34, 1.72, -0.6];
export const HIPPOGRIFF_BONES = [
  ['body', null, [0, BODY, 0.1]], ['chest', 'body', [0, 1.35, -0.55]], ['neck1', 'chest', [0, 1.55, -0.95]], ['neck2', 'neck1', [0, 1.85, -1.15]], ['head', 'neck2', [0, 2.1, -1.3]],
  ['tail1', 'body', [0, 1.5, 1.15]], ['tail2', 'tail1', [0, 1.1, 1.35]],
  ['wingL1', 'chest', [-WSH[0], WSH[1], WSH[2]]], ['wingL2', 'wingL1', [-1.1, WSH[1], WSH[2]]], ['wingL3', 'wingL2', [-2.1, WSH[1], WSH[2]]],
  ['wingR1', 'chest', [WSH[0], WSH[1], WSH[2]]], ['wingR2', 'wingR1', [1.1, WSH[1], WSH[2]]], ['wingR3', 'wingR2', [2.1, WSH[1], WSH[2]]],
  ['foreL1', 'chest', [-FX, 1.05, FZ]], ['foreL2', 'foreL1', [-FX, 1.05 - FL1, FZ]], ['foreL3', 'foreL2', [-FX, FFOOT, FZ]],
  ['foreR1', 'chest', [FX, 1.05, FZ]], ['foreR2', 'foreR1', [FX, 1.05 - FL1, FZ]], ['foreR3', 'foreR2', [FX, FFOOT, FZ]],
  ['hindL1', 'body', [-HX, 1.28, HZ]], ['hindL2', 'hindL1', [-HX, 1.28 - HL1, HZ]], ['hindL3', 'hindL2', [-HX, 1.28 - HL1 - HL2, HZ]], ['hindL4', 'hindL3', [-HX, HHOOF, HZ]],
  ['hindR1', 'body', [HX, 1.28, HZ]], ['hindR2', 'hindR1', [HX, 1.28 - HL1, HZ]], ['hindR3', 'hindR2', [HX, 1.28 - HL1 - HL2, HZ]], ['hindR4', 'hindR3', [HX, HHOOF, HZ]],
];
export const SEAT = [0, 1.74, -0.08];     // the rider's pelvis, model space

// look: { feather, featherDark, featherPale, coat, points, beak, talon, scale, eye, tail }
export function buildHippogriff(look) {
  const rig = new Rig(HIPPOGRIFF_BONES), B = rig.id, m = new Mesh(), C = {};
  for (const k in look) C[k] = hexc(look[k]);
  const H = (b) => { const k = B[b] * 3; return [B[b], rig.head[k], rig.head[k + 1], rig.head[k + 2]]; };
  const nz = (x, y, z) => Math.sin(x * 41.3 + z * 17.1) * Math.cos(y * 29.7 - z * 23.3);
  const mixc = (a, b, t) => a.map((v, k) => v + (b[k] - v) * Math.max(0, Math.min(1, t)));
  // feathers in front, dun coat behind, the change over z -0.45 .. -0.05; dark dorsal stripe; small feather mottle
  const coatAt = (p, nn) => {
    const t = (p[2] + 0.45) / 0.4, f = mixc(C.feather, C.featherPale, 0.25 + 0.25 * nz(p[0] * 3, p[1] * 3, p[2] * 3));
    let c = mixc(f, C.coat.map((v) => v * (0.94 + 0.06 * nz(p[0], p[1], p[2]))), t);
    if (Math.abs(p[0]) < 0.07 && nn[1] > 0.85 && t > 0.6) c = mixc(c, C.points, 0.55);
    if (p[1] < 1.0 && t > 0.5) c = c.map((v) => v * 0.9);   // a little darker under the belly
    return c;
  };
  let s;
  // barrel, rump, chest: chain-weighted between chest and body
  const trunk = chainW([H('chest'), H('body')], [0, 0, 1.3, 1.2], 0.35);
  s = m.nv;
  const ell = (c, r, lev) => m.ellipsoid(c, r, lev, C.coat, { colAt: (n) => coatAt([c[0] + n[0] * r[0], c[1] + n[1] * r[1], c[2] + n[2] * r[2]], n) });
  ell([0, 1.3, 0.12], [0.35, 0.37, 0.82], 2);
  ell([0, 1.37, 0.78], [0.33, 0.36, 0.44], 2);
  ell([0, 1.33, -0.55], [0.33, 0.42, 0.44], 2);
  // haunches
  for (const x of [-1, 1]) ell([x * 0.2, 1.22, 0.85], [0.17, 0.3, 0.3], 1);
  // shoulders of the eagle forelegs
  for (const x of [-1, 1]) ell([x * 0.2, 1.12, -0.75], [0.14, 0.22, 0.18], 1);
  bindW(m, s, trunk);
  // neck and head
  const neck = chainW([H('chest'), H('neck1'), H('neck2'), H('head')], [0, 0, 2.15, -1.45], 0.12);
  s = m.nv;
  m.tube([0, 1.42, -0.8], [0, 1.85, -1.15], 0.27, 0.18, 12, C.feather, { rings: 4, colAt: (f, n) => mixc(C.feather, C.featherPale, 0.3 + 0.3 * nz(f * 5, n[0], n[1])) });
  m.tube([0, 1.85, -1.15], [0, 2.12, -1.3], 0.18, 0.14, 12, C.feather, { rings: 3, colAt: (f, n) => mixc(C.feather, C.featherPale, 0.35 + 0.3 * nz(f * 7, n[0], n[2])) });
  // the ruff of feathers at the base of the neck
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2, cx = Math.sin(a) * 0.25, cz = -0.92 + Math.cos(a) * 0.12;
    m.tube([cx, 1.6, cz], [cx * 1.25, 1.35, cz + 0.12], 0.07, 0.01, 4, mixc(C.feather, C.featherDark, 0.4), { rings: 2 });
  }
  bindW(m, s, neck);
  s = m.nv;
  m.ellipsoid([0, 2.14, -1.36], [0.14, 0.14, 0.19], 2, C.featherPale, { colAt: (n) => mixc(C.featherPale, C.feather, 0.4 + 0.3 * n[1] + 0.2 * nz(n[0] * 4, n[1] * 4, n[2] * 4)) });
  // brow ridges over the eyes, the eyes, the hooked beak with its cere, feather tufts at the back of the head
  for (const x of [-1, 1]) {
    m.ellipsoid([x * 0.085, 2.2, -1.44], [0.05, 0.03, 0.08], 1, C.featherDark);
    m.ellipsoid([x * 0.1, 2.165, -1.45], [0.028, 0.028, 0.028], 1, C.eye);
    m.ellipsoid([x * 0.118, 2.168, -1.455], [0.012, 0.014, 0.014], 0, [0.04, 0.03, 0.02]);
    m.tube([x * 0.07, 2.22, -1.22], [x * 0.11, 2.33, -1.08], 0.035, 0.005, 5, C.featherDark, { rings: 2 });
  }
  m.ellipsoid([0, 2.11, -1.5], [0.075, 0.07, 0.07], 1, mixc(C.beak, [0.8, 0.75, 0.6], 0.3));
  m.tube([0, 2.1, -1.52], [0, 1.99, -1.76], 0.07, 0.008, 8, C.beak, { rings: 5, bend: (f) => [0, 0.05 * Math.sin(f * Math.PI) + 0.02 * f, 0], cap: true });
  m.tube([0, 2.05, -1.5], [0, 2.02, -1.66], 0.05, 0.012, 6, mixc(C.beak, C.points, 0.2), { rings: 3 });
  bind(m, s, B.head);
  // tail: a horse's tail of dark hair
  const tail = chainW([H('tail1'), H('tail2')], [0, 0, 0.45, 1.55], 0.12);
  s = m.nv;
  m.tube([0, 1.55, 1.12], [0, 1.15, 1.35], 0.07, 0.06, 7, C.tail, { rings: 3 });
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05, ox = Math.sin(a) * 0.04, oz = Math.cos(a) * 0.04;
    m.tube([ox, 1.3, 1.28 + oz], [ox * 2.5, 0.48 + 0.08 * (k % 3), 1.5 + oz * 2], 0.05, 0.012, 5, C.tail.map((v) => v * (0.9 + 0.05 * k)), { rings: 4, bend: (f) => [0, 0, 0.06 * Math.sin(f * Math.PI)] });
  }
  bindW(m, s, tail);
  // forelegs: feathered upper, scaly lower, a foot of three forward toes and one back, dark talons
  for (const [side, sg] of [['L', -1], ['R', 1]]) {
    const x = sg * FX, leg = chainW([H('chest'), H('fore' + side + '1'), H('fore' + side + '2'), H('fore' + side + '3')], [0, x, 0, FZ - 0.2], 0.06);
    s = m.nv;
    m.tube([x, 1.1, FZ], [x, 1.05 - FL1, FZ], 0.1, 0.065, 9, C.feather, { rings: 4, colAt: (f) => mixc(C.feather, C.featherPale, 0.2 + 0.3 * f) });
    m.tube([x, 1.05 - FL1 + 0.03, FZ], [x, FFOOT + 0.02, FZ], 0.047, 0.038, 7, C.scale, { rings: 3 });
    bindW(m, s, leg);
    s = m.nv;
    for (const a of [-0.45, 0, 0.45]) {
      const dx = Math.sin(a) * 0.13, dz = -Math.cos(a) * 0.13;
      m.tube([x, FFOOT, FZ], [x + dx, 0.025, FZ + dz], 0.026, 0.018, 5, C.scale, { rings: 2 });
      m.tube([x + dx, 0.025, FZ + dz], [x + dx * 1.35, 0.0, FZ + dz * 1.35], 0.015, 0.002, 4, C.talon, { rings: 2, bend: (f) => [0, 0.01 * Math.sin(f * 3), 0] });
    }
    m.tube([x, FFOOT, FZ], [x, 0.02, FZ + 0.1], 0.022, 0.012, 4, C.scale, { rings: 2 });
    m.tube([x, 0.02, FZ + 0.1], [x, 0.0, FZ + 0.15], 0.012, 0.002, 4, C.talon, { rings: 2 });
    bind(m, s, B['fore' + side + '3']);
  }
  // hind legs: dun thigh and gaskin, dark points from the hock down, hoof
  for (const [side, sg] of [['L', -1], ['R', 1]]) {
    const x = sg * HX, k = (n) => 'hind' + side + n;
    const leg = chainW([H('body'), H(k(1)), H(k(2)), H(k(3)), H(k(4))], [0, x, 0, HZ], 0.07);
    s = m.nv;
    m.tube([x, 1.3, HZ], [x, 1.28 - HL1, HZ - 0.02], 0.15, 0.1, 10, C.coat, { rings: 3 });
    m.tube([x, 1.28 - HL1, HZ - 0.02], [x, 0.46, HZ], 0.095, 0.06, 9, C.coat, { rings: 3, colAt: (f) => mixc(C.coat, C.points, f * f) });
    m.tube([x, 0.47, HZ], [x, HHOOF + 0.02, HZ], 0.05, 0.042, 8, C.points, { rings: 3 });
    bindW(m, s, leg);
    s = m.nv;
    m.tube([x, HHOOF + 0.03, HZ], [x, 0.0, HZ - 0.03], 0.055, 0.07, 9, C.talon, { rings: 2, cap: true });
    bind(m, s, B[k(4)]);
  }
  // wings (built spread, along -x / +x, trailing edge +z): the arm with coverts, then secondaries on the arm
  // and forearm, primaries fanning from the hand. Each feather is a flat tapered blade, rigid on its bone.
  for (const [side, sg] of [['L', -1], ['R', 1]]) {
    const w = (n) => B['wing' + side + n], y = WSH[1], z0 = WSH[2];
    const wing = chainW([H('chest'), H('wing' + side + '1'), H('wing' + side + '2'), H('wing' + side + '3')], [0, sg * 2.7, y, z0], 0.1);
    s = m.nv;
    m.tube([sg * 0.25, y, z0], [sg * 1.1, y, z0], 0.09, 0.06, 8, C.feather, { rings: 3 });
    m.tube([sg * 1.1, y, z0], [sg * 2.1, y, z0], 0.06, 0.04, 7, C.feather, { rings: 3 });
    m.tube([sg * 2.1, y, z0], [sg * 2.65, y, z0 + 0.05], 0.04, 0.02, 6, C.featherDark, { rings: 2 });
    bindW(m, s, wing);
    const blade = (bone, x0, len, wid, ang, col, dy, tipCol) => {
      const s0 = m.nv, dx = Math.sin(ang) * sg, dz = Math.cos(ang), px = -dz * sg, pz = dx * sg;
      const P = (u, v) => [sg * x0 + dx * len * u + px * wid * v * (1 - 0.6 * u), y + dy - 0.03 * u, z0 + 0.02 + dz * len * u + pz * wid * v * (1 - 0.6 * u)];
      const c0 = m.vert(P(0, -0.5), [0, 1, 0], col), c1 = m.vert(P(0, 0.5), [0, 1, 0], col);
      const c2 = m.vert(P(0.55, -0.55), [0, 1, 0], col), c3 = m.vert(P(0.55, 0.55), [0, 1, 0], col);
      const c4 = m.vert(P(1, 0), [0, 1, 0], tipCol || col);
      m.quad(c0, c2, c3, c1); m.tri(c2, c4, c3);
      bind(m, s0, bone);
    };
    // coverts: two short rows over the leading edge
    for (let k = 0; k < 12; k++) {
      const x0 = 0.3 + k * 0.2, b = x0 < 1.1 ? w(1) : x0 < 2.1 ? w(2) : w(3);
      blade(b, x0, 0.32, 0.22, 0, mixc(C.feather, C.featherPale, 0.2 + 0.2 * (k % 2)), 0.05);
      blade(b, x0 + 0.1, 0.55, 0.2, 0.05, mixc(C.feather, C.featherDark, 0.15), 0.03);
    }
    // secondaries and tertials along the arm and forearm, barred dark and pale
    for (let k = 0; k < 13; k++) {
      const x0 = 0.32 + k * 0.145, b = x0 < 1.1 ? w(1) : w(2);
      blade(b, x0, 0.95 + 0.08 * Math.sin(k * 0.7), 0.2, -0.04 + 0.01 * k, k % 2 ? C.featherDark : mixc(C.featherDark, C.feather, 0.5), 0.0, C.featherPale);
    }
    // primaries fanning from the hand
    for (let k = 0; k < 9; k++) {
      const x0 = 2.12 + k * 0.06, ang = 0.25 + k * 0.17;
      blade(w(3), x0, 1.0 + 0.32 * Math.sin((k / 8) * Math.PI * 0.8), 0.17, ang, k % 2 ? C.featherDark : mixc(C.featherDark, C.feather, 0.35), -0.01 * k, mixc(C.featherDark, C.points, 0.5));
    }
  }
  return { mesh: m, rig };
}

// ---------------------------------------------------------------- animation
const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const T1 = new Float64Array(3), T2 = new Float64Array(3), IK = new Float64Array(3);
// gait tables: phase offsets (LF, RF, LH, RH), duty factor; walk (4-beat), trot (diagonal), gallop (rotary)
const GAITS = [[0.25, 0.75, 0, 0.5, 0.65], [0, 0.5, 0.5, 0], [0.45, 0.55, 0, 0.1]];
GAITS[1].push(0.45); GAITS[2].push(0.3);
const OFF = new Float64Array(5);
const LEGS = [['foreL', -1, FX, FZ, 0], ['foreR', 1, FX, FZ, 1], ['hindL', -1, HX, HZ, 2], ['hindR', 1, HX, HZ, 3]];
export class HippogriffAnim {
  constructor(rig) {
    this.rig = rig; this.phase = 0; this.t = 0; this.flap = 0; this.open = 0; this.tuck = 0; this.idle = 1; this.look = 0; this.lookT = 0; this.lookTo = 0;
    this.pitch = 0; this.roll = 0; this.prevHead = null; this.turn = 0; this.rnd = 12345;
  }
  // s: { x, y (ground under the feet, or the body's height in the air minus BODY), z, head, speed, air 0..1 (flying),
  //      climb (m/s), flapRate 0..1 (effort), crouch 0..1, sx, sz (ground slope), depth }
  update(dt, s) {
    const r = this.rig, v = s.speed, air = s.air;
    this.t += dt;
    if (this.prevHead == null) this.prevHead = s.head;
    let dh = s.head - this.prevHead; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.prevHead = s.head;
    this.turn += ((dt > 0 ? dh / dt : 0) - this.turn) * Math.min(1, dt * 4);
    this.open += ((air > 0.01 || s.crouch > 0.5 ? 1 : 0) - this.open) * Math.min(1, dt * (air ? 5 : 2.5));
    this.tuck += ((air > 0.5 ? 1 : 0) - this.tuck) * Math.min(1, dt * 3);
    this.idle += ((v < 0.2 && !air ? 1 : 0) - this.idle) * Math.min(1, dt * 4);
    r.rest();
    // ---- gait
    const g = v < 2.5 ? 0 : v < 6 ? (v - 2.5) / 3.5 : 1 + sm((v - 6) / 4);   // 0 walk, 1 trot, 2 gallop
    const g0 = Math.min(1, Math.floor(g)), gf = Math.min(1, g - g0);
    for (let k = 0; k < 5; k++) OFF[k] = lerp(GAITS[g0][k], GAITS[g0 + 1][k], gf);
    // cycle length from speed; the stance length C * duty is capped at the legs' reach (a fast gallop keeps each
    // foot down only briefly, as a real one does)
    const C = v < 2 ? 1.5 + 0.2 * v : v < 5 ? 1.9 + 0.3 * (v - 2) : v < 9 ? 2.8 + 0.35 * (v - 5) : 4.2 + 0.28 * (v - 9);
    const duty = Math.min(OFF[4], REACH / C);
    if (!air) this.phase = (this.phase + (v * dt) / C) % 1;
    const L = C * duty, p = this.phase, gal = Math.max(0, g - 1), idle = this.idle;
    // ---- body: bob, pitch (gallop rocking), bank in flight, climb pitch
    const bob = (0.02 + 0.03 * Math.min(1, g) + 0.04 * gal) * (1 - idle) * (1 - air);
    const by = -STAND - bob * Math.cos(4 * Math.PI * p * (gal > 0.5 ? 0.5 : 1)) - 0.08 * (s.crouch || 0) - 0.04 * gal;
    const rock = 0.07 * gal * Math.sin(2 * Math.PI * p) * (1 - air);
    const tgtPitch = air ? Math.max(-0.5, Math.min(0.6, Math.atan2(s.climb, Math.max(4, v)) * 0.8 + 0.45 * (1 - Math.min(1, v / 12)))) : 0;
    this.pitch += (tgtPitch - this.pitch) * Math.min(1, dt * 3);
    const tgtRoll = air ? Math.max(-0.7, Math.min(0.7, -this.turn * Math.min(v, 40) * 0.035)) : -this.turn * Math.min(v, 14) * 0.01;
    this.roll += (tgtRoll - this.roll) * Math.min(1, dt * 3);
    mEuler(r.root, 0, 0, -s.head, 0, s.x, s.y + by, s.z);
    r.set('body', this.pitch + rock - (s.crouch || 0) * 0.08, 0, this.roll);
    r.set('chest', -rock * 0.6 + 0.03 * Math.sin(this.t * 1.3) * idle, 0, 0);
    // ---- head and neck: nod with the gait, look around when idle, stretch forward in a gallop and in flight
    this.lookT -= dt;
    if (this.lookT < 0) { this.rnd = (this.rnd * 16807) % 2147483647; const q = this.rnd / 2147483647; this.lookT = 1.5 + 3 * q; this.lookTo = idle > 0.5 ? 1.8 * (q - 0.5) : 0; }
    this.look += (this.lookTo - this.look) * Math.min(1, dt * 6);
    const nod = 0.06 * Math.sin(4 * Math.PI * p) * (1 - idle) * (1 - air) * (1 - gal * 0.5);
    const stretch = 0.35 * gal + 0.55 * this.tuck;
    r.set('neck1', -stretch * 0.6 + nod, this.look * 0.5 - this.turn * 0.15, 0);
    r.set('neck2', -stretch * 0.3 + nod * 0.5, this.look * 0.4, 0);
    r.set('head', stretch * 0.8 + 0.05 * Math.sin(this.t * 0.7) * idle - this.pitch * 0.6, this.look * 0.3, 0.15 * this.look * idle);
    // ---- tail: switching when idle, streaming in a gallop and in flight
    const tsw = 0.25 * Math.sin(this.t * 2.4) * sm(Math.sin(this.t * 0.37) * 3) * idle + 0.12 * Math.sin(2 * Math.PI * p) * (1 - idle) * (1 - air);
    r.set('tail1', -0.3 * gal - 0.9 * air + 0.1, 0, tsw);
    r.set('tail2', -0.2 * gal - 0.4 * air + 0.05 * Math.sin(this.t * 3.1) * (gal + air), 0, tsw * 0.6);
    // ---- wings
    this.wings(dt, s);
    r.solve();
    // ---- legs: in the air tucked (forelegs folded back under the chest, hind legs trailing); on the ground IK
    const tk = this.tuck, land = s.land || 0;
    for (const [name, sg, lx, lz, k] of LEGS) {
      const fore = k < 2, q = (p + OFF[k]) % 1;
      let fz, fy, curl;
      if (q < duty) { const u = q / duty; fz = -L * 0.5 + u * L; fy = 0; curl = 0; }
      else { const u = (q - duty) / (1 - duty), e = sm(u); fz = L * 0.5 - e * L; fy = (fore ? lerp(0.16, 0.38, gal) : lerp(0.12, 0.3, gal)) * Math.sin(Math.PI * u) * (1 - idle); curl = Math.sin(Math.PI * u); }
      fz = lerp(fz, 0, idle);
      // the world target (body frame: x right, z back)
      const cy = Math.cos(s.head), sy = Math.sin(s.head), bx = sg * lx, bz = lz + fz;
      const gx = s.x + cy * bx - sy * bz, gz = s.z + sy * bx + cy * bz;
      const gy = s.y + (s.sx || 0) * (gx - s.x) + (s.sz || 0) * (gz - s.z);
      if (fore) this.fore(name, gx, gy + fy + FFOOT, gz, curl);
      else this.hind(name, gx, gy + fy, gz, curl, gal, s.head);
      // flight: blend toward the tucked pose (landing: legs reach down and forward)
      if (tk > 0.001 || land > 0.001) {
        const a = Math.max(0, tk - land);
        if (fore) {
          r.set(name + '1', lerp(r.rot[r.id[name + '1'] * 3], -1.1 + 0.6 * land, a), 0, lerp(r.rot[r.id[name + '1'] * 3 + 2], 0, a));
          r.set(name + '2', lerp(r.rot[r.id[name + '2'] * 3], 2.0, a), 0, 0);
          r.set(name + '3', lerp(r.rot[r.id[name + '3'] * 3], 1.1, a), 0, 0);
        } else {
          r.set(name + '1', lerp(r.rot[r.id[name + '1'] * 3], -0.8, a), 0, lerp(r.rot[r.id[name + '1'] * 3 + 2], 0, a));
          r.set(name + '2', lerp(r.rot[r.id[name + '2'] * 3], 0.9, a), 0, 0);
          r.set(name + '3', lerp(r.rot[r.id[name + '3'] * 3], -0.9, a), 0, 0);
          r.set(name + '4', lerp(r.rot[r.id[name + '4'] * 3], -0.3, a), 0, 0);
        }
      }
    }
    r.solve();
    return r;
  }
  wings(dt, s) {
    const r = this.rig, air = s.air, u = sm(this.open), v = s.speed;
    // flap rate and amplitude: hard when slow or climbing, gliding with occasional beats at speed
    const effort = air ? Math.max(s.flapRate || 0, sm(1 - v / 25), sm(s.climb / 6)) : (s.crouch || 0) * 0.6;
    const glide = air ? 1 - effort : 0;
    this.flap += dt * 2 * Math.PI * lerp(1.3, 2.1, effort) * (air || s.crouch > 0.5 ? 1 : 0.3);
    const beat = glide > 0.6 ? sm(Math.sin(this.t * 0.9) * 4 - 2.5) : 1;   // occasional beats when gliding
    const A = (0.25 + 0.75 * effort) * u * beat * (air ? 1 : 0.5 * (s.crouch || 0));
    const f = Math.sin(this.flap), f2 = Math.sin(this.flap - 0.7), f3 = Math.sin(this.flap - 1.2);
    const fold = 1 - u;
    const dihedral = 0.12 * glide * u;
    for (const [side, sg] of [['L', -1], ['R', 1]]) {
      const n = (k) => 'wing' + side + k;
      r.k[r.id[n(1)]] = r.k[r.id[n(2)]] = r.k[r.id[n(3)]] = lerp(0.48, 1, u);
      // folded: twisted so the feathers hang down the flank, swept back along it; spread: flapping
      const c = Math.cos(this.flap);
      r.set(n(1), 1.87 * fold + 0.12 * A * c, -sg * 1.5 * fold + sg * 0.15 * A * c, sg * (0.85 * A * f + dihedral - 0.06 * fold));
      r.set(n(2), 0.1 * A * c, sg * 0.15 * A * Math.max(0, c), sg * (0.35 * A * f2 + dihedral * 0.3));
      r.set(n(3), 0.15 * A * c, -sg * 0.3 * A * Math.max(0, Math.cos(this.flap - 0.5)), sg * (0.4 * A * f3 - 0.05 * glide * u));
    }
  }
  fore(name, x, y, z, curl) {
    const r = this.rig, k1 = r.id[name + '1'], kp = r.id.chest;
    mPoint(r.W, k1 * 12, 0, 0, 0, T1);
    mDirInv(r.W, kp * 12, x - T1[0], y - T1[1], z - T1[2], T2);
    ik2(T2[0], T2[1], T2[2], FL1, FL2, -1, IK);
    r.set(name + '1', IK[0], 0, IK[1]);
    r.set(name + '2', IK[2], 0, 0);
    const pp = Math.atan2(-r.W[kp * 12 + 6], r.W[kp * 12 + 5]);
    r.set(name + '3', -(IK[0] + IK[2]) - pp + 0.9 * curl, 0, -IK[1]);
  }
  // horse hind leg: the cannon stays near upright (swinging back on the lift), so the hock target is above the hoof,
  // offset along the body by the cannon's pitch; thigh and gaskin reach it by IK (the stifle points forward)
  hind(name, x, y, z, lift, gal, head) {
    const r = this.rig, k1 = r.id[name + '1'], kp = r.id.body;
    const pp = Math.atan2(-r.W[kp * 12 + 6], r.W[kp * 12 + 5]);
    const ca = -0.12 - (0.6 + 0.5 * gal) * lift, bz = HCAN * Math.sin(ca);
    const hx = x - Math.sin(head) * bz, hy = y + HHOOF + HCAN * Math.cos(ca), hz = z + Math.cos(head) * bz;
    mPoint(r.W, k1 * 12, 0, 0, 0, T1);
    mDirInv(r.W, kp * 12, hx - T1[0], hy - T1[1], hz - T1[2], T2);
    ik2(T2[0], T2[1], T2[2], HL1, HL2, 1, IK);
    r.set(name + '1', IK[0], 0, IK[1]);
    r.set(name + '2', IK[2], 0, 0);
    r.set(name + '3', ca - (IK[0] + IK[2]) - pp, 0, -IK[1]);
    r.set(name + '4', 0.5 * lift - ca, 0, 0);
  }
}
