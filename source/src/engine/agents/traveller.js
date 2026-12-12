// ============================================================================
// The player's traveller (WORLD-46): a hooded, cloaked human built at load with the mesh kit, skinned to an
// 18-bone rig, and animated procedurally each frame: walk and run with foot targets planted on the ground and
// two-bone IK (the stance foot moves back exactly as fast as the body moves forward, so feet never slide), wading,
// swimming (breaststroke, treading water), riding astride the hippogriff, idling. Colours come from the region.
// ============================================================================
import { Mesh, hexc } from '../core/mesh.js';
import { Rig, bind, bindW, chainW, ik2, mPoint, mDirInv, mEuler } from './rig.js';

const HIP = 0.93, THIGH = 0.43, SHIN = 0.42, ANKLE = 0.08, PELV = 0.98;
export const TRAVELLER_BONES = [
  ['pelvis', null, [0, PELV, 0]], ['spine', 'pelvis', [0, 1.12, 0]], ['chest', 'spine', [0, 1.3, 0]], ['neck', 'chest', [0, 1.52, 0]], ['head', 'neck', [0, 1.6, 0]],
  ['armL', 'chest', [-0.19, 1.46, 0]], ['foreL', 'armL', [-0.2, 1.17, 0]], ['handL', 'foreL', [-0.21, 0.92, 0]],
  ['armR', 'chest', [0.19, 1.46, 0]], ['foreR', 'armR', [0.2, 1.17, 0]], ['handR', 'foreR', [0.21, 0.92, 0]],
  ['thighL', 'pelvis', [-0.1, HIP, 0]], ['shinL', 'thighL', [-0.1, HIP - THIGH, 0]], ['footL', 'shinL', [-0.1, ANKLE, 0]],
  ['thighR', 'pelvis', [0.1, HIP, 0]], ['shinR', 'thighR', [0.1, HIP - THIGH, 0]], ['footR', 'shinR', [0.1, ANKLE, 0]],
  ['cloakB', 'pelvis', [0, 1.05, 0.12]],
];

