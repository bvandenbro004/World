// ============================================================================
// Player (WORLD-37 subset, items 39-43): walk, wade, swim and mud from a GPU probe of the terrain generator at
// the feet (and four points around for the slope), read back one or two frames late from a small ring of
// buffers; speed by material; trunk collision from the same tree rule the tree pass uses; a soft push back where
// the inland sea gets deeper than 1 m. The same probe, with up to 2048 points, snaps viewpoints (K3.11).
// Probe result per point: (ground, water level, material, shell kind) (veg, edge, water type, base)
//                         (nearest trunk x, z, its distance, 0)
// ============================================================================
import { BU } from '../core/gpu.js';

export const PROBE_MAX = 2048;
const probeCode = (region) => region.W_GEN + region.W_TREES + /*wgsl*/`
struct PI { n: vec4u, p: array<vec4f, 2048> }
@group(0) @binding(0) var<storage, read> pin: PI;
@group(0) @binding(1) var<storage, read_write> pout: array<vec4f>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= pin.n.x) { return; }
  let q = pin.p[id.x];
  let g = gen(q.xy, 0.25);
  var tr = vec4f(0.0, 0.0, 1e4, 0.0);
  if (q.z > 0.5) {
    let c = vec2i(floor(q.xy / TCELL));
    for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
      let t = treeAt(c + vec2i(i, j));
      if (t.a.w > 0.0 && t.b.x != 9.0) { let d = length(t.a.xz - q.xy); if (d < tr.z) { tr = vec4f(t.a.xz, d, t.a.w); } }
    } }
  }
  pout[id.x * 3u] = vec4f(g.h, g.wl, f32(g.mat), f32(g.kind));
  pout[id.x * 3u + 1u] = vec4f(g.veg, g.edge, f32(g.wtype), g.base);
  pout[id.x * 3u + 2u] = tr;
}
`;

export function createProbe(G, region) {
  const { device } = G;
  const inBuf = G.mkBuf(16 + PROBE_MAX * 16, BU.STORAGE), outBuf = G.mkBuf(PROBE_MAX * 48, BU.STORAGE | BU.COPY_SRC);
  const ring = [0, 1, 2].map(() => ({ b: device.createBuffer({ size: PROBE_MAX * 48, usage: BU.MAP_READ | BU.COPY_DST }), busy: false, n: 0, cb: null }));
  const IN = new Float32Array(4 + PROBE_MAX * 4), INu = new Uint32Array(IN.buffer);
  const bgl = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } }, { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }] });
  const pipe = G.compute('probe', G.mod('probe', probeCode(region)), 'main', device.createPipelineLayout({ bindGroupLayouts: [bgl, region.genBGL] }));
  const bg = device.createBindGroup({ layout: bgl, entries: [{ binding: 0, resource: { buffer: inBuf } }, { binding: 1, resource: { buffer: outBuf } }] });
  let P = null, queued = null;
  return {
    async ready() { P = await pipe; },
    // ask for points [[x, z, trunks?], ...]; cb(Float32Array result) when it is back
    ask(pts, cb) { queued = { pts, cb }; },
    get busy() { return !!queued; },
    encode(c, e) {
      if (!queued || !P) return null;
      const slot = ring.find((r) => !r.busy); if (!slot) return null;
      const { pts, cb } = queued; queued = null;
      const n = Math.min(pts.length, PROBE_MAX);
      INu[0] = n; for (let k = 0; k < n; k++) { IN[4 + k * 4] = pts[k][0]; IN[5 + k * 4] = pts[k][1]; IN[6 + k * 4] = pts[k][2] ? 1 : 0; }
      G.Q.writeBuffer(inBuf, 0, IN, 0, 4 + n * 4);
      c.setPipeline(P); c.setBindGroup(0, bg); c.setBindGroup(1, region.genBG); c.dispatchWorkgroups(Math.ceil(n / 64));
      slot.busy = true; slot.n = n; slot.cb = cb;
      return slot;
    },
    copy(e, slot) { e.copyBufferToBuffer(outBuf, 0, slot.b, 0, slot.n * 48); },
    read(slot) { slot.b.mapAsync(GPUMapMode.READ).then(() => { const r = new Float32Array(slot.b.getMappedRange().slice(0, slot.n * 48)); slot.b.unmap(); slot.busy = false; slot.cb(r); }, () => (slot.busy = false)); },
  };
}

