// ============================================================================
// Flauma surface look: ground detail near the camera, the canopy and crop shell at distance, water colours by
// water-body type, duckweed and lily pads (items 19-27), and what the ground-cover scatter grows where.
// ============================================================================
import { W_REGIONLOOK } from './lowland.js';

export const W_SURF = W_REGIONLOOK + /*wgsl*/`
struct Surf { alb: vec3f, bump: vec2f, occ: f32 }
fn detailK(fp: f32) -> f32 { return 1.0 - sstep((fp - 0.04) / 0.4); }
fn groundSurf(mat: u32, alb: vec3f, w: vec2f, c: vec4f, d: vec4f, dist: f32, fp: f32) -> Surf {
  var s: Surf;
  let k = detailK(fp);
  let n1 = vnoise(w * 1.3); let n2 = vnoise(w * 4.7 + 3.0);
  var a = alb * (1.0 + k * (0.28 * (n1 - 0.5) + 0.16 * (n2 - 0.5)));
  // a middle-scale break-up (tussocks, trodden and lush patches, 1-6 m) that lasts further out than the fine
  // detail, so the ground between the blades and the shell does not read as one stretched, smooth sheet
  let k2 = 1.0 - sstep((fp - 0.15) / 1.6);
  a *= 1.0 + k2 * (0.3 * (vnoise(w * 0.31 + 11.0) - 0.5) + 0.22 * (vnoise(w * 0.83 + 5.0) - 0.5));
  // wet ground is darker; the soil under near grass reads through the blades darker still
  a *= 1.0 - 0.3 * c.y * select(0.6, 1.0, mat == 8u || mat == 13u);
  let grassy = mat == 0u || mat == 6u || mat == 12u || mat == 16u || mat == 20u || mat == 1u || mat == 2u || mat == 3u || mat == 5u || mat == 9u || mat == 10u;
  if (grassy) { a *= mix(0.62, 1.0, sstep((dist - 6.0) / 30.0)); }
  if (mat == 8u) { a = mix(a, a * vec3f(0.85, 0.85, 0.9), 0.5 * n2); }
  s.alb = a;
  s.bump = k * vec2f(vnoise(w * 2.1) - 0.5, vnoise(w * 2.1 + 17.0) - 0.5) * select(0.25, 0.6, mat == 7u || mat == 8u || mat == 19u);
  // under the crowns of wood and carr (where the shell is set back near the camera) the floor gets little sky
  s.occ = select(1.0, 0.45, u32(c.w * 255.0 + 0.5) >= 4u);
  return s;
}
fn windSh(w: vec2f) -> f32 {
  let wd = normalize(u.wind.xy + vec2f(1e-4));
  let g = vnoise(w * 0.035 - wd * u.cam.w * u.wind.z * 0.035);
  return (0.5 + 0.5 * sin(dot(w, wd) * 0.18 - u.cam.w * u.wind.z * 0.55 + g * 4.0)) * clamp(u.wind.z / 7.0, 0.0, 1.3);
}
// leaves graded toward the palette: a little desaturated and darker, so lit crowns stay near the spec hexes
fn gradeLeaf(c: vec3f) -> vec3f { let l = dot(c, vec3f(0.2126, 0.7152, 0.0722)); return mix(vec3f(l), c, 0.68) * vec3f(0.7, 0.74, 0.76); }
// nearest jittered crown centre in cells of sc metres: x the distance in crown radii (0 centre, 1 rim), y the
// crown's hash, zw the unit offset from the centre (for a dome normal)
fn crownCell(w: vec2f, sc: f32) -> vec4f {
  let q = w / sc; let c = floor(q); var bd = 9.0; var h = 0.0; var off = vec2f(0.0);
  for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let cc = c + vec2f(f32(i), f32(j)); let hh = h2f(vec2i(cc) + vec2i(4099, 733));
    let ctr = cc + 0.5 + 0.7 * (vec2f(hh, fract(hh * 7.13)) - 0.5);
    let o = q - ctr; let d = length(o) / (0.62 + 0.3 * fract(hh * 3.7));
    if (d < bd) { bd = d; h = hh; off = o; }
  } }
  return vec4f(bd, h, off / max(length(off), 1e-4) * min(bd, 1.0));
}
fn shellSurf(kind: u32, w: vec2f, crown: f32, aux: f32, alb: vec3f, n: vec3f, dist: f32, frac: f32) -> Surf {
  var s: Surf; s.bump = vec2f(0.0); s.occ = 1.0;
  if (kind >= 4u) {
    let sp = treeSp(kind, crown);
    // individual crowns painted on the roof (about 8 m, jittered cells): each a lit dome with its own hue and a dark
    // gap round it, so a wood far away reads as many crowns, never as a smooth green hill; faded out only where a
    // crown is smaller than a pixel
    // on the steep side of the shell (a wood edge seen across the fields) the crowns are painted side-on: along the
    // wall and up it, so the edge reads as crowns stacked over a dark trunk zone, never as streaked cliff faces
    let steep = 1.0 - sstep((n.y - 0.3) / 0.4);
    let wq = vec2f(select(w.x, w.y, abs(n.x) > abs(n.z)), frac * 12.0);
    let crA = crownCell(w, 8.5); let crB = crownCell(wq, 6.0);
    let cr = select(crA, crB, steep > 0.5);
    let cr2 = select(crownCell(w + 3.7, 3.6), crownCell(wq + 3.7, 2.8), steep > 0.5);
    let vis = 1.0 - sstep((dist - 2200.0) / 1800.0);
    let dome = clamp(1.0 - cr.x * cr.x, 0.0, 1.0);
    let cl = vnoise(w / 2.6 + crown * 40.0);
    let patchy = vnoise(w / 70.0 + 5.0);
    var a = leafCol(sp) * (0.82 + 0.36 * cl) * (0.92 + 0.16 * fract(crown * 13.7));
    // crown by crown: yellower, bluer, darker; and large patches of a different stand
    a *= mix(vec3f(1.0), vec3f(0.86 + 0.3 * cr.y, 0.94 + 0.12 * fract(cr.y * 5.3), 0.84 + 0.3 * fract(cr.y * 9.1)), vis);
    a *= 0.85 + 0.3 * patchy;
    s.alb = gradeLeaf(a);
    let gap = mix(1.0, mix(0.2, 1.0, sstep(dome * 2.0 - 0.2)) * mix(0.7, 1.0, sstep(1.0 - cr2.x)), vis);
    s.occ = mix(0.3, 1.0, frac * frac) * gap * mix(1.0, mix(0.3, 1.0, sstep((frac - 0.15) / 0.4)), steep);
    // each crown leans its light toward the sun on its sun side: the dome's slope as a normal tilt
    let tilt = (cr.zw * (0.9 * dome + 0.3) + cr2.zw * 0.35) * vis * (1.0 - 0.6 * steep);
    // the shell's own triangle slopes light only weakly (they are texel facets, not crowns): flattened, so the
    // painted crowns carry the light and a far wood never shows lit and shadowed facets like a rock face
    s.bump = -n.xz * 0.85 + tilt * max(n.y, 0.2) + vec2f(vnoise(w / 1.8) - 0.5, vnoise(w / 1.8 + 9.0) - 0.5) * 0.9 * (1.0 - sstep((dist - 400.0) / 600.0));
  } else if (kind == 1u) {
    // crops seen from the side: the dark between the stems shows, so a field is not a flat bright sheet
    // drifts of taller and thinner growth, lodged and gappy patches: a crop never reads as a smooth sheet (or water)
    s.alb = alb * 0.8 * (0.92 + 0.16 * windSh(w)) * (0.72 + 0.4 * vnoise(w / 2.2)) * (0.88 + 0.24 * vnoise(w / 13.0 + 3.0)); s.occ = mix(0.55, 1.0, frac);
  } else if (kind == 2u) {
    // a reed bed seen from outside: dark between the stems, plume-brown in drifts, never a smooth lawn
    let st = vnoise(w / 1.3) * 0.6 + vnoise(w / 0.45) * 0.4;
    // grey-green stems below, the purple-brown plume layer on top in drifts
    // the stems' dark wall below, the purple-brown plume layer on top in drifts
    let pl = sstep((frac - 0.62) / 0.38) * (0.6 + 0.4 * vnoise(w / 7.0));
    // far away: drifts of plume brown, grey-green and dark lodged patches a few metres to tens of metres across
    let dr = vnoise(w / 9.0 + 4.0) * 0.6 + vnoise(w / 31.0 + 11.0) * 0.4;
    s.alb = mix(mix(P_REED, P_SEDGE, 0.55) * 0.55, mix(P_PLUME, P_REED, 0.3 + 0.5 * dr) * 0.9, pl * (0.5 + 0.7 * dr)) * (0.62 + 0.38 * st) * (0.9 + 0.15 * windSh(w)) * (0.72 + 0.4 * sstep((dr - 0.25) * 2.5));
    // the side of a bed is a wall of stems: dark below, and darker where the face is steep
    s.occ = mix(0.3, 1.0, frac * frac) * mix(0.5, 1.0, sstep((n.y - 0.55) / 0.4));
  } else {
    s.alb = P_SCRUB * (0.7 + 0.4 * vnoise(w / 2.0)); s.occ = mix(0.3, 1.0, frac * frac);
    s.bump = vec2f(vnoise(w / 1.2) - 0.5, vnoise(w / 1.2 + 5.0) - 0.5) * 0.8;
  }
  return s;
}
// water body colour (seen at depth) and absorption by type: 1 ditch, 2 peat (carr, mere), 3 silty river,
// 4 inland sea, 5 creek, 6 lagoon and tidal creek
fn waterTint(wt: u32) -> vec3f {
  switch wt {
    case 1u: { return vec3f(0.030, 0.034, 0.026); } case 2u: { return P_PEAT * 0.55; } case 3u: { return P_RIVER * 0.55; }
    case 4u: { return P_SEA * 0.55; } case 5u: { return P_PEAT * 0.75; } case 6u: { return mix(P_SEA, P_RIVER, 0.3) * 0.55; }
    default: { return vec3f(0.03); }
  }
}
fn waterAbsorb(wt: u32) -> f32 {
  switch wt { case 1u: { return 2.2; } case 2u: { return 5.5; } case 3u: { return 2.6; } case 4u: { return 0.9; } case 5u: { return 3.5; } default: { return 1.6; } }
}
fn waterFloat(wt: u32, feat: f32, w: vec2f, depth: f32, dist: f32) -> vec4f {
  if (wt != 1u && wt != 2u) { return vec4f(0.0); }
  if (feat < 0.3) {
    let a = sstep((vnoise(w * 0.35 + feat * 50.0) - 0.3) * 3.5) * 0.95;
    return vec4f(P_DUCKWEED * (0.8 + 0.35 * vnoise(w * 3.1)), a);
  }
  if (feat >= 0.52 && feat < 0.56 && depth > 0.15) {
    let c = floor(w / 1.4); let h = h2f(vec2i(c));
    let ctr = (c + 0.3 + 0.4 * vec2f(h, fract(h * 7.3))) * 1.4;
    let r = length(w - ctr);
    if (h < 0.55 && r < 0.38) { return vec4f(vec3f(0.035, 0.07, 0.022), 1.0); }
  }
  return vec4f(0.0);
}
`;

