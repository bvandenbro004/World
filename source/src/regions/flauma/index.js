// ============================================================================
// Flauma: the wild lowland and its farm islands (WORLD-14). Region entry: wires the engine to Flauma's control
// map, generators, plants, machines, animals, weather and viewpoints; owns the frame loop, the controls, the menu
// and the benchmark route. Build: `npm run build -- flauma` -> flauma.html (ADR 0001).
// ============================================================================
import { initGPU, BU, SS } from '../../engine/core/gpu.js';
import { W_HASH, h2u, u2f } from '../../engine/core/hash.js';
import { QL, LV, LEVEL_NAMES, setLevel, loading } from '../../engine/quality/quality.js';
import { createRenderer } from '../../engine/render/renderer.js';
import { SKIP_BITS } from '../../engine/render/common.js';
import { createCover } from '../../engine/scatter/cover.js';
import { createTrees } from '../../engine/scatter/trees.js';
import { createMachines } from '../../engine/settlements/machines.js';
import { createAnimals } from '../../engine/agents/quadruped.js';
import { createProbe, PROBE_MAX } from '../../engine/player/player.js';
import { Play } from '../../engine/player/play.js';
import { createBench, resultLine } from '../../engine/dev/bench.js';
import { placeIslands, controlBuffer, PH1, GW1 } from './controlmap.js';
import { flaumaMap } from './mapdata.js';
import { createMap } from '../../engine/ui/map.js';
import { keyIs } from '../../engine/ui/keys.js';
import { W_GEN, W_TREES } from './lowland.js';
import { W_SURF, W_COVER } from './surf.js';
import { SPECIES, SP } from './flora.js';
import { W_MACH, machineMeshes, PUMP } from './machines.js';
import { PLANS, OX, HORSE, TRAVELLER, HIPPOGRIFF } from './fauna.js';
import { CLIMATE } from './climate.js';
import { VIEWS, ARCH_CLOSE, ROUTE, PH1_THETA0, DRIVE_OMEGA } from './viewpoints.js';

const $ = (id) => document.getElementById(id), body = document.body, canvas = $('c'), hud = $('i');
const qs = new URLSearchParams(location.search);
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const FIXED_DT = +qs.get('fixedDt') || 0, ROUTE_SPEED = +qs.get('routeSpeed') || 1;
const SKIP = (qs.get('skip') || '').split(',').filter(Boolean).reduce((b, k) => b | (SKIP_BITS[k] || 0), 0);
const say = (t) => { $('s').textContent = t; return new Promise((r) => setTimeout(r, 0)); };
function fail(msg) { body.className = 'l e'; $('s').textContent = msg; loading(false); throw new Error(msg); }
addEventListener('error', (e) => { if (body.classList.contains('l')) fail('Something went wrong while loading: ' + e.message); });

loading(true);
const T0 = performance.now();
await say('Starting the graphics device…');
const G = await initGPU(canvas, fail);
G.device.lost.then((i) => { if (i.reason !== 'destroyed') fail('The graphics device was lost: ' + i.message); });
const tDevice = performance.now() - T0;
await say('Laying out the lowland…');

// ---------------------------------------------------------------- control map (items 1-5) as a storage buffer
const isl = placeIslands(), ctl = controlBuffer(isl.cells);
const ctlBuf = G.mkBuf(ctl.data.byteLength, BU.STORAGE, ctl.data);
const genBGL = G.device.createBindGroupLayout({ entries: [{ binding: 0, visibility: SS.COMPUTE, buffer: { type: 'read-only-storage' } }] });
const genBG = G.device.createBindGroup({ layout: genBGL, entries: [{ binding: 0, resource: { buffer: ctlBuf } }] });

// ---------------------------------------------------------------- machines (item 36, K6)
// kinds: 0 PH1 (with paddock), 1 pump-house, 2 Goblin wheel. Heading: the arch (or the wheel's flow) direction.
const hseed = (s, k) => u2f(h2u(Math.floor(s) | 0, k));
const MACHS = [
  { kind: 0, x: PH1.x, z: PH1.z, head: PH1.arch * D2R, th0: PH1_THETA0, w: DRIVE_OMEGA, wph: 0, plan: OX, work: true, seed: 11 },
  // GW1 on its north-south tidal creek, turning on the ebb; its shed and screw on the far side from VP5
  { kind: 2, x: GW1.x, z: GW1.z, head: Math.PI, th0: 0, w: 0, wph: 0.35, plan: -1, work: false, seed: 12 },
  ...isl.machines.map((m) => {
    const pump = m.kind === 1;
    return { kind: m.kind, x: m.x, z: m.z, head: (m.head + (pump ? 0 : 90)) * D2R, th0: hseed(m.seed, 1) * TAU, w: pump && !m.silent ? DRIVE_OMEGA : 0,
      wph: pump ? 0 : 0.28 + 0.12 * hseed(m.seed, 2), plan: pump ? (hseed(m.seed, 3) < 0.6 ? OX : HORSE) : -1, work: pump && !m.silent, seed: m.seed };
  }),
];
for (const m of MACHS) { m.y = null; m.ax = new Float64Array(4); }
// PH1's resting pair in the paddock against the lean-to (the generator's flat stamp at PH1 + 12.5 m towards 25 deg)
const PAD = [PH1.x + Math.sin(25 * D2R) * 12.5, PH1.z - Math.cos(25 * D2R) * 12.5];
const RESTING = [{ dx: -1.9, dz: 0.8, head: 200 * D2R, plan: OX, seed: 31 }, { dx: 1.7, dz: -1.1, head: 255 * D2R, plan: OX, seed: 32 }];

