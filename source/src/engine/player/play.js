// ============================================================================
// Playing as the traveller (WORLD-46): ties the ground controller, the hippogriff mount, the follow camera, the
// two skinned figures and their animation together, and owns the per-frame probe points (traveller 5, mount 5,
// camera 1). Keys are read by the region entry and passed in; this module decides what they do:
//   on foot: move, run; R whistle; E mount (within reach of the hippogriff on the ground)
//   riding:  move, Shift gallop; Space take off; E dismount (on the ground)
//   flying:  W forward (Shift sprint), A/D turn, mouse steers and pitches the path, Space climb, C descend,
//            touch the ground slowly to land
// ============================================================================
import { Player } from './player.js';
import { Mount, MOUNT } from './mount.js';
import { Follow } from './camera.js';
import { createFigures } from '../agents/figures.js';
import { buildTraveller, TravellerAnim } from '../agents/traveller.js';
import { buildHippogriff, HippogriffAnim, SEAT } from '../agents/hippogriff.js';
import { mPoint } from '../agents/rig.js';

const P3 = new Float64Array(3);
export class Play {
  constructor(region, looks) {
    this.player = new Player(region); this.mount = new Mount(region); this.follow = new Follow();
    this.trav = buildTraveller(looks.traveller); this.hipp = buildHippogriff(looks.hippogriff);
    this.ta = new TravellerAnim(this.trav.rig); this.ha = new HippogriffAnim(this.hipp.rig);
    this.riding = false; this.hop = 0; this.from = new Float64Array(3); this.seat = new Float64Array(12);
    this.show = [1, 1]; this.jump = false; this.prompt = ''; this.figs = null;
    this.PTS = new Array(11);
    this.TS = { x: 0, y: 0, z: 0, head: 0, speed: 0, state: 'walk', wl: 0, sx: 0, sz: 0, seat: null, gait: 0, air: 0, hop: 1, from: this.from };
    this.HS = { x: 0, y: 0, z: 0, head: 0, speed: 0, air: 0, climb: 0, flapRate: 0, crouch: 0, land: 0, sx: 0, sz: 0 };
    this.audio = null;
  }
  // the renderer system: figures drawn in the opaque pass and the two near shadow cascades
  system(G, frameBGL, fmt) {
    this.figs = createFigures(G, frameBGL, [this.trav, this.hipp], fmt);
    return {
      ready: () => this.figs.ready(),
      frame: (F) => { this.figs.update(this.show, F.R, this.jump); this.jump = false; },
      shadow: (p, k, cbg) => this.figs.shadow(p, k, cbg),
      opaque: (p) => this.figs.draw(p),
    };
  }
  points(cam) {
    const a = this.player.points(), b = this.mount.points(), c = this.follow.point(cam), P = this.PTS;
    for (let k = 0; k < 5; k++) { P[k] = a[k]; P[5 + k] = b[k]; }
    P[10] = c[0];
    return P;
  }
  onProbe(r) { this.player.onProbe(r, 0); this.mount.onProbe(r, 60); this.follow.onProbe(r, 120); }
  // put everything down at a spot (viewpoints): the traveller there, the hippogriff a few metres to the side
  place(x, z, head, ground) {
    this.riding = false; this.hop = 0;
    this.player.place(x, z, head, ground);
    this.mount.place(x + Math.cos(head) * 3.5 - Math.sin(head) * 1.5, z + Math.sin(head) * 3.5 + Math.cos(head) * 1.5, head - 0.6, ground);
    this.mount.ai = null;
    this.follow.yaw = head; this.follow.init = false; this.jump = true;
  }
  near() { const m = this.mount; return !this.riding && m.onGround && !m.ai && Math.hypot(m.x - this.player.x, m.z - this.player.z) < MOUNT.reach; }
  // E
  use() {
    const m = this.mount, p = this.player;
    if (this.riding) {
      if (m.air || m.takeoff > 0) return;
      // step down on the left side, facing the way the mount faces
      const h = m.head;
      p.place(m.x - Math.cos(h) * 1.4, m.z - Math.sin(h) * 1.4, h, m.y);
      this.riding = false; m.g.sp = 0;
      return;
    }
    if (this.near()) {
      this.riding = true; this.hop = 0; m.ai = null; m.g.sp = 0;
      this.from[0] = p.x; this.from[1] = p.feet; this.from[2] = p.z;
    }
  }
  // R: the whistle
  whistle(cam) {
    whistleSound(this);
    if (this.riding) return;
    const p = this.player, h = p.head, fx = Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
    this.mount.call(p.x + Math.cos(h) * 3 - Math.sin(h) * 1, p.z + Math.sin(h) * 3 + Math.cos(h) * 1, p.feet, fx, fz);
  }
  // per frame. inp: { fw, rt, run, up (Space - C), jump (Space pressed this frame) }; ceil: highest flight (m)
  step(dt, inp, cam, ceil) {
    const p = this.player, m = this.mount, f = this.follow;
    let tx, ty, tz, dist;
    if (this.riding) {
      m.update(dt, { fw: inp.fw, rt: inp.rt, up: inp.up, run: inp.run, yaw: f.yaw, pitch: f.pitch, jump: inp.jump }, ceil);
      p.x = m.x; p.z = m.z; p.feet = m.air ? m.y : m.g.feet; p.depth = m.air ? 0 : m.g.depth; p.head = m.head;
      this.hop = Math.min(1, this.hop + dt / 0.35);
    } else {
      p.update(dt, inp.fw, inp.rt, 0, inp.run, f.yaw);
      m.aiStep(dt, ceil);
    }
    // the hippogriff's pose (its rig is solved here, so the seat is known for the rider)
    const H = this.HS, g = m.g;
    H.x = m.x; H.y = m.air ? m.y : g.feet; H.z = m.z; H.head = m.head; H.speed = m.speed; H.air = m.air ? 1 : 0;
    H.climb = m.climb; H.flapRate = m.air ? m.effort : 0; H.crouch = m.crouch; H.land = m.air ? m.land : 0; H.sx = g.sx; H.sz = g.sz;
    this.ha.update(dt, H);
    const hr = this.hipp.rig, hb = hr.id.body * 12;
    hr.carry('body', SEAT[0], SEAT[1], SEAT[2], P3);
    // the rider's root: the body's rotation, placed so the pelvis (rest height 0.98) sits on the seat
    const S = this.seat;
    for (let i = 0; i < 12; i++) S[i] = hr.W[hb + i];
    S[3] = P3[0] - S[1] * 0.98; S[7] = P3[1] - S[5] * 0.98; S[11] = P3[2] - S[9] * 0.98;
    // the traveller
    const T = this.TS;
    T.x = p.x; T.y = p.feet; T.z = p.z; T.head = p.head; T.speed = p.speed; T.state = p.state; T.wl = p.wl; T.sx = p.sx; T.sz = p.sz;
    T.seat = this.riding ? S : null; T.gait = Math.min(1, m.speed / MOUNT.gallop); T.air = m.air ? 1 : 0; T.hop = this.hop;
    this.ta.update(dt, T);
    // camera: behind the traveller's head, or the rider; farther when riding and flying
    if (this.riding) { mPoint(S, 0, 0, 1.7, 0, P3); tx = P3[0]; ty = P3[1] + 0.3; tz = P3[2]; dist = m.air ? 12 + Math.min(10, m.sp * 0.05) : 7.5; }
    else { tx = p.x; ty = p.state === 'swim' ? p.wl + 0.25 : p.feet + 1.6; tz = p.z; dist = 4.4; }
    f.update(dt, tx, ty, tz, dist, cam, this.jump);
    // what E (and Space) would do now
    this.prompt = this.riding ? (m.air ? (m.y - m.floor() < 6 ? 'Slow down and touch the ground to land' : '') : m.takeoff > 0 ? '' : 'E  dismount    Space  take off')
      : this.near() ? 'E  mount the hippogriff' : m.ai ? 'Your hippogriff is coming' : '';
    return this;
  }
}