// look: { cloak, tunic, trousers, boots, belt, skin, hair, pack, roll, strap } (hex)
export function buildTraveller(look) {
  const rig = new Rig(TRAVELLER_BONES), B = rig.id, m = new Mesh(), C = {};
  for (const k in look) C[k] = hexc(look[k]);
  const jit = (c, x, y, z, a = 0.06) => { const n = Math.sin(x * 37.1 + y * 23.7) * Math.cos(z * 31.3 + y * 17.9); return c.map((v) => v * (1 - a + a * n)); };
  const H = (b) => { const k = B[b] * 3; return [B[b], rig.head[k], rig.head[k + 1], rig.head[k + 2]]; };
  let s;
  // legs: trousers, boots and feet, chain-weighted with the pelvis at the top
  for (const side of ['L', 'R']) {
    const x = side === 'L' ? -0.1 : 0.1;
    const leg = chainW([H('pelvis'), H('thigh' + side), H('shin' + side), H('foot' + side)], [0, x, 0, -0.12], 0.06);
    s = m.nv;
    m.tube([x, HIP + 0.04, 0], [x, HIP - THIGH, 0], 0.078, 0.056, 9, C.trousers, { rings: 4 });
    m.tube([x, HIP - THIGH + 0.02, 0], [x, 0.3, 0.005], 0.056, 0.045, 9, C.trousers, { rings: 3 });
    m.tube([x, 0.34, 0.005], [x, 0.07, 0], 0.052, 0.047, 9, C.boots, { rings: 3, cap: false });
    bindW(m, s, leg);
    s = m.nv;
    m.box([x - 0.045, 0, -0.17], [x + 0.045, 0.085, 0.06], C.boots);
    m.ellipsoid([x, 0.045, -0.15], [0.045, 0.04, 0.05], 0, C.boots);
    bind(m, s, B['foot' + side]);
  }
  // torso: tunic, belt
  const torso = chainW([H('pelvis'), H('spine'), H('chest'), H('neck')], [0, 0, 1.6, 0], 0.08);
  s = m.nv;
  m.ellipsoid([0, 1.02, 0], [0.155, 0.12, 0.105], 1, C.tunic);
  m.ellipsoid([0, 1.17, 0], [0.15, 0.14, 0.1], 1, C.tunic);
  m.ellipsoid([0, 1.34, 0.005], [0.175, 0.17, 0.11], 2, C.tunic, { colAt: (n) => jit(C.tunic, n[0], n[1], n[2]) });
  m.tube([0, 1.0, 0], [0, 1.06, 0], 0.16, 0.155, 12, C.belt, { rings: 2 });
  m.box([-0.03, 0.99, -0.17], [0.03, 1.07, -0.15], C.strap);
  m.tube([0, 1.5, 0], [0, 1.62, 0], 0.05, 0.045, 8, C.skin, { rings: 2 });
  bindW(m, s, torso);
  // arms: sleeves and hands
  for (const side of ['L', 'R']) {
    const sg = side === 'L' ? -1 : 1, arm = chainW([H('chest'), H('arm' + side), H('fore' + side), H('hand' + side)], [0, sg * 0.21, 0.78, 0], 0.05);
    s = m.nv;
    m.ellipsoid([sg * 0.17, 1.44, 0], [0.075, 0.07, 0.07], 1, C.tunic);
    m.tube([sg * 0.19, 1.46, 0], [sg * 0.2, 1.17, 0], 0.056, 0.047, 8, C.tunic, { rings: 3 });
    m.tube([sg * 0.2, 1.18, 0], [sg * 0.21, 0.94, 0], 0.048, 0.038, 8, C.tunic, { rings: 3 });
    bindW(m, s, arm);
    s = m.nv;
    m.ellipsoid([sg * 0.212, 0.87, -0.005], [0.03, 0.06, 0.042], 1, C.skin);
    m.ellipsoid([sg * 0.19, 0.89, -0.03], [0.015, 0.035, 0.015], 0, C.skin);
    bind(m, s, B['hand' + side]);
  }
  // head: face in the shadow of the hood
  s = m.nv;
  m.ellipsoid([0, 1.7, 0], [0.085, 0.108, 0.098], 2, C.skin);
  m.ellipsoid([0, 1.68, -0.098], [0.016, 0.024, 0.022], 0, C.skin);
  for (const x of [-0.034, 0.034]) m.ellipsoid([x, 1.715, -0.083], [0.012, 0.007, 0.006], 0, [0.08, 0.07, 0.06]);
  m.ellipsoid([0, 1.63, -0.07], [0.06, 0.04, 0.04], 1, C.hair);   // short beard
  // the hood: open in front, with a soft point at the back
  m.lathe(0, 0.0, 1.53, 1.88, (t) => {
    const r = t < 0.55 ? 0.125 + 0.05 * Math.sin((t / 0.55) * Math.PI * 0.5) : 0.175 * Math.cos(((t - 0.55) / 0.45) * Math.PI * 0.5) + 0.004;
    return [r, r * 0.98, 0.02 + 0.06 * t * t];
  }, 0.95, Math.PI * 2 - 0.95, 6, 14, C.cloak, { colAt: (t, a) => jit(C.cloak, t, a, 1) });
  bindW(m, s, (x, y) => y > 1.6 ? [B.head, B.head, 0] : [B.neck, B.head, 0.5 * Math.max(0, (y - 1.53) / 0.07)]);
  // the mantle over the shoulders (closed)
  s = m.nv;
  m.lathe(0, 0.01, 1.3, 1.56, (t) => [0.3 - 0.17 * t, 0.17 - 0.06 * t, 0.01], 0, Math.PI * 2, 4, 18, C.cloak, { colAt: (t, a) => jit(C.cloak, t, a, 2) });
  bindW(m, s, (x, y) => y > 1.5 ? [B.chest, B.neck, 0.4] : [B.chest, B.chest, 0]);
  // the cloak: from the shoulders to mid-calf, open in front; the back hangs from the hips' cloak bone and the
  // front edges are carried a little by the thighs so the legs do not push through
  s = m.nv;
  m.lathe(0, 0.0, 0.42, 1.42, (t) => { const u = 1 - t; return [0.21 + 0.18 * u * u + 0.04 * u, 0.135 + 0.2 * u * u + 0.03 * u, 0.012 + 0.03 * u]; }, 0.62, Math.PI * 2 - 0.62, 10, 20, C.cloak,
    { colAt: (t, a) => jit(C.cloak, t * 2, a * 3, 3, 0.1).map((v) => v * (0.9 + 0.1 * t)) });
  bindW(m, s, (x, y, z) => {
    if (y > 1.22) return [B.chest, B.spine, 0.5 * Math.max(0, (1.32 - y) / 0.1)];
    if (y > 1.02) return [B.spine, B.pelvis, Math.min(0.5, (1.22 - y) / 0.4)];
    const back = Math.max(0, Math.min(1, z / 0.22 + 0.3)), low = Math.max(0, Math.min(1, (1.0 - y) / 0.5));
    if (back > 0.5) return [B.cloakB, B.pelvis, 0.5 * (1 - (back - 0.5) * 2)];
    return [B.pelvis, x < 0 ? B.thighL : B.thighR, Math.min(0.5, 0.75 * Math.min(1, Math.abs(x) / 0.3) * low * (1 - back))];
  });
  // the pack on the back with a rolled blanket on top, and its straps
  s = m.nv;
  m.box([-0.15, 1.08, 0.13], [0.15, 1.42, 0.29], C.pack);
  m.box([-0.13, 1.12, 0.285], [0.13, 1.28, 0.32], C.pack.map((v) => v * 0.85));
  m.tube([-0.2, 1.47, 0.21], [0.2, 1.47, 0.21], 0.065, 0.065, 10, C.roll, { cap: true });
  m.tube([0.2, 1.47, 0.21], [-0.2, 1.47, 0.21], 0.065, 0.065, 10, C.roll, { cap: true });
  for (const x of [-0.1, 0.1]) { m.box([x - 0.02, 1.15, -0.125], [x + 0.02, 1.48, -0.105], C.strap); m.box([x - 0.02, 1.42, -0.12], [x + 0.02, 1.5, 0.15], C.strap); }
  bind(m, s, B.chest);
  return { mesh: m, rig };
}