// ---------------------------------------------------------------- poplar lines (item 29): F1's lane from V1, F2's lane
function poplars(x0, z0, dx, dz, n, step, bend, seed) {
  const l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, out = [];
  for (let k = 0; k < n; k++) {
    const r = (j) => u2f(h2u(seed * 97 + k, j)), t = k / (n - 1);
    const a = (k - (n - 1) / 2) * step + (r(1) - 0.5) * 3, o = bend * Math.sin(Math.PI * t) + (r(2) - 0.5) * 1.2;
    out.push({ x: x0 + ux * a - uz * o, y: 0, z: z0 + uz * a + ux * o, h: 20 + 10 * r(3), sp: SP.poplar, hash: r(4), flags: 0 });
  }
  return out;
}
const V1 = [-1500, 21300];
const POPLARS = [
  ...poplars(V1[0] - 180 - 130, V1[1] + 6, -1, 0.034, 30, 9, 7, 1),
  ...poplars(-8900, 13400, 0.743, -0.669, 24, 10, -9, 2),
];

// ---------------------------------------------------------------- the region as the engine sees it
const region = {
  W_GEN: W_GEN(W_HASH + ctl.head), W_TREES, W_SURF, W_COVER, W_MACH, SPECIES, PLANS, genBGL, genBG,
  MACHINE_MESHES: machineMeshes(),
  // soft colliders near (x, z): tower walls with the arch open, the shaft, the animals, the wheels
  colliders(x, z) {
    COLL.length = 0;
    for (const m of MACHS) {
      if (Math.abs(m.x - x) > 30 || Math.abs(m.z - z) > 30) continue;
      if (m.kind === 2) { COLL.push([m.x, m.z, 2.8]); continue; }
      COLL.push([m.x, m.z, (PUMP.apo + PUMP.inner) / 2, (PUMP.apo - PUMP.inner) / 2 + 0.3, m.head, Math.atan(PUMP.archW / 2 / PUMP.inner)], [m.x, m.z, 0.45]);
      if (m.work) COLL.push([m.ax[0], m.ax[1], 0.9], [m.ax[2], m.ax[3], 0.9]);
    }
    if (Math.hypot(PAD[0] - x, PAD[1] - z) < 30) for (const a of RESTING) COLL.push([PAD[0] + a.dx, PAD[1] + a.dz, 0.9]);
    return COLL;
  },
};
const COLL = [];