// ---------------------------------------------------------------- the whistle (Web Audio, synthesized)
function whistleSound(o) {
  try {
    const ac = o.audio || (o.audio = new AudioContext());
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime, out = ac.createGain();
    out.gain.value = 0.18; out.connect(ac.destination);
    // two rising notes, a breathy edge from band-passed noise
    for (const [t0, f0, f1, d] of [[0, 1500, 2300, 0.22], [0.3, 1700, 2700, 0.38]]) {
      const os = ac.createOscillator(), g = ac.createGain();
      os.type = 'sine'; os.frequency.setValueAtTime(f0, t + t0); os.frequency.exponentialRampToValueAtTime(f1, t + t0 + d * 0.7);
      g.gain.setValueAtTime(0, t + t0); g.gain.linearRampToValueAtTime(1, t + t0 + 0.03); g.gain.setValueAtTime(1, t + t0 + d - 0.06); g.gain.linearRampToValueAtTime(0, t + t0 + d);
      os.connect(g); g.connect(out); os.start(t + t0); os.stop(t + t0 + d + 0.02);
    }
    const n = ac.createBuffer(1, ac.sampleRate * 0.8, ac.sampleRate), ch = n.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * 0.15;
    const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), ng = ac.createGain();
    src.buffer = n; bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 3; ng.gain.setValueAtTime(0.0, t); ng.gain.linearRampToValueAtTime(0.5, t + 0.05); ng.gain.linearRampToValueAtTime(0, t + 0.7);
    src.connect(bp); bp.connect(ng); ng.connect(out); src.start(t);
  } catch { /* no audio: the whistle still works */ }
}