// ---------------------------------------------------------------- animation
const T1 = new Float64Array(3), T2 = new Float64Array(3), IK = new Float64Array(3);
// per side: sign, gait phase offset, bone indices (filled in the constructor)
const SIDES = [{ s: 'L', sg: -1, off: 0 }, { s: 'R', sg: 1, off: 0.5 }];
const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
export class TravellerAnim {
  constructor(rig) {
    this.sides = SIDES.map((d) => ({ ...d, ...Object.fromEntries(['arm', 'fore', 'hand', 'thigh', 'shin', 'foot'].map((n) => [n, rig.id[n + d.s]])) }));
    this.rig = rig; this.phase = 0; this.idle = 1; this.t = 0; this.swimT = 0; this.ride = 0; this.lean = 0; this.prevHead = null;
  }
  // s: { x, y (ground or seat), z, head (rad), speed (m/s), state 'walk' | 'wade' | 'swim', wl, sx, sz (ground slope),
  //      seat: Float64Array(12) or null (riding: the seat frame), gait 0..1 (mount: 0 walk .. 1 gallop), air 0..1 }
  update(dt, s) {
    const r = this.rig, v = s.speed;
    this.t += dt;
    // turn rate (lean into turns)
    if (this.prevHead == null) this.prevHead = s.head;
    let dh = s.head - this.prevHead; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.prevHead = s.head;
    this.lean += ((dt > 0 ? dh / dt : 0) * Math.min(v, 6) * 0.04 - this.lean) * Math.min(1, dt * 6);
    this.ride += ((s.seat ? 1 : 0) - this.ride) * Math.min(1, dt * 8);
    r.rest();
    if (s.seat && this.ride > 0.02) return this.riding(dt, s);
    const swim = s.state === 'swim', wade = s.state === 'wade' ? 1 : 0;
    this.idle += ((v < 0.15 ? 1 : 0) - this.idle) * Math.min(1, dt * 5);
    const cy = Math.cos(s.head), sy = Math.sin(s.head);
    if (swim) return this.swimming(dt, s, cy, sy);
    // gait: cycle length from speed, phase from distance (no sliding), duty factor and lift from walk..run
    // (the stance length C * duty is capped at what the legs reach: a faster cadence instead of a longer step)
    const run = sm((v - 2.4) / 2.2), duty = lerp(0.6, 0.28, run), front = lerp(0.4, 0.33, run);
    const C = Math.min(v < 1.6 ? 0.65 + 0.5 * v : 1.45 + 0.45 * (v - 1.6), 0.86 / duty), L = C * duty;
    this.phase = (this.phase + (v * dt) / C) % 1;
    const lift = lerp(0.1, 0.24, run) + 0.12 * wade, p = this.phase, idle = this.idle, heel = lerp(0.6, 0.8, run);
    // body: lowest at double support when walking, at mid-stance when running
    const bob = lerp(0.03, 0.05, run) * (1 - idle);
    const pel = -0.04 - bob * Math.cos(4 * Math.PI * (p - 0.14 * run)) - 0.08 * run * (1 - idle) - 0.04 * wade;
    const lean = -(0.04 + 0.22 * run) * (1 - idle) - 0.05 * wade;
    const twist = 0.12 * (1 - idle) * Math.sin(2 * Math.PI * p) * lerp(1, 0.6, run);
    // the root frame sits on the ground; the pelvis bone's rest height puts the pelvis at ground + PELV + pel
    mEuler(r.root, 0, 0, -s.head, 0, s.x, s.y + pel, s.z);
    r.set('pelvis', lean * 0.5 + 0.015 * Math.sin(this.t * 1.7) * idle, twist, this.lean * 0.5);
    r.set('spine', lean * 0.3, -twist * 0.5, 0);
    r.set('chest', lean * 0.2 + 0.02 * Math.sin(this.t * 1.6) * idle, -twist * 0.6, -this.lean * 0.3);
    r.set('neck', -lean * 0.5, 0, 0);
    r.set('head', -lean * 0.4 + 0.05, 0.25 * Math.sin(this.t * 0.37) * Math.sin(this.t * 0.11) * idle, 0);
    // the cloak's back trails with speed
    r.set('cloakB', -(0.1 * Math.min(v, 6) / 6 + 0.35 * run) * (1 - idle) - 0.04 * Math.sin(this.t * 2.3) * Math.min(1, v), 0, 0);
    // arms swing against the legs; bent at the elbow, more when running; raised a little when wading
    const sw = (0.35 + 0.35 * run) * (1 - idle);
    for (const S of this.sides) {
      const sg = S.sg, ph = 2 * Math.PI * (p + S.off + 0.5);
      r.set(S.arm, sw * Math.cos(ph) + 0.05 + 0.15 * run, 0, sg * (0.06 + 0.3 * wade + 0.05 * run));
      r.set(S.fore, 0.2 + 1.2 * run + 0.15 * Math.max(0, Math.cos(ph)) + 0.4 * wade, 0, 0);
      r.set(S.hand, 0.1, 0, 0);
    }
    r.solve();
    // feet (body frame: x right, z back). Stance: the ground contact moves back exactly as fast as the body moves
    // forward, rolling from heel to toe (the heel lifts over the last part, the ankle rises about the toe); swing:
    // forward with a lift. Then two-bone IK in the pelvis frame.
    for (const S of this.sides) {
      const sg = S.sg, q = (p + S.off) % 1;
      let fz, fy, toe;
      const hEnd = heel, zEnd = L * (1 - front) - 0.17 * (1 - Math.cos(hEnd)), yEnd = 0.17 * Math.sin(hEnd);
      if (q < duty) {
        const u = q / duty, h = heel * sm((u - 0.55) / 0.45);
        fz = -L * front + u * L - 0.17 * (1 - Math.cos(h)); fy = 0.17 * Math.sin(h); toe = 0.2 * (1 - sm(u / 0.12)) - h;
      } else {
        const u = (q - duty) / (1 - duty), e = sm(u);
        fz = zEnd + (-L * front - zEnd) * e; fy = yEnd * (1 - sm(u * 2)) + lift * Math.sin(Math.PI * u); toe = lerp(-hEnd, 0.2, sm(u / 0.7));
      }
      const fx = sg * lerp(0.1, 0.075, run), ix = sg * 0.11, iz = sg * 0.04;   // gait and idle stance
      fz = lerp(fz, iz, idle); fy *= 1 - idle; toe *= 1 - idle;
      // body frame -> world; the ground under the foot from the slope
      const bx = lerp(fx, ix, idle), gx = s.x + cy * bx - sy * fz, gz = s.z + sy * bx + cy * fz;
      const gy = s.y + (s.sx || 0) * (gx - s.x) + (s.sz || 0) * (gz - s.z);
      this.leg(S, gx, gy + fy + ANKLE, gz, toe);
    }
    r.solve();
    return r;
  }
  // two-bone IK of one leg to a world ankle target; foot kept level, plus toe pitch
  leg(S, x, y, z, toe) {
    const r = this.rig, kt = S.thigh, kp = r.id.pelvis;
    mPoint(r.W, kt * 12, 0, 0, 0, T1);           // hip joint in the world
    mDirInv(r.W, kp * 12, x - T1[0], y - T1[1], z - T1[2], T2);
    ik2(T2[0], T2[1], T2[2], THIGH, SHIN, 1, IK);
    r.set(S.thigh, IK[0], 0, IK[1]);
    r.set(S.shin, IK[2], 0, 0);
    // pitch of the pelvis in the world, so the foot stays level
    const pp = Math.atan2(-r.W[kp * 12 + 6], r.W[kp * 12 + 5]);
    r.set(S.foot, -(IK[0] + IK[2]) - pp + toe, 0, -IK[1]);
  }
  swimming(dt, s, cy, sy) {
    const r = this.rig, v = s.speed, mv = Math.min(1, v / 0.6);
    this.swimT += dt * (0.55 + 0.6 * mv);
    const w = 2 * Math.PI * this.swimT, st = Math.sin(w), ct = Math.cos(w);
    // horizontal when moving, upright treading water when still
    const flat = mv;
    mEuler(r.root, 0, 0, -s.head, 0, s.x, s.wl - PELV - lerp(0.47, 0.22, flat), s.z);
    r.set('pelvis', -1.35 * flat + 0.05 * st, 0, 0);
    r.set('spine', 0.1 * flat, 0, 0);
    r.set('chest', 0.12 * flat, 0, 0);
    r.set('neck', 0.55 * flat, 0, 0);
    r.set('head', 0.45 * flat, 0, 0);
    r.set('cloakB', -0.6 * flat, 0, 0);
    for (const S of this.sides) {
      const sg = S.sg;
      // breaststroke: reach forward, sweep out and back, recover; sculling when upright
      const reach = lerp(0.6 + 0.3 * st, 2.3 + 0.7 * ct, flat);
      r.set(S.arm, reach, 0, sg * lerp(0.5 + 0.2 * ct, 0.25 + 0.55 * Math.max(0, -ct), flat));
      r.set(S.fore, lerp(0.9, 0.6 + 0.6 * Math.max(0, st), flat), 0, 0);
      r.set(S.thigh, lerp(0.15 + 0.25 * Math.sin(w + (sg > 0 ? Math.PI : 0)), 0.15 + 0.35 * Math.max(0, st), flat), 0, sg * lerp(0.08, 0.25 + 0.2 * Math.max(0, st), flat));
      r.set(S.shin, lerp(-0.5 - 0.3 * Math.sin(w + 1 + (sg > 0 ? Math.PI : 0)), -0.2 - 1.2 * Math.max(0, Math.sin(w - 0.8)), flat), 0, 0);
      r.set(S.foot, 0.6 * flat, 0, 0);
    }
    r.solve();
    return r;
  }
  riding(dt, s) {
    const r = this.rig, g = s.gait || 0, air = s.air || 0;
    // seat frame: the rider's pelvis sits on it
    for (let i = 0; i < 12; i++) r.root[i] = s.seat[i];
    r.root[7] += 0.02 * g * Math.sin(this.t * 14);
    // mounting: a short hop from where the traveller stood up onto the seat
    const e = sm(s.hop ?? 1);
    if (e < 1 && s.from) { r.root[3] = lerp(s.from[0], r.root[3], e); r.root[7] = lerp(s.from[1], r.root[7], e) + 0.45 * Math.sin(Math.PI * e); r.root[11] = lerp(s.from[2], r.root[11], e); }
    const fwd = 0.12 + 0.25 * g + 0.35 * air;
    r.set('pelvis', -0.1 - fwd * 0.4, 0, 0);
    r.set('spine', -fwd * 0.4, 0, 0);
    r.set('chest', -fwd * 0.3, 0, 0);
    r.set('neck', fwd * 0.6, 0, 0);
    r.set('head', fwd * 0.4, 0.2 * Math.sin(this.t * 0.3) * (1 - g), 0);
    r.set('cloakB', -0.25 - 0.6 * g - 1.0 * air + 0.08 * Math.sin(this.t * 9) * (g + air), 0, 0);
    for (const S of this.sides) {
      const sg = S.sg;
      r.set(S.arm, 0.75 + 0.3 * air, 0, -sg * 0.18);
      r.set(S.fore, 0.55, 0, 0);
      r.set(S.hand, 0.2, 0, 0);
      r.set(S.thigh, 1.05, 0, sg * 0.72);
      r.set(S.shin, -1.2 + 0.25 * air, 0, -sg * 0.1);
      r.set(S.foot, 0.3, 0, 0);
    }
    r.solve();
    return r;
  }
}