// ---------------------------------------------------------------- probe, player, systems
const probe = createProbe(G, region);
// the traveller, the hippogriff and the follow camera (WORLD-46)
const play = new Play(region, { traveller: TRAVELLER, hippogriff: HIPPOGRIFF }), player = play.player, follow = play.follow;
const probeQ = [];
let probeSlot = null;
let cover, trees, mach, anim;
let clock = VIEWS[0].clock * 3600, jumping = false;
const machOut = [], animOut = [];
const MPOOL = MACHS.map(() => ({ kind: 0, lod: 0, x: 0, y: -1e4, z: 0, head: 0, th: 0, ph: 0, wth: 0, wph: 0 }));
const APOOL = Array.from({ length: 64 }, () => ({ plan: 0, lod: 0, x: 0, y: 0, z: 0, head: 0, phase: 0, pose: 0, seed: 0, px: 0, pz: 0, phead: 0, pphase: 0 }));
// animal i of a working pump-house: its shoulders at the yoke on the 3 m circle (K6), facing along the tangent
function harness(m, a, out, k) {
  const r = 3, ca = Math.cos(a), sa = Math.sin(a), lx = r * ca, lz = -r * sa, cH = Math.cos(m.head), sH = Math.sin(m.head);
  out[k] = m.x + cH * lx - sH * lz; out[k + 1] = m.z + sH * lx + cH * lz; out[k + 2] = m.head - a;
}
const HA = new Float64Array(6);
function machFrame(F, MB) {
  const wx = F.world[0], wz = F.world[2], Rx = F.R[0], Rz = F.R[1], dt = F.dt;
  machOut.length = 0; animOut.length = 0; let nI = 0;
  const offM = F.skip & SKIP_BITS.machines, offA = F.skip & SKIP_BITS.animals;
  MACHS.forEach((m, k) => {
    const d = Math.hypot(m.x - wx, m.z - wz);
    const th = m.th0 + m.w * clock, ph = m.wph * clock;
    if (d < 8000 && !offM) {
      const o = MPOOL[k];
      o.kind = m.kind; o.lod = d <= QL.machFull ? 0 : 1; o.x = m.x - Rx; o.z = m.z - Rz; o.head = m.head; o.th = th; o.ph = ph; o.wth = m.w; o.wph = m.wph;
      machOut.push(o);
    }
    // inside test (K6): the octagon's inner faces lie at apothem 4.2 m, its battered outer face stays beyond 4.37 m up
    // to the cornice, so the dark volume is the octagon to apothem 4.3 m, from the floor to the cornice
    if (m.kind !== 2 && d < 400 && m.y != null && nI < 16) {
      const o = 4 + nI++ * 8; MB[o] = m.x - Rx; MB[o + 1] = m.z - Rz; MB[o + 2] = PUMP.inner + 0.1; MB[o + 3] = m.y + PUMP.cornice;
      MB[o + 4] = 8; MB[o + 5] = m.head;
    }
    if (!m.work) return;
    const P = PLANS[m.plan], back = (0.3 * P.L) / 3;
    for (let i = 0; i < 2; i++) {
      const a = th + i * Math.PI - back, ap = a - m.w * dt;
      harness(m, a, HA, 0); harness(m, ap, HA, 3);
      m.ax[i * 2] = HA[0]; m.ax[i * 2 + 1] = HA[1];
      if (d > QL.animSimple || offA || animOut.length >= 64) continue;
      const o = APOOL[animOut.length];
      o.plan = m.plan; o.lod = d <= QL.animFull ? 0 : 1; o.x = HA[0] - Rx; o.y = 0; o.z = HA[1] - Rz; o.head = HA[2];
      o.phase = (3 * (th + i * Math.PI)) / P.stride + i * 0.5; o.pose = 0; o.seed = hseed(m.seed, 10 + i);
      o.px = HA[3] - Rx; o.pz = HA[4] - Rz; o.phead = HA[5]; o.pphase = o.phase - (3 * m.w * dt) / P.stride;
      animOut.push(o);
    }
  });
  const dp = Math.hypot(PAD[0] - wx, PAD[1] - wz);
  if (dp <= QL.animSimple && !offA) for (const a of RESTING) {
    const o = APOOL[animOut.length];
    o.plan = a.plan; o.lod = dp <= QL.animFull ? 0 : 1; o.x = o.px = PAD[0] + a.dx - Rx; o.z = o.pz = PAD[1] + a.dz - Rz; o.y = 0;
    o.head = o.phead = a.head; o.phase = o.pphase = 0; o.pose = 1; o.seed = u2f(h2u(a.seed, 5));
    animOut.push(o);
  }
  MB[0] = nI;
  mach.set(machOut); anim.set(animOut);
}
const sk = (F, bit) => F.skip & bit;
let streamBudget = 6;
const R = createRenderer(G, canvas, region, {
  player: () => [player.x, player.feet, player.z, player.depth],
  onGpu: (g, tag) => bench.onGpu(g, tag),
  systems(frameBGL, fmt) {
    cover = createCover(G, frameBGL, region, fmt);
    trees = createTrees(G, frameBGL, region, fmt);
    mach = createMachines(G, frameBGL, region, fmt);
    anim = createAnimals(G, frameBGL, region, fmt);
    return [
      { // probes: viewpoint snapping first, else the player's feet
        ready: () => probe.ready(),
        frame() { if (!probe.busy) { const q = probeQ.shift(); if (q) probe.ask(q.pts, q.cb); else probe.ask(play.points(cam), onPlayProbe); } },
        scatter(c) { probeSlot = probe.encode(c); },
        encoderEnd(e) { if (probeSlot) probe.copy(e, probeSlot); },
        after() { if (probeSlot) { probe.read(probeSlot); probeSlot = null; } },
      },
      { ready: () => cover.ready(),
        scatter(c, F) { if (!sk(F, SKIP_BITS.cover)) cover.scatter(c, F.world[0], F.world[2], F.bg); },
        opaque(p, F) { if (!sk(F, SKIP_BITS.cover)) cover.draw(p); } },
      { ready: () => trees.ready(),
        stream(c, F) { trees.stream(c, F.world[0], F.world[2], jumping ? 32 : play.mount.air && play.mount.sp > 40 ? 2 * streamBudget : streamBudget); },
        scatter(c, F) { if (!sk(F, SKIP_BITS.trees)) trees.cull(c, F.cam, F.R, F.UB, F.planesOff); },
        shadow(p, k, cbg, F) { if (!sk(F, SKIP_BITS.trees)) trees.shadow(p, k, cbg); },
        opaque(p, F) { if (!sk(F, SKIP_BITS.trees)) trees.draw(p); } },
      { ready: () => Promise.all([mach.ready(), anim.ready()]),
        frame: machFrame,
        shadow(p, k, cbg) { mach.shadow(p, k, cbg); anim.shadow(p, k, cbg); },
        opaque(p) { mach.draw(p); anim.draw(p); } },
      play.system(G, frameBGL, fmt),
    ];
  },
});
R.setSkip(SKIP);
const cam = R.cam;
const onPlayProbe = (r) => play.onProbe(r);
// ground under the machines and the poplars, once
probeQ.push({ pts: [...MACHS.map((m) => [m.x, m.z, 0]), ...POPLARS.map((t) => [t.x, t.z, 0])].slice(0, PROBE_MAX), cb(r) {
  MACHS.forEach((m, k) => (m.y = r[k * 12]));
  POPLARS.forEach((t, k) => (t.y = r[(MACHS.length + k) * 12] - 0.5));
  trees.setStatic(POPLARS);
} });

