// ============================================================================
// Rigs for skinned figures (WORLD-46: the player's traveller and the hippogriff). A rig is a bone hierarchy whose
// rest frames are pure translations (a bone is a pivot at its head); a pose is one Euler rotation per bone,
// R = Ry * Rz * Rx (twist/swing about x first, then roll about z, then yaw about y), plus a root matrix.
// Model space: +y up, forward -z, right +x (as the quadrupeds). Matrices are 3x4 row-major in Float64Arrays, all
// preallocated: posing allocates nothing. Skinning: each vertex has two bones and a blend weight, packed into the
// mesh kit's 20-byte vertex (normal.w = first bone / 127, colour alpha = second bone * 8 + weight * 7).
// ============================================================================

// 3x4 helpers on Float64Array slices (offset o)
export function mIdent(M, o = 0) { M.fill(0, o, o + 12); M[o] = M[o + 5] = M[o + 10] = 1; }
// C = A * B (affine), C may not alias A or B
function mMulTo(C, c, A, a, B, b) {
  for (let r = 0; r < 3; r++) {
    const a0 = A[a + r * 4], a1 = A[a + r * 4 + 1], a2 = A[a + r * 4 + 2], a3 = A[a + r * 4 + 3];
    for (let k = 0; k < 4; k++) C[c + r * 4 + k] = a0 * B[b + k] + a1 * B[b + 4 + k] + a2 * B[b + 8 + k] + (k === 3 ? a3 : 0);
  }
}
// rotation Ry(y) * Rz(z) * Rx(x) with translation t
export function mEuler(M, o, x, y, z, tx, ty, tz) {
  const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
  // Rz * Rx
  const a00 = cz, a01 = -sz * cx, a02 = sz * sx;
  const a10 = sz, a11 = cz * cx, a12 = -cz * sx;
  const a20 = 0, a21 = sx, a22 = cx;
  // Ry * (Rz Rx)
  M[o] = cy * a00 + sy * a20; M[o + 1] = cy * a01 + sy * a21; M[o + 2] = cy * a02 + sy * a22; M[o + 3] = tx;
  M[o + 4] = a10; M[o + 5] = a11; M[o + 6] = a12; M[o + 7] = ty;
  M[o + 8] = -sy * a00 + cy * a20; M[o + 9] = -sy * a01 + cy * a21; M[o + 10] = -sy * a02 + cy * a22; M[o + 11] = tz;
}
// apply M (offset o) to a point; writes into out[0..2]
export function mPoint(M, o, x, y, z, out) {
  out[0] = M[o] * x + M[o + 1] * y + M[o + 2] * z + M[o + 3];
  out[1] = M[o + 4] * x + M[o + 5] * y + M[o + 6] * z + M[o + 7];
  out[2] = M[o + 8] * x + M[o + 9] * y + M[o + 10] * z + M[o + 11];
  return out;
}
// inverse rotation (transpose) of M applied to a direction
export function mDirInv(M, o, x, y, z, out) {
  out[0] = M[o] * x + M[o + 4] * y + M[o + 8] * z;
  out[1] = M[o + 1] * x + M[o + 5] * y + M[o + 9] * z;
  out[2] = M[o + 2] * x + M[o + 6] * y + M[o + 10] * z;
  return out;
}

export class Rig {
  // bones: [[name, parent name or null, [x, y, z] head in model space], ...] (parents before children)
  constructor(bones) {
    const n = (this.n = bones.length);
    this.id = {};
    bones.forEach((b, k) => (this.id[b[0]] = k));
    this.parent = Int8Array.from(bones, (b) => (b[1] == null ? -1 : this.id[b[1]]));
    this.head = Float64Array.from(bones.flatMap((b) => b[2]));
    this.rot = new Float64Array(n * 3);
    this.k = new Float64Array(n).fill(1);   // length scale along the bone's local x (wings fold shorter)
    this.W = new Float64Array(n * 12);   // world (or root-space) matrix of each bone frame
    this.S = new Float64Array(n * 12);   // skinning matrix: W * T(-head)
    this.root = new Float64Array(12); mIdent(this.root);
    this.L = new Float64Array(12);
  }
  set(name, x, y, z) { const k = this.id[name] * 3; this.rot[k] = x; this.rot[k + 1] = y; this.rot[k + 2] = z; }
  add(name, x, y, z) { const k = this.id[name] * 3; this.rot[k] += x; this.rot[k + 1] += y; this.rot[k + 2] += z; }
  rest() { this.rot.fill(0); }
  // W and S from root and rot
  solve() {
    const { n, head: h, rot: r, W, S, L } = this;
    for (let b = 0; b < n; b++) {
      const p = this.parent[b];
      const tx = (h[b * 3] - (p < 0 ? 0 : h[p * 3])) * (p < 0 ? 1 : this.k[p]), ty = h[b * 3 + 1] - (p < 0 ? 0 : h[p * 3 + 1]), tz = h[b * 3 + 2] - (p < 0 ? 0 : h[p * 3 + 2]);
      mEuler(L, 0, r[b * 3], r[b * 3 + 1], r[b * 3 + 2], tx, ty, tz);
      if (p < 0) mMulTo(W, b * 12, this.root, 0, L, 0); else mMulTo(W, b * 12, W, p * 12, L, 0);
      const o = b * 12;
      for (let k = 0; k < 12; k++) S[o + k] = W[o + k];
      const kb = this.k[b];
      if (kb !== 1) { S[o] *= kb; S[o + 4] *= kb; S[o + 8] *= kb; }
      S[o + 3] -= S[o] * h[b * 3] + S[o + 1] * h[b * 3 + 1] + S[o + 2] * h[b * 3 + 2];
      S[o + 7] -= S[o + 4] * h[b * 3] + S[o + 5] * h[b * 3 + 1] + S[o + 6] * h[b * 3 + 2];
      S[o + 11] -= S[o + 8] * h[b * 3] + S[o + 9] * h[b * 3 + 1] + S[o + 10] * h[b * 3 + 2];
    }
  }
  // world position of a point given in the rest model space, carried by bone b (after solve)
  carry(name, x, y, z, out) { const b = this.id[name]; return mPoint(this.S, b * 12, x, y, z, out); }
}