// ground movement (items 39-43; WORLD-46): walk, wade, swim and mud from the probe; smoothed velocity; the body
// turns toward where it moves. Options: walk / run speeds, pad (extra collision radius), steer 'free' (move in the
// input direction: a person) or 'heading' (turn, then move along the heading: a mount), turn (rad/s), accel (1/s),
// maxDepth (water it will not enter), swim (depth at which it swims; Infinity: never)
const WALK = 1.6, RUN = 5.5;
export class Player {
  constructor(region, o = {}) {
    this.region = region;
    this.o = { walk: WALK, run: RUN, pad: 0, steer: 'free', turn: 10, accel: 9, maxDepth: 1e9, swim: 1.2, ...o };
    this.x = 0; this.z = 0; this.feet = 0; this.eye = 1.7; this.state = 'walk'; this.depth = 0; this.vy = 0;
    this.ground = 0; this.wl = -1e4; this.mat = 0; this.kind = 0; this.wtype = 0; this.trunk = null; this.gx = 0; this.gz = 0; this.fresh = false;
    this.sx = 0; this.sz = 0;            // ground slope (m/m) from the four points around
    this.vx = 0; this.vz = 0; this.sp = 0; this.speed = 0; this.head = 0;
    this.fly = false; this.flyY = 0;
    this.pts = [[0, 0, 1], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  }
  // probe points for this frame: the feet and four around (reused arrays)
  points() { const x = this.x, z = this.z, P = this.pts; P[0][0] = x; P[0][1] = z; P[1][0] = x + 0.6; P[1][1] = z; P[2][0] = x - 0.6; P[2][1] = z; P[3][0] = x; P[3][1] = z + 0.6; P[4][0] = x; P[4][1] = z - 0.6; return P; }
  onProbe(r, o = 0) {
    this.ground = r[o]; this.wl = r[o + 1]; this.mat = r[o + 2]; this.kind = r[o + 3]; this.wtype = r[o + 6];
    const dep = (k) => Math.max(0, r[o + k * 12 + 1] - r[o + k * 12]);
    this.gx = (dep(1) - dep(2)) / 1.2; this.gz = (dep(3) - dep(4)) / 1.2;
    this.sx = Math.max(-1, Math.min(1, (r[o + 12] - r[o + 24]) / 1.2)); this.sz = Math.max(-1, Math.min(1, (r[o + 36] - r[o + 48]) / 1.2));
    this.trunk = r[o + 10] < 50 ? { x: r[o + 8], z: r[o + 9], d: r[o + 10], h: r[o + 11] } : null;
    this.fresh = true;
  }
  speedFactor() {
    const m = this.mat, d = this.depth;
    if (this.state === 'swim') return 0.8 / WALK;
    let f = 1;
    if (d > 0.2) f = 0.5;
    else if (m === 9 || m === 8 || m === 10) f = 0.6;
    if (this.kind === 4) f = Math.min(f, 0.5); else if (this.kind === 5 || m === 17) f = Math.min(f, 0.7);
    return f;
  }
  // move by input (forward, right in -1..1, run), camera heading yaw (rad); returns eye height
  update(dt, fw, rt, up, run, yaw) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), o = this.o;
    if (this.fly) {
      const sp = run ? 60 : 15;
      this.x += (sy * fw + cy * rt) * sp * dt; this.z += (-cy * fw + sy * rt) * sp * dt; this.flyY = Math.max(this.ground + 1, this.flyY + up * sp * dt);
      this.speed = 0;
      return this.flyY;
    }
    const x0 = this.x, z0 = this.z, mag = Math.min(1, Math.hypot(fw, rt));
    const top = (this.state === 'swim' ? WALK : run ? o.run : o.walk) * this.speedFactor();
    const ka = Math.min(1, dt * o.accel);
    const turnTo = (want, rate) => { let d = want - this.head; d = Math.atan2(Math.sin(d), Math.cos(d)); this.head += Math.max(-rate * dt, Math.min(rate * dt, d)); };
    if (o.steer === 'heading') {
      // a mount: turns toward the input direction (slower at speed), then moves along its heading
      if (mag > 0.05) turnTo(yaw + Math.atan2(rt, fw), o.turn / (1 + this.sp * 0.08));
      this.sp += (mag * top - this.sp) * ka;
      this.vx = Math.sin(this.head) * this.sp; this.vz = -Math.cos(this.head) * this.sp;
    } else {
      const ix = (sy * fw + cy * rt) / (mag || 1) * mag * top, iz = (-cy * fw + sy * rt) / (mag || 1) * mag * top;
      this.vx += (ix - this.vx) * ka; this.vz += (iz - this.vz) * ka;
      const v = Math.hypot(this.vx, this.vz);
      if (v > 0.3) turnTo(Math.atan2(this.vx, -this.vz), o.turn);
    }
    let dx = this.vx * dt, dz = this.vz * dt;
    // deep water: a soft push back toward shallower water (the inland sea beyond 1 m; anywhere past maxDepth)
    const lim = this.wtype === 4 ? 0.9 : o.maxDepth;
    if (this.depth > lim) { const k = Math.min(1, (this.depth - lim) * 3); dx -= this.gx * k * 0.08; dz -= this.gz * k * 0.08; const g = Math.hypot(this.gx, this.gz) || 1; const along = (dx * this.gx + dz * this.gz) / g; if (along > 0) { dx -= (this.gx / g) * along * k; dz -= (this.gz / g) * along * k; } }
    this.x += dx; this.z += dz;
    if (this.trunk) { const t = this.trunk, ex = this.x - t.x, ez = this.z - t.z, d = Math.hypot(ex, ez), r = 0.35 + t.h * 0.02 + o.pad; if (d < r && d > 1e-3) { this.x = t.x + (ex / d) * r; this.z = t.z + (ez / d) * r; } }
    // colliders [x, z, r, half wall thickness (0 = solid disc), gap heading (rad), gap half-angle]: soft pushes
    for (const c of this.region.colliders?.(this.x, this.z) || []) {
      const ex = this.x - c[0], ez = this.z - c[1], d = Math.hypot(ex, ez), t = (c[3] || 0) && c[3] + o.pad, cr = c[2] + (c[3] ? 0 : o.pad);
      if (d < 1e-3 || (t ? Math.abs(d - cr) >= t : d >= cr)) continue;
      if (c[5]) { const a = Math.atan2(ex, -ez) - c[4], w = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(w) < c[5] - (o.pad ? 0.15 : 0)) continue; }
      const r = t ? (d < cr ? cr - t : cr + t) : cr, k = Math.min(1, dt * 10);
      this.x += (c[0] + (ex / d) * r - this.x) * k; this.z += (c[1] + (ez / d) * r - this.z) * k;
    }
    if (dt > 0) this.speed += (Math.hypot(this.x - x0, this.z - z0) / dt - this.speed) * Math.min(1, dt * 12);
    // feet on the ground (bed when wading), head at the surface when swimming
    this.depth = Math.max(0, this.wl - this.ground);
    this.state = this.depth > o.swim ? 'swim' : this.depth > 0.2 ? 'wade' : 'walk';
    const target = this.state === 'swim' ? this.wl - 1.45 : this.ground;
    this.feet += (target - this.feet) * Math.min(1, dt * 12);
    if (Math.abs(target - this.feet) > 3) this.feet = target;
    return this.feet + 1.7;
  }
  // put down at (x, z) facing head, no motion
  place(x, z, head, feet) { this.x = x; this.z = z; this.head = head; this.vx = this.vz = this.sp = this.speed = 0; if (feet != null) this.feet = feet; this.fresh = false; }
}