// ---------------------------------------------------------------- weather and viewpoints
let ceiling = 1e9;   // the hippogriff stays under a low cloud deck
function climateOf(v) {
  const w = CLIMATE[v.weather];
  ceiling = w.cloudBase < 3000 ? w.cloudBase - 80 : 1e9;
  return { ...w, sunAz: v.sun[0], sunAlt: v.sun[1], windFrom: v.wind[0], windSpeed: v.wind[1] };
}
const frameWaiters = [];
const nextFrames = (n = 1) => new Promise((r) => frameWaiters.push([n, r]));
function probeOnce(pts) { return new Promise((r) => probeQ.push({ pts, cb: r })); }
// snap (K3.11): nearest point of the kind within 300 m, first on a fine grid within 60 m
const SNAP_N = 45;
function snapTest(kind, r, n, i, j, st, v = {}) {
  const at = (ii, jj, c) => r[((jj * n) + ii) * 12 + c];
  const h = at(i, j, 0), wl = at(i, j, 1), mat = at(i, j, 2), sh = at(i, j, 3), wt = at(i, j, 6), tr = at(i, j, 10);
  const around = (rad, f) => { for (let b = -rad; b <= rad; b++) for (let a = -rad; a <= rad; a++) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue; if (f(ii, jj)) return true; } return false; };
  const crown = (rad) => !around(rad, (ii, jj) => at(ii, jj, 0) > h + 0.08);
  if (kind === 'dike') return (mat === 6 || mat === 7) && wl < h && crown(2);
  if (kind === 'ridge') return mat === 18 && wl < h && crown(2);
  // a meadow or hay field with nothing tall within 8 m (the greybox found a tall crop can block the view)
  const tall = (ii, jj) => { const m = at(ii, jj, 2); return m === 1 || m === 2 || m === 3 || m === 9 || m === 17 || m === 8 || m === 12 || at(ii, jj, 4) > 0.6 || at(ii, jj, 1) > at(ii, jj, 0); };   // and no ditch or its bank at the feet
  if (kind === 'field') {
    if (!((mat === 0 || mat === 5) && wl < h && tr >= 6 && sh !== 1 && !around(Math.ceil(8 / st), tall))) return false;
    if (!v.crops) return true;
    // VP2: stand in meadow or hay with at least two crops (grain, ripe grain, flax) in the fields within 70 m
    if (at(i, j, 4) > 0.55) return false;
    const seen = new Set(); const rad = Math.ceil(70 / st);
    around(rad, (ii, jj) => { const m = at(ii, jj, 2); if (m === 1 || m === 2 || m === 3) seen.add(m); return false; });
    return seen.size >= 2;
  }
  if (kind === 'river') { const dep = wl - h; // >= 9 m from reeds and any other vegetated bank (bare mud and sand bars may be near)
    const veg = (ii, jj) => { const m = at(ii, jj, 2); return m === 9 || at(ii, jj, 3) >= 2 || (at(ii, jj, 1) <= at(ii, jj, 0) && m !== 8 && m !== 22); };
    return wt === 3 && dep >= 0.4 && dep <= 0.6 && tr >= 6 && !around(Math.ceil(9 / st), veg); }
  return false;
}
async function snap(v) {
  for (const half of [60, 300]) {
    const n = SNAP_N, st = (2 * half) / (n - 1), pts = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pts.push([v.x - half + i * st, v.z - half + j * st, v.snap === 'field' || v.snap === 'river' ? 1 : 0]);
    const r = await probeOnce(pts);
    let best = null, bd = 1e9;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const p = pts[j * n + i], d = Math.hypot(p[0] - v.x, p[1] - v.z);
      // ring [x, z, r0, r1]: the spec's distance to a landmark holds after the snap (VP2: PH1 at about 150 m)
      if (v.ring) { const dr = Math.hypot(p[0] - v.ring[0], p[1] - v.ring[1]); if (dr < v.ring[2] || dr > v.ring[3]) continue; }
      if (d < bd && snapTest(v.snap, r, n, i, j, st, v)) { bd = d; best = p; }
    }
    if (best) return best;
  }
  return [v.x, v.z];
}
let pending = 0, fadeOn = false;
function fade(on) { fadeOn = on; $('fade').style.opacity = on ? 1 : 0; }
async function view(v) {
  jumping = true; fade(true);
  player.fly = false;
  R.setClimate(climateOf(v));
  // third person looks a little down over the traveller's head; the benchmark keeps the first-person view
  play.riding = false;
  player.x = v.x; player.z = v.z; follow.yaw = v.head * D2R; follow.pitch = v.pitch * D2R - (bench.running ? 0 : 0.12);
  if (v.snap) { const p = await snap(v); player.x = p[0]; player.z = p[1]; }
  if (v.aim) follow.yaw = Math.atan2(v.aim[0] - player.x, -(v.aim[1] - player.z)) + v.aim[2] * D2R;
  // stand: wait for a fresh probe at the new spot, then put the feet there directly
  player.fresh = false;
  for (let k = 0; k < 120 && !player.fresh; k++) await nextFrames(1);
  player.update(0, 0, 0, 0, false, follow.yaw);
  player.feet = player.state === 'swim' ? player.wl - 1.45 : player.ground;
  play.place(player.x, player.z, follow.yaw, player.feet);
  for (let k = 0; k < 900 && (pending > 0 || trees.pending() > 0); k++) await nextFrames(1);
  clock = v.clock * 3600;
  R.resetHistory();
  await nextFrames(2);
  jumping = false; fade(false);
}