// ---------------------------------------------------------------- two-bone IK
// Leg hanging down (-y) from a joint at rest, bending in the y-z plane. d: target relative to the joint in the
// parent bone's frame. Writes the upper bone's (x swing, z roll) and the lower bone's x bend into out[0..2].
// knee: +1 the middle joint points forward (human knee, horse stifle), -1 it points back (bird ankle).
export function ik2(dx, dy, dz, L1, L2, knee, out) {
  const D0 = Math.hypot(dx, dy, dz), D = Math.min(L1 + L2 - 1e-3, Math.max(Math.abs(L1 - L2) + 1e-3, D0));
  const phi = Math.atan2(-dz, -dy);
  const a1 = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))));
  const ck = (L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2);
  const bend = Math.PI - Math.acos(Math.max(-1, Math.min(1, ck)));
  out[0] = phi + knee * a1;
  out[1] = Math.atan2(dx, Math.hypot(dy, dz));
  out[2] = -knee * bend;
  return out;
}

// ---------------------------------------------------------------- skin weights on a Mesh (engine/core/mesh.js)
// bind vertices [from, mesh.nv) to bone b (rigid), or to f(p) -> [b1, b2, w] per vertex
export function bind(m, from, b) {
  for (let i = from; i < m.nv; i++) { const s = i * 11; m.v[s + 6] = (typeof b === 'number' ? b : b(m.v, s)) / 127; m.v[s + 10] = 0; }
}
export function bindW(m, from, f) {
  for (let i = from; i < m.nv; i++) {
    const s = i * 11, r = f(m.v[s], m.v[s + 1], m.v[s + 2]);
    let b1 = r[0], b2 = r[1], w = r[2];
    if (w > 0.5) { const t = b1; b1 = b2; b2 = t; w = 1 - w; }
    m.v[s + 6] = b1 / 127; m.v[s + 10] = b2 * 8 + Math.round(w * 14);
  }
}
// a chain of bones [b, hx, hy, hz] ... with a tail point; blends across each joint within +-r metres along the chain
export function chainW(chain, tail, r) {
  const out = [0, 0, 0];
  return (x, y, z) => {
    let best = 1e9, bk = 0, bt = 0, bl = 1;
    for (let k = 0; k < chain.length; k++) {
      const a = chain[k], e = k + 1 < chain.length ? chain[k + 1] : tail;
      const dx = e[1] - a[1], dy = e[2] - a[2], dz = e[3] - a[3], l = Math.hypot(dx, dy, dz) || 1;
      const t = Math.max(0, Math.min(l, ((x - a[1]) * dx + (y - a[2]) * dy + (z - a[3]) * dz) / l));
      const d = Math.hypot(x - a[1] - (dx / l) * t, y - a[2] - (dy / l) * t, z - a[3] - (dz / l) * t);
      if (d < best - 1e-6) { best = d; bk = k; bt = t; bl = l; }
    }
    out[0] = chain[bk][0]; out[1] = chain[bk][0]; out[2] = 0;
    if (bk > 0 && bt < r) { out[1] = chain[bk - 1][0]; out[2] = 0.5 * (1 - bt / r); }
    else if (bk + 1 < chain.length && bl - bt < r) { out[1] = chain[bk + 1][0]; out[2] = 0.5 * (1 - (bl - bt) / r); }
    return out;
  };
}