// ground cover: what grows on each material (type, height, aux, density) and its colours
export const W_COVER = W_REGIONLOOK + /*wgsl*/`
fn coverAt(mat: u32, a: vec4f, cc: vec4f, w: vec2f, r: f32, d: f32) -> vec4f {
  let wetT = a.y > a.x - 0.02;
  if (wetT && mat != 9u) { return vec4f(0.0); }
  switch mat {
    case 0u: { return vec4f(1.0, max(a.z, 0.1), 0.0, 1.0); }
    case 1u: { return vec4f(2.0, a.z, select(0.0, 2.0, cc.z > 0.5), 1.0); }
    case 2u: { return vec4f(2.0, a.z, select(1.0, 3.0, cc.z > 0.5), 1.0); }
    case 3u: { return vec4f(3.0, a.z, cc.z, 1.0); }
    case 5u: { if (cc.z > 0.5) { return vec4f(1.0, 0.07, 1.0, 0.9); } return vec4f(7.0, a.z, 0.0, 1.0); }
    case 6u: { return vec4f(1.0, 0.3, 2.0, 1.0); }
    case 7u: { return vec4f(1.0, 0.1, 0.0, 0.2); }
    case 9u: { return vec4f(4.0, a.z, 0.0, 1.0); }
    case 10u: { return vec4f(6.0, 0.13, cc.z, 0.95); }
    case 12u: { return vec4f(select(1.0, 5.0, cc.z > 0.5), 0.32, 3.0, 1.0); }
    case 13u: { return vec4f(5.0, 0.55, 0.0, 0.7); }
    case 14u, 15u: { return vec4f(7.0, 0.6, 2.0, 0.35); }
    case 16u: { return vec4f(5.0, max(a.z, 0.3), 0.0, 1.0); }
    case 18u: { return vec4f(1.0, 0.22, 0.0, 0.6); }
    case 19u: { return vec4f(1.0, 0.06, 0.0, 0.12); }
    case 20u: { return vec4f(1.0, 0.1, 0.0, 1.0); }
    default: { return vec4f(0.0); }
  }
}
fn coverCol(ty: u32, aux: f32, r: f32, f: f32, w: vec2f) -> vec3f {
  let v = 0.85 + 0.3 * r;
  let root = mix(0.55, 1.0, f);
  switch ty {
    case 1u: {
      var c = mix(P_MEADOW, P_TUSSOCK, r);
      if (aux == 1.0) { c = mix(P_STUBBLE, P_MEADOW, 0.7 + 0.3 * r); } if (aux == 2.0) { c = mix(P_DIKE, P_TUSSOCK, r); } if (aux == 3.0) { c = P_MARGIN; }
      return c * v * root;
    }
    case 2u: {
      let ripe = aux == 1.0 || aux == 3.0;
      var c = select(P_GRAIN_GREEN, P_GRAIN_RIPE, ripe);
      if (f > 0.75) { c = c * 1.12; }
      return c * v * mix(0.6, 1.0, f);
    }
    case 3u: { if (f > 0.9 && r < aux * 0.3) { return P_FLAX_BLOOM; } return P_FLAX_LEAF * v * root; }   // a few flowers on green stems
    case 4u: { if (f > 0.8 + 0.1 * r) { return mix(P_PLUME, P_REED, 0.2) * v; } return mix(P_REED, P_SEDGE, 0.5 + 0.3 * r) * v * root * 0.6; }   // grey-green stems, purple-brown plumes
    case 5u: { return mix(P_SEDGE, P_TUSSOCK, r) * v * root; }
    case 6u: {
      if (aux == 0.5 && f > 0.6) { return P_LAVENDER; }
      if (aux == 1.0) { return P_GLASSWORT * v; } if (aux == 0.75) { return P_PURSLANE * v; }
      return P_SALT * v * root;
    }
    case 7u: { if (aux == 2.0) { return vec3f(0.035, 0.07, 0.022) * v * root; } return mix(P_MEADOW, P_GRAIN_GREEN, 0.4 + 0.3 * f) * v * root; }
    default: { return P_MEADOW; }
  }
}
`;