// ---------------------------------------------------------------- benchmark legs (section G)
const routeAt = (pts, s) => {
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= L || k === pts.length - 1) { const t = Math.min(1, s / L); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], -(b[1] - a[1]))]; }
    s -= L;
  }
};
const lenOf = (pts) => pts.slice(1).reduce((s, b, k) => s + Math.hypot(b[0] - pts[k][0], b[1] - pts[k][1]), 0);
let flyAlt = 40, flyGround = null;
const legs = ROUTE.map((L) => {
  if (L.view != null) return { name: L.name, dur: L.hold / ROUTE_SPEED, warm: 1.5, enter: () => view(VIEWS[L.view]), drive() {} };
  return {
    name: L.name, dur: lenOf(L.pts) / L.speed / ROUTE_SPEED, warm: 1.5,
    async enter() {
      // the light and weather of the viewpoint named by `weather`
      const w = VIEWS[L.weather ?? 0]; R.setClimate(climateOf(w)); clock = w.clock * 3600;
      const p = routeAt(L.pts, 0); player.x = p[0]; player.z = p[1]; player.fly = true; flyAlt = L.alt; flyGround = null; cam.yaw = p[2]; cam.pitch = -8 * D2R;
      jumping = true; for (let k = 0; k < 600 && (pending > 0 || trees.pending() > 0 || flyGround == null); k++) await nextFrames(1); jumping = false;
      R.resetHistory();
    },
    drive(t) { const p = routeAt(L.pts, t * L.speed * ROUTE_SPEED); player.x = p[0]; player.z = p[1]; cam.yaw = p[2]; cam.pitch = -8 * D2R; },
  };
});
const bench = createBench({ legs, renderer: R, npass: R.PASSES.length });
async function startBench() {
  document.exitPointerLock?.();
  if (!qs.has('nofs')) try { document.documentElement.requestFullscreen?.()?.catch?.(() => 0); } catch {}
  ui('bench');
  R.gov.out = 1; R.setScale(QL.scaleMax); R.sizeTargets();
  const r = await bench.start();
  player.fly = false;
  const ua = navigator.userAgent, info = G.adapter.info || {};
  const [W, H, VW, VH] = R.size;
  const { line, verdict } = resultLine(r, {
    title: 'WORLD-14 flauma v1', level: LEVEL_NAMES[LV] || 'High', screen: `${W}x${H} (dpr ${devicePixelRatio})`, internal: `${QL.scaleMax} ${VW}x${VH}`,
    mem: Math.round(G.bytes / 1048576), load: loadText, hasTS: R.hasTS, passes: R.PASSES,
    browser: /Chrome\//.test(ua) ? 'Chrome ' + ua.match(/Chrome\/(\d+)/)[1] : /Safari\//.test(ua) ? 'Safari ' + ((ua.match(/Version\/([\d.]+)/) || [])[1] || '?') : ua.slice(0, 60),
    gpu: [info.vendor, info.architecture, info.description].filter(Boolean).join(' ') || 'unknown GPU', platform: navigator.platform,
  });
  $('rv').textContent = verdict; $('rv').className = /^PASS$/.test(verdict) ? 'ok' : /^PASS/.test(verdict) ? 'meh' : 'bad';
  $('rt').value = line; console.log(line); window.__w.result = line;
  document.exitFullscreen?.().catch?.(() => 0);
  ui('result');
}

