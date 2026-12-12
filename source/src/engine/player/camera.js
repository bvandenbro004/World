// ============================================================================
// Third-person follow camera (WORLD-46): orbits a target point (the traveller's head, the rider, the hippogriff
// in flight) at yaw / pitch from the mouse, at a distance by mode times the wheel zoom; the target is smoothed so
// small steps do not shake the picture; kept above the ground and the water under the camera (one probe point).
// Writes the renderer's camera (x, y, z, yaw, pitch).
// ============================================================================
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Follow {
  constructor() {
    this.yaw = 0; this.pitch = -0.18; this.zoom = 1; this.d = 4.5; this.tx = 0; this.ty = 0; this.tz = 0; this.init = false;
    this.ground = -1e4; this.water = -1e4; this.pts = [[0, 0, 0]];
  }
  look(dx, dy) { this.yaw += dx; this.pitch = clamp(this.pitch - dy, -1.35, 0.9); }
  wheel(dy) { this.zoom = clamp(this.zoom * Math.exp(dy * 0.0012), 0.45, 4); }
  point(cam) { this.pts[0][0] = cam.x; this.pts[0][1] = cam.z; return this.pts; }
  onProbe(r, o) { this.ground = r[o]; this.water = r[o + 1]; }
  // target (tx, ty, tz), distance for the mode; snap: no smoothing (after a jump)
  update(dt, tx, ty, tz, dist, cam, snap) {
    if (snap || !this.init || Math.hypot(tx - this.tx, tz - this.tz) > 60) { this.tx = tx; this.ty = ty; this.tz = tz; this.d = dist * this.zoom; this.init = true; }
    const k = Math.min(1, dt * 14), kd = Math.min(1, dt * 3);
    this.tx += (tx - this.tx) * k; this.ty += (ty - this.ty) * Math.min(1, dt * 8); this.tz += (tz - this.tz) * k;
    // at speed the target is not lagged: the camera would fall behind a galloping or flying mount
    const lag = Math.hypot(tx - this.tx, tz - this.tz);
    if (lag > 0.6) { this.tx = tx - ((tx - this.tx) * 0.6) / lag; this.tz = tz - ((tz - this.tz) * 0.6) / lag; }
    if (Math.abs(ty - this.ty) > 1.5) this.ty = ty - Math.sign(ty - this.ty) * 1.5;
    this.d += (dist * this.zoom - this.d) * kd;
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), fx = Math.sin(this.yaw) * cp, fz = -Math.cos(this.yaw) * cp;
    let cx = this.tx - fx * this.d, cy = this.ty - sp * this.d, cz = this.tz - fz * this.d;
    const floor = Math.max(this.ground, this.water) + 0.45;
    const yaw = this.yaw;
    let pitch = this.pitch;
    if (cy < floor) {
      cy = floor;
      pitch = Math.atan2(this.ty - cy, Math.hypot(this.tx - cx, this.tz - cz));
    }
    cam.x = cx; cam.y = cy; cam.z = cz; cam.yaw = yaw; cam.pitch = pitch;
  }
}
