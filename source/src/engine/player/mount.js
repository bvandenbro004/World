// ============================================================================
// The hippogriff as a mount (WORLD-46): on the ground it moves with the shared ground controller (turns, then
// runs along its heading: trot 5 m/s, Shift gallop 14 m/s); in the air it flies: forward speed from W (45 m/s,
// Shift sprint 150 m/s near the ground rising with height to 600 m/s at 2 km: proposed amendment to ADR 0004),
// heading toward the camera's direction, climb and dive from the camera pitch and Space / C. It lands when it
// touches ground slowly enough; never in water deeper than it wades. Unridden, it answers the whistle: walks to
// the traveller when near, otherwise flies in (from out of sight when far) and lands beside them.
// Positions: x, z (m), y = the level of its feet (ground when walking, altitude when flying).
// ============================================================================
import { Player } from './player.js';

export const MOUNT = { trot: 5, gallop: 14, cruise: 45, sprint: 150, sprintHigh: 600, highAt: 2000, ceiling: 2200, reach: 4.5 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Mount {
  constructor(region) {
    this.g = new Player(region, { walk: MOUNT.trot, run: MOUNT.gallop, pad: 0.9, steer: 'heading', turn: 3.2, accel: 1.6, maxDepth: 1.1, swim: 1e9 });
    this.air = false; this.x = 0; this.y = 0; this.z = 0; this.head = 0; this.sp = 0; this.vy = 0; this.climb = 0;
    this.crouch = 0; this.takeoff = 0; this.land = 0; this.ai = null; this.effort = 0;
    this.groundY = 0; this.water = -1e4; this.fresh = false;
  }
  get speed() { return this.air ? this.sp : this.g.speed; }
  get onGround() { return !this.air && this.takeoff <= 0; }
  place(x, z, head, y) { this.air = false; this.g.place(x, z, head, y); this.x = x; this.z = z; this.y = y ?? this.groundY; this.head = head; this.sp = this.vy = 0; this.takeoff = 0; this.crouch = 0; this.land = 0; }
  points() { this.g.x = this.x; this.g.z = this.z; return this.g.points(); }
  onProbe(r, o) { this.g.onProbe(r, o); this.groundY = this.g.ground; this.water = this.g.wl; this.fresh = true; }
  // floor in the air: ground, or the water surface (it will not land in water it cannot wade)
  floor() { return this.water - this.groundY > 1.1 ? this.water + 0.6 : this.groundY; }
  startFlight(vy) { this.air = true; this.vy = vy; this.sp = this.g.speed; this.y = Math.max(this.y, this.groundY); this.land = 0; }
  // ridden or AI step. inp: { fw, rt, up (Space +1, C -1), run, yaw, pitch, jump (take off pressed) }
  update(dt, inp, ceilingAbs) {
    if (!this.air) {
      // crouch, then leap into the air
      if (inp.jump && this.takeoff <= 0) this.takeoff = 0.3;
      if (this.takeoff > 0) {
        this.takeoff -= dt; this.crouch = Math.min(1, this.crouch + dt * 6);
        if (this.takeoff <= 0) { this.crouch = 0; this.startFlight(7); }
      } else this.crouch = Math.max(0, this.crouch - dt * 4);
      if (!this.air) {
        this.g.update(dt, this.takeoff > 0 ? 0 : inp.fw, this.takeoff > 0 ? 0 : inp.rt, 0, inp.run, inp.yaw);
        this.x = this.g.x; this.z = this.g.z; this.head = this.g.head; this.y = this.g.feet;
        return;
      }
    }
    // ---- flight
    const fl = this.floor(), agl = this.y - fl;
    const sprint = agl < 300 ? MOUNT.sprint : Math.min(MOUNT.sprintHigh, MOUNT.sprint + ((agl - 300) / (MOUNT.highAt - 300)) * (MOUNT.sprintHigh - MOUNT.sprint));
    const target = inp.fw > 0 ? inp.fw * (inp.run ? sprint : MOUNT.cruise) : 0;
    this.sp += (target - this.sp) * Math.min(1, dt * (target > this.sp ? (inp.run ? 0.7 : 0.9) : inp.fw < 0 ? 1.5 : 0.6));
    if (inp.fw > 0.05 || Math.abs(inp.rt) > 0.05) {
      const want = inp.yaw + Math.atan2(inp.rt, Math.max(0, inp.fw));
      let d = want - this.head; d = Math.atan2(Math.sin(d), Math.cos(d));
      const rate = 2.6 / (1 + this.sp * 0.015);
      this.head += clamp(d, -rate * dt, rate * dt);
    }
    // fly where you look: the camera's pitch (level at the default follow pitch) tilts the path
    // (level at the follow camera's default pitch, with a small dead zone so level flight is easy to hold)
    const pr = inp.pitch + 0.18, path = inp.fw > 0 ? clamp(Math.sign(pr) * Math.max(0, Math.abs(pr) - 0.06), -0.8, 0.6) : 0;
    const vyT = inp.up * (inp.up > 0 ? 9 : 14 + Math.max(0, agl) * 0.06) + this.sp * Math.sin(path);   // C: faster down from high up
    this.vy += (vyT - this.vy) * Math.min(1, dt * 2.5);
    this.effort = clamp(Math.max(inp.up > 0 ? 1 : 0, 1 - this.sp / 20, this.vy / 6), 0, 1);
    this.x += Math.sin(this.head) * this.sp * dt; this.z -= Math.cos(this.head) * this.sp * dt;
    this.y += this.vy * dt;
    const ceil = Math.min(fl + MOUNT.ceiling, ceilingAbs ?? 1e9);
    if (this.y > ceil) { this.y = ceil; this.vy = Math.min(this.vy, 0); }
    // landing: legs reach down near the ground; touch down when slow enough, otherwise skim
    this.land += ((agl < 5 && this.vy < 0.5 ? 1 : 0) - this.land) * Math.min(1, dt * 4);
    if (this.y <= fl) {
      this.y = fl;
      if (this.vy < 0.5 && this.sp < 25 && fl === this.groundY) this.touchDown();
      else this.vy = Math.max(this.vy, 0);
    }
    this.climb = this.vy;
  }
  touchDown() {
    this.air = false; this.land = 0; this.vy = 0;
    this.g.place(this.x, this.z, this.head, this.groundY); this.g.sp = Math.min(this.sp, MOUNT.gallop);
    this.y = this.groundY;
  }
  // ---- unridden: the whistle. Target: beside the traveller (tx, tz); fx, fz: the camera's forward
  call(tx, tz, ty, fx, fz) {
    const d = Math.hypot(this.x - tx, this.z - tz);
    if (d > 400) {
      // from out of sight: in over the traveller's shoulder, 250 m off and 70 m up
      const a = Math.atan2(fx, -fz) + 0.6;
      this.x = tx + Math.sin(a) * 250; this.z = tz - Math.cos(a) * 250; this.y = ty + 70; this.head = a + Math.PI;
      this.air = true; this.sp = 30; this.vy = 0; this.takeoff = 0; this.fresh = false;
    } else if (d > 50 && !this.air) this.takeoff = 0.3;
    this.ai = { tx, tz };
  }
  // AI step toward the call target; returns true when arrived (then it idles, facing face)
  aiStep(dt, ceilingAbs) {
    const a = this.ai;
    if (!a) {
      if (this.air) { this.update(dt, { fw: 0, rt: 0, up: -1, run: false, yaw: this.head, pitch: 0 }, ceilingAbs); }
      else this.update(dt, { fw: 0, rt: 0, up: 0, run: false, yaw: this.head, pitch: 0 });
      return;
    }
    const dx = a.tx - this.x, dz = a.tz - this.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, -dz);
    if (!this.air) {
      if (this.takeoff > 0) { this.update(dt, { fw: 0, rt: 0, up: 0, run: false, yaw: want }); return; }
      if (d < 1.2) { this.ai = null; this.update(dt, { fw: 0, rt: 0, up: 0, run: false, yaw: this.head }); return; }
      // walk (trot when farther); slow down on arrival
      const f = clamp(d / 6, 0.25, 1);
      this.update(dt, { fw: f, rt: 0, up: 0, run: false, yaw: want });
      return;
    }
    // in the air: head for the spot, glide down a slope of about 1:4, flare and land
    const fl = this.floor(), agl = this.y - fl;
    let dh = want - this.head; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    this.head += clamp(dh, -2 * dt, 2 * dt);
    const spT = d < 3 ? 0 : Math.min(32, d * 0.5) * Math.max(0.2, Math.cos(dh));
    this.sp += (spT - this.sp) * Math.min(1, dt * 1.2);
    const aglT = clamp(d * 0.25, 0, 70) - 1, vyT = clamp((aglT - agl) * 1.2, -10, 8);   // aims 1 m under the floor near the spot, so it touches down
    this.vy += (vyT - this.vy) * Math.min(1, dt * 2.5);
    this.effort = clamp(Math.max(1 - this.sp / 20, this.vy / 6), 0, 1);
    this.x += Math.sin(this.head) * this.sp * dt; this.z -= Math.cos(this.head) * this.sp * dt; this.y += this.vy * dt;
    this.land += ((agl < 5 && this.vy < 0.5 ? 1 : 0) - this.land) * Math.min(1, dt * 4);
    if (this.y <= fl) {
      this.y = fl;
      if (fl === this.groundY && this.sp < 25) this.touchDown(); else this.vy = Math.max(0, this.vy);
    }
    this.climb = this.vy;
  }
}