// ---------------------------------------------------------------- frame loop and controls
let last = 0, mode = 'load', showHud = !!qs.has('hud'), mdx = 0, mdy = 0, jumpKey = false, promptText = '';
const keys = new Set(), touch = { mx: 0, my: 0, lx: 0, ly: 0, look: null, move: null };
let hudT = 0, hudN = 0, hudMax = 0;
let paused = false, ticks = 0, lastErr = '', inFlight = 0;
const done = () => inFlight--;
function frame(now) {
  requestAnimationFrame(frame);
  ticks++;
  // paused, or the map covers the world: draw nothing (the map gets the frame)
  if (paused || mode === 'map') { last = 0; return; }
  // never more than two frames queued on the GPU (a slow GPU would otherwise pile up seconds of latency)
  if (inFlight >= 2) return;
  try { step(now); } catch (e) { if (String(e) !== lastErr) { lastErr = String(e); console.error(e); } }
  // count frames for the waiters (viewpoint jumps) even when a step threw, so `jumping` can never stay stuck
  for (let k = frameWaiters.length - 1; k >= 0; k--) if (--frameWaiters[k][0] <= 0) { frameWaiters[k][1](); frameWaiters.splice(k, 1); }
}
function step(now) {
  const t0 = performance.now();
  const dtr = last ? now - last : 16.7; last = now;
  const dt = FIXED_DT || Math.min(dtr / 1000, 0.1);
  R.step(dt);
  if (!jumping) clock += dt;
  if (bench.running) bench.step(dt);
  let fw = 0, rt = 0, up = 0, run = false;
  if (mode === 'walk' && !jumping) {
    follow.look(mdx * 0.0022 + touch.lx * 0.004, mdy * 0.0022 + touch.ly * 0.004); mdx = mdy = touch.lx = touch.ly = 0;
    fw = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - touch.my;
    rt = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + touch.mx;
    // free flight (dev): Q/E down/up; on the hippogriff: Space climb, C descend
    up = player.fly ? (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0) : (keys.has('Space') ? 1 : 0) - (keys.has('KeyC') ? 1 : 0);
    run = keys.has('ShiftLeft') || keys.has('ShiftRight');
    if (player.fly && player.flyY < player.ground + 1) player.flyY = player.ground + 1;
  }
  if (player.fly && bench.running) {
    // benchmark flight: a fixed height above the (smoothed) ground under the camera
    if (player.fresh) { flyGround = flyGround == null ? player.ground : flyGround + (player.ground - flyGround) * Math.min(1, dt * 2); player.fresh = false; }
    cam.x = player.x; cam.z = player.z; cam.y = (flyGround ?? 0) + flyAlt;
  } else if (bench.running || player.fly) {
    // first person: the benchmark's viewpoints and the free flight
    cam.yaw = follow.yaw; cam.pitch = follow.pitch;
    const eye = player.update(dt, fw, rt, up, run, cam.yaw);
    cam.x = player.x; cam.z = player.z; cam.y = eye;
  } else {
    play.step(dt, { fw, rt, run, up, jump: jumpKey }, cam, ceiling);
  }
  jumpKey = false;
  play.show[0] = !bench.running && !player.fly ? 1 : 0; play.show[1] = !bench.running ? 1 : 0;
  const pt = mode === 'walk' && !jumping ? play.prompt : '';
  if (pt !== promptText) { promptText = pt; $('pr').textContent = pt; $('pr').style.opacity = pt ? 1 : 0; }
  if (mode !== 'bench' && !FIXED_DT && R.gov.step(dtr, R.GPU[0], R.gpuSeq)) R.sizeTargets();
  if (mode !== 'bench') R.setScale(R.gov.scale);
  R.sizeTargets();
  const res = R.render(jumping || mode === 'load' ? 2e6 : 160000);
  pending = res.pending;
  inFlight++; G.Q.onSubmittedWorkDone().then(done, done);
  const js = performance.now() - t0;
  bench.frame(dtr, js);
  if (mode === 'bench') { const t = bench.progress; if (t !== $('bp').textContent) $('bp').textContent = t; }
  if (showHud) {
    hudN++; hudT += dtr; hudMax = Math.max(hudMax, dtr);
    if (hudT > 500) {
      const g = R.GPU, [W, H, VW, VH] = R.size;
      hud.textContent = `${(hudN * 1000 / hudT).toFixed(0)} fps  worst ${hudMax.toFixed(1)} ms  GPU ${R.hasTS ? g[0].toFixed(2) + ' ms' : 'n/a'}  JS ${js.toFixed(2)} ms\n`
        + (R.hasTS ? R.PASSES.map((p, k) => `${p} ${g[k + 1].toFixed(2)}`).join('  ') + '\n' : '')
        + `${W}x${H} -> ${VW}x${VH} (${(R.scale * 100).toFixed(0)}%)  ${LEVEL_NAMES[LV]}  mem ${(G.bytes / 1048576).toFixed(0)} MB  streaming ${pending}/${trees.pending()}\n`
        + `x ${cam.x.toFixed(0)} z ${cam.z.toFixed(0)} y ${cam.y.toFixed(1)}  heading ${(((cam.yaw / D2R) % 360 + 360) % 360).toFixed(0)}  ${player.fly ? 'free flight' : play.riding ? (play.mount.air ? 'flying' : 'riding') : player.state} depth ${player.depth.toFixed(2)} mat ${player.mat}  speed ${(play.riding ? play.mount.speed : player.speed).toFixed(1)} m/s${play.mount.air ? '  height ' + (play.mount.y - play.mount.floor()).toFixed(0) + ' m' : ''}`;
      hudT = hudN = hudMax = 0;
    }
  }
}
// pointer lock: in an iframe it can be refused (sandbox, or within a second of the player leaving it with Esc)
const lock = () => { try { canvas.requestPointerLock?.()?.catch?.(() => 0); } catch {} };
// the map (M): drawn from the control map, built the first time it is opened. Opens in every play state (walking,
// riding, flying, free flight, during a viewpoint jump: the world simply waits while the map covers it)
let map = null;
function openMap() {
  try { map ||= createMap(flaumaMap(isl)); } catch (e) { console.error(e); return; }
  keys.clear(); ui('map');
  map.show(player.x, player.z, player.head, play.riding ? null : [play.mount.x, play.mount.z]);
}
function closeMap(relock) { map.hide(); ui('walk'); if (relock) lock(); }
addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.repeat) return;
  if (keyIs(e, 'h')) { showHud = !showHud; hud.textContent = ''; }
  if (mode === 'map' && (keyIs(e, 'm') || e.code === 'Escape')) { e.stopImmediatePropagation(); closeMap(e.code !== 'Escape'); return; }
  if (mode === 'walk' && keyIs(e, 'm')) { openMap(); return; }
  if (mode !== 'walk' || jumping) return;
  if (/^Digit[1-6]$/.test(e.code)) view(VIEWS[e.code.charCodeAt(5) - 49]);
  if (DEV && e.code === 'Digit7') view(ARCH_CLOSE);
  if (keyIs(e, 'f')) {
    // free flight (dev): leaves the hippogriff where it is (in the air it lands by itself)
    if (play.riding) { play.riding = false; play.mount.ai = null; }
    player.fly = !player.fly; player.flyY = cam.y;
    if (player.fly) { follow.yaw = cam.yaw; follow.pitch = cam.pitch; } else follow.init = false;
  }
  if (!player.fly) {
    if (keyIs(e, 'e')) play.use();
    if (keyIs(e, 'r')) play.whistle(cam);
    if (e.code === 'Space') jumpKey = true;
  }
  if (keyIs(e, 'b')) startBench();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('keydown', (e) => { if (mode === 'walk' && (e.code === 'Space' || e.code === 'Tab')) e.preventDefault(); });
addEventListener('wheel', (e) => { if (mode === 'walk') follow.wheel(e.deltaY); }, { passive: true });
addEventListener('blur', () => keys.clear());
addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) { mdx += e.movementX; mdy += e.movementY; } });
canvas.addEventListener('click', () => { if (mode === 'walk') lock(); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mode === 'walk' && !matchMedia('(pointer:coarse)').matches) ui('menu'); });
addEventListener('keydown', (e) => { if (e.code === 'Escape' && mode === 'walk') ui('menu'); });
// touch: left half moves (a virtual stick), right half looks
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch' || mode !== 'walk') return;
  const s = { id: e.pointerId, x: e.clientX, y: e.clientY };
  if (e.clientX < innerWidth / 2) touch.move = s; else touch.look = s;
});
canvas.addEventListener('pointermove', (e) => {
  if (touch.move?.id === e.pointerId) { touch.mx = Math.max(-1, Math.min(1, (e.clientX - touch.move.x) / 60)); touch.my = Math.max(-1, Math.min(1, (e.clientY - touch.move.y) / 60)); }
  if (touch.look?.id === e.pointerId) { touch.lx += e.clientX - touch.look.x; touch.ly += e.clientY - touch.look.y; touch.look.x = e.clientX; touch.look.y = e.clientY; }
});
const tEnd = (e) => { if (touch.move?.id === e.pointerId) { touch.move = null; touch.mx = touch.my = 0; } if (touch.look?.id === e.pointerId) touch.look = null; };
canvas.addEventListener('pointerup', tEnd); canvas.addEventListener('pointercancel', tEnd);

// ---------------------------------------------------------------- menu
function ui(m) {
  mode = m;
  body.className = m === 'walk' ? 'g' : m === 'bench' ? 'g b' : m;
  if (m !== 'walk') document.exitPointerLock?.();
}
// the controls, shown once (the first time the player walks in), for a few seconds
let ctlShown = false;
const walkIn = () => {
  ui('walk'); lock();
  if (!ctlShown) { ctlShown = true; $('ctl').style.opacity = 1; setTimeout(() => ($('ctl').style.opacity = 0), 9000); }
};
$('go').onclick = startBench; $('again').onclick = startBench;
$('walk').onclick = walkIn; $('walk2').onclick = walkIn;
$('copy').onclick = async () => {
  const t = $('rt'); t.select();
  try { await navigator.clipboard.writeText(t.value); } catch { document.execCommand('copy'); }
  $('copy').textContent = 'Copied'; setTimeout(() => ($('copy').textContent = 'Copy result'), 1500);
};
LEVEL_NAMES.forEach((n, k) => {
  const b = document.createElement('button'); b.textContent = n; b.className = k === LV ? 'on' : '';
  b.onclick = () => { if (k !== LV) setLevel(k); };
  $('lv').append(b);
});

// headless and dev hooks
window.__w = {
  result: '', ready: false,
  frames: () => R.frameNo, ticks: () => ticks,
  view: (n) => view(typeof n === 'number' ? (n === 7 ? ARCH_CLOSE : VIEWS[n - 1]) : n),
  // set the world clock (s) without moving: for the drive's full-turn sequence
  at: (t) => { clock = t; R.resetHistory(); },
  get clock() { return clock; },
  probe: (pts) => probeOnce(pts).then((r) => Array.from(r)),
  hud: (on) => { showHud = on; if (!on) hud.textContent = ''; },
  bench: startBench,
  // headless capture: render n more frames, then hold the picture
  hold: async (n = 1) => { paused = false; await nextFrames(n); paused = true; await G.Q.onSubmittedWorkDone(); },
  run: () => { paused = false; },
  state: () => ({ ph1y: MACHS[0].y, x: player.x, z: player.z, y: cam.y, ground: player.ground, wl: player.wl, mat: player.mat, kind: player.kind, depth: player.depth, pending, trees: trees.pending(),
    riding: play.riding, mount: { x: play.mount.x, y: play.mount.y, z: play.mount.z, air: play.mount.air, speed: play.mount.speed, ai: !!play.mount.ai }, speed: player.speed, prompt: play.prompt }),
  play, keys,
};

// ---------------------------------------------------------------- load
await say('Building the land and compiling the graphics programs…');
const v0 = VIEWS[(+qs.get('view') || 1) - 1] || VIEWS[0];
R.setClimate(climateOf(v0));
cam.x = player.x = v0.x; cam.z = player.z = v0.z; cam.y = 3; cam.yaw = follow.yaw = v0.head * D2R; cam.pitch = follow.pitch = v0.pitch * D2R;
const split = await R.ready();
await say('Taking a first look…');
requestAnimationFrame(frame);
const tReady = performance.now();
await view(v0);
await G.Q.onSubmittedWorkDone();
const tLoad = performance.now() - T0, tFirst = performance.now() - tReady;
const loadText = `${(tLoad / 1000).toFixed(1)} s (device ${(tDevice / 1000).toFixed(2)}, pipelines ${(split.pipes / 1000).toFixed(2)}, generation ${(split.gen / 1000).toFixed(2)} in parallel, first frame ${(tFirst / 1000).toFixed(2)})`;
loading(false);
$('st').textContent = `${isl.list.length} farm islands, ${MACHS.length} pump-houses and wheels · loaded in ${(tLoad / 1000).toFixed(1)} s` + (R.hasTS ? '' : ' · no GPU timer in this browser: use Chrome for the test');
window.__w.ready = true; window.__w.load = loadText;
if (qs.has('view')) ui('walk');
else if (qs.has('bench')) startBench();
else ui('menu');
