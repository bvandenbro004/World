// ============================================================================
// Flauma lowland generator (WORLD-14 items 6-20): every clipmap texel as a pure function of its world position.
// The showcase island F1 and its surroundings are the approved greybox's world function (prototype revision 4),
// ported texel for texel (same noise, same frame along R3), so the viewpoints land where the greybox put them.
// Around it: the basin slope, rivers R1-R4 with meanders, bars and levees, the great fens, the land-cover
// classifier (wood / carr / fen and reed / mere / sedge), village islands and city farm rings with crooked fields,
// ditches, willow rows, lanes, ring dikes and forelands, creeks, the shore band (ridge, reed, salt marsh, lagoons,
// mudflat) and the inland sea. Colours from world/regions/flauma.md (sRGB hex -> linear albedo).
// ============================================================================
import { FLORA_WGSL, SPECIES_WGSL } from './flora.js';

const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export const PAL = {
  MEADOW: '#6E7B45', GRAIN_RIPE: '#C9A85A', GRAIN_GREEN: '#8A9A4E', FLAX_BLOOM: '#8FA3C8', FLAX_LEAF: '#6F8C5A', STUBBLE: '#B9A47A',
  TUSSOCK: '#6B7440', SCRUB: '#4E5A34', MARGIN: '#5E7038', SEDGE: '#5F6E3E', DIKE: '#7A8050', TRACK: '#7A6A55', REED: '#7C8A4C',
  PLUME: '#7A5E4E', SALT: '#6D7A4F', LAVENDER: '#8E7FA8', GLASSWORT: '#7E8A4A', PURSLANE: '#9AA393', WILLOW: '#8A9670',
  POPLAR: '#5C6E3E', ALDER: '#4F5E36', PEAT: '#3B3A30', OAK: '#4A5A2E', BEECH: '#5A6B32', MUD: '#5A5045', SAND: '#7B6E5C',
  RIVER: '#79745F', SEA: '#5D6E72', STILL: '#6F7A78', DUCKWEED: '#7E9A3C', FLOOR: '#4E4236', STONE: '#6A6761', STONEFOOT: '#5B5853',
  PILING: '#3A332C', RANGE: '#4A514F', RANGE_HI: '#6A716E', GREEN: '#6A7A44', SHELL: '#A39C8A',
};
export const linPal = (k) => lin(PAL[k]);
export const PAL_WGSL = Object.entries(PAL).map(([k, h]) => `const P_${k} = vec3f(${lin(h).map((x) => x.toFixed(4)).join(', ')});`).join('\n') + '\n';

export const W_LOWLAND = /*wgsl*/`
struct Gen { h: f32, wl: f32, veg: f32, edge: f32, alb: vec3f, mat: u32, wcov: f32, wet: f32, aux: f32, kind: u32, base: f32, crown: f32, wtype: u32, feat: f32 }
@group(1) @binding(0) var<storage, read> CTL: array<vec4f>;
// the greybox's noise (region terrain only; trees, shell, collision and snapping use the engine's pcg hash)
fn rh(c: vec2i) -> u32 {
  var x = (u32(c.x + 100000) * 1664525u) ^ (u32(c.y + 100000) * 1013904223u);
  x ^= x >> 16u; x *= 0x7feb352du; x ^= x >> 15u; x *= 0x846ca68bu; x ^= x >> 16u; return x;
}
fn rf(c: vec2i) -> f32 { return f32(rh(c) & 0xffffffu) / 16777216.0; }
fn rn(p: vec2f) -> f32 {
  let i = floor(p); var f = p - i; f = f * f * (3.0 - 2.0 * f); let c = vec2i(i);
  return mix(mix(rf(c), rf(c + vec2i(1, 0)), f.x), mix(rf(c + vec2i(0, 1)), rf(c + vec2i(1, 1)), f.x), f.y);
}
fn rfbm(p: vec2f) -> f32 { return 0.5 * rn(p) + 0.25 * rn(p * 2.03 + 7.1) + 0.125 * rn(p * 4.1 + 3.3); }
fn ss(a: f32, b: f32, x: f32) -> f32 { return smoothstep(a, b, x); }
fn ssr(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }

const RO = vec2f(-4320.0, 24480.0); const RU = vec2f(0.745, -0.667); const RN = vec2f(0.667, 0.745);
const CELL: f32 = 115.0;
fn toL(p: vec2f) -> vec2f { let d = p - RO; return vec2f(dot(d, RU), dot(d, RN)); }
// four wavelengths: the long swings of the plain and the bends that take the channel out of sight within a few
// hundred metres (nothing straight over about 150 m)
fn meander(s: f32) -> f32 { return 260.0 * sin(s / 650.0) + 90.0 * sin(s / 240.0 + 1.3) + 70.0 * sin(s / 120.0 + 0.4) + 20.0 * sin(s / 55.0 + 2.1); }
fn mslope(s: f32) -> f32 { return 0.4 * cos(s / 650.0) + 0.375 * cos(s / 240.0 + 1.3) + 0.583 * cos(s / 120.0 + 0.4) + 0.364 * cos(s / 55.0 + 2.1); }
fn mcurv(s: f32) -> f32 { return -(260.0 / 422500.0) * sin(s / 650.0) - (90.0 / 57600.0) * sin(s / 240.0 + 1.3) - (70.0 / 14400.0) * sin(s / 120.0 + 0.4) - (20.0 / 3025.0) * sin(s / 55.0 + 2.1); }
fn kSc(t: f32) -> f32 { return 2500.0 + 140.0 * sin(t / 190.0) + 60.0 * sin(t / 70.0 + 2.0); }
// field and ditch warp: a broad swing and a shorter wobble, so no field edge or ditch runs straight
fn warpW(p: vec2f) -> vec2f { return 34.0 * (vec2f(rn(p / 110.0), rn(p / 110.0 + 9.3)) - 0.5) + 13.0 * (vec2f(rn(p / 33.0 + 4.1), rn(p / 33.0 + 1.7)) - 0.5) + 4.0 * (vec2f(rn(p / 11.0 + 2.2), rn(p / 11.0 + 6.4)) - 0.5); }
fn siteO(c: vec2f) -> vec2f { let ic = vec2i(c); return 0.1 + 0.8 * vec2f(rf(ic + vec2i(17, 3)), rf(ic + vec2i(5, 29))); }
var<private> gCid2: vec2f;
// crooked fields: border distance to the nearest other cell (cell units), the cell, and (private) the neighbour
fn vor(x: vec2f, cid: ptr<function, vec2f>) -> f32 {
  let n = floor(x); let f = x - n; var mg = vec2f(0.0); var mr = vec2f(0.0); var md = 8.0;
  for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let g = vec2f(f32(i), f32(j)); let r = g + siteO(n + g) - f; let d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; } } }
  md = 8.0; var m2 = mg;
  for (var j = -2; j <= 2; j++) { for (var i = -2; i <= 2; i++) {
    let g = mg + vec2f(f32(i), f32(j)); let r = g + siteO(n + g) - f; let dd = r - mr;
    if (dot(dd, dd) > 1e-5) { let b = dot(0.5 * (mr + r), normalize(dd)); if (b < md) { md = b; m2 = g; } } } }
  *cid = n + mg; gCid2 = n + m2;
  return md;
}
fn segD(p: vec2f, a: vec2f, b: vec2f) -> vec2f {
  let d = b - a; let t = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); let e = p - a - d * t;
  return vec2f(length(e), d.x * e.y - d.y * e.x);
}
fn polyD(p: vec2f, s0: i32, n: i32) -> vec2f {
  var best = vec2f(1e12, 0.0);
  for (var k = s0; k < s0 + n - 1; k++) { let r = segD(p, CTL[k].xy, CTL[k + 1].xy); if (r.x < best.x) { best = r; } }
  return best;
}
// rivers: signed offset from the meandered channel centre, half width, inner-bank sign, cumulative length
struct Riv { dc: f32, hw: f32, u: f32, adc: f32 }
fn river(p: vec2f) -> Riv {
  var r: Riv; r.adc = 1e9; r.dc = 1e9; r.hw = 30.0; r.u = 0.0;
  for (var i = 0; i < NRIV; i++) {
    let rs = RIVS[i];
    for (var k = rs.x; k < rs.x + rs.y - 1; k++) {
      let A = CTL[k]; let B = CTL[k + 1];
      let d = B.xy - A.xy; let L = length(d); let du = d / L; let dn = vec2f(-du.y, du.x);
      let q = p - A.xy; let al = dot(q, du); let pe = dot(q, dn);
      if (al < -250.0 || al > L + 250.0 || abs(pe) > 1400.0) { continue; }
      let s = A.z + al; let sm = s - RIVOFF[i];
      let ms = mslope(sm); let dc = (pe - meander(sm)) / sqrt(1.0 + ms * ms);   // across the bent channel, not across the line
      if (abs(dc) < r.adc) {
        r.adc = abs(dc); r.dc = dc;
        r.hw = 0.5 * (40.0 + 60.0 * sqrt(clamp(s / A.w, 0.0, 1.0)));
        r.u = dc / r.hw * sign(mcurv(sm));
      }
    }
  }
  return r;
}
// islands: signed edge distance (m, negative inside); private: which, its flags and seed, machine site
var<private> gIF: u32; var<private> gIS: f32; var<private> gMS: vec3f; var<private> gIC: vec2f; var<private> gIK: i32;
fn islE0(p: vec2f, l: vec2f) -> f32 { return (length((l - vec2f(4383.0, -1418.0)) / vec2f(1700.0, 1000.0)) - 1.0) * 1000.0 + 300.0 * (rfbm(p / 650.0) - 0.5); }
fn ellE(p: vec2f, c: vec2f, ab: vec2f, cs: vec2f, seed: f32) -> f32 {
  let d = p - c; let q = vec2f(dot(d, cs), dot(d, vec2f(-cs.y, cs.x)));
  return (length(q / ab) - 1.0) * min(ab.x, ab.y) + 300.0 * (rfbm(p / 650.0 + seed) - 0.5);
}
fn islands(p: vec2f, l: vec2f) -> f32 {
  var e = 1e9; gIF = 0u; gIS = 0.0; gMS = vec3f(0.0, 0.0, 0.0); gIK = -1;
  let q0 = (l - vec2f(4383.0, -1418.0)) / vec2f(1700.0, 1000.0);
  if (dot(q0, q0) < 2.6) { e = islE0(p, l); gIF = 3u; gIK = 0; gIC = F1C; }
  // F2 on its sandy rise (no machine), S1 on the shore (low dike, Goblin wheel GW1)
  if (length((p - vec2f(-8900.0, 13400.0)) / vec2f(900.0, 700.0)) < 1.6) {
    let x = ellE(p, vec2f(-8900.0, 13400.0), vec2f(900.0, 700.0), vec2f(0.743, -0.669), 7.0); if (x < e) { e = x; gIF = 1u; gIS = 7.0; gIK = 1; gIC = vec2f(-8900.0, 13400.0); } }
  if (length((p - vec2f(58500.0, 12200.0)) / vec2f(700.0, 500.0)) < 1.7) {
    let x = ellE(p, vec2f(58500.0, 12200.0), vec2f(700.0, 500.0), vec2f(0.0, 1.0), 3.0); if (x < e) { e = x; gIF = 3u; gIS = 3.0; gIK = 2; gIC = vec2f(58500.0, 12200.0); } }
  for (var i = 0; i < 7; i++) {
    let c = CITY[i]; let R = 2500.0 + 2500.0 * u2f(h2u(i, 77));
    let dd = length(p - c);
    if (dd < R + 600.0) { let x = (dd - R) + 500.0 * (rfbm(p / 900.0 + f32(i) * 5.0) - 0.5); if (x < e) { e = x; gIF = 33u; gIS = f32(i) * 5.0; gIK = 10 + i; gIC = c; } }
  }
  let gc = vec2i(floor((p - vec2f(GX0, GZ0)) / GCELL));
  for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let c = gc + vec2i(i, j);
    if (c.x < 0 || c.y < 0 || c.x >= GNX || c.y >= GNZ) { continue; }
    let o = GRID0 + (c.y * GNX + c.x) * 3;
    let A = CTL[o]; let B = CTL[o + 1];
    if (B.z < 0.5) { continue; }
    if (length(p - A.xy) > 2.2 * A.z) { continue; }
    let x = ellE(p, A.xy, A.zw, B.xy, B.w);
    if (x < e) { e = x; gIF = u32(B.z); gIS = B.w; gMS = CTL[o + 2].xyz; gIK = 100; gIC = A.xy; }
  } }
  return e;
}
fn shoreD(p: vec2f) -> f32 { let r = polyD(p, SHORE0, SHOREN); return select(-r.x, r.x, r.y < 0.0); }
fn footD(p: vec2f) -> f32 { let r = polyD(p, FOOT0, FOOTN); return select(-r.x, r.x, r.y > 0.0); }
fn ell(p: vec2f, c: vec2f, ab: vec2f) -> f32 { return length((p - c) / ab); }
// noise-isoline channel distance (m): creeks in the fen and the salt marsh
fn isoD(p: vec2f, sc: f32, o: f32) -> f32 {
  let n = rfbm(p / sc + o);
  let gx = rfbm((p + vec2f(12.0, 0.0)) / sc + o) - n; let gz = rfbm((p + vec2f(0.0, 12.0)) / sc + o) - n;
  return abs(n - 0.5) / max(length(vec2f(gx, gz)) / 12.0, 1e-6);
}
const F1C = vec2f(-2000.0, 20500.0);
const PH1P = vec2f(-3516.0, 21368.0);
const K1P = vec2f(-3606.0, 21449.0);
fn hdir(deg: f32) -> vec2f { let a = radians(deg); return vec2f(sin(a), -cos(a)); }

fn gen(w: vec2f, s: f32) -> Gen {
  var o: Gen;
  gBdOut = 1e3; gRowOut = 0.0;
  o.wl = -1e4; o.edge = 1e3; o.mat = 0u; o.kind = 0u; o.veg = 0.0; o.wcov = 0.0; o.wet = 0.0; o.aux = 0.0; o.crown = 0.0; o.wtype = 0u; o.feat = 0.0;
  let p = w;
  let sd = shoreD(p); let fd = footD(p); gSd = sd;
  let dS = max(-sd, 1.0); let dF = max(-fd, 1.0);
  let F0 = 0.5 + 11.5 * dS / (dS + dF);
  var g = F0; var m = 0u; var crop = 0.0; var wt = 0u; var aux = 0.0; var feat = 0.0; var wet = 0.0; var fld = F0;
  var kindV = 0u; var edgeV = 1e3; var wcov = 0.0;
  // ---------------- the range (greybox backdrop until WORLD-15)
  if (fd > -1500.0) {
    let tR = clamp((fd + 1500.0) / 9000.0, 0.0, 1.0);
    let r = 1.0 - abs(2.0 * rfbm(p / 2600.0) - 1.0);
    o.h = 12.0 + 1700.0 * pow(tR, 1.35) * (0.45 + 0.55 * r) + 60.0 * rfbm(p / 700.0) * tR;
    let sn = ss(0.55, 0.9, tR * r);
    o.alb = mix(P_RANGE, P_RANGE_HI, sn) * (0.85 + 0.3 * rn(p / 300.0));
    o.mat = 11u; o.base = 0.0;
    return o;
  }
  let l = toL(p);
  let rv = river(p);
  let lev = 0.8 * (1.0 - ss(40.0, 300.0, rv.adc - rv.hw + 35.0));
  let e = islands(p, l);
  let fF = gIF; let iK = gIK;
  // ---------------- farm islands: small crooked fields, winding ditches, fraying edges
  if (e < 0.0) {
    let Fi = F0 + 0.3 + 0.5 * lev; fld = Fi;
    g = Fi + 0.05 * rn(p / 40.0);
    let core = (iK >= 10 && iK < 20 && length(p - gIC) < 700.0) || (iK == 0 && length(p - vec2f(-1500.0, 21300.0)) < 170.0);
    if (core) { m = 20u; crop = 0.08; }
    else {
      var cid: vec2f;
      let bd = vor((p + warpW(p)) / CELL, &cid) * CELL;
      let h = rf(vec2i(cid) + vec2i(0, 7)); let h2v = rf(vec2i(cid) + vec2i(13, 1));
      let ca = min(cid, gCid2); let cb = max(cid, gCid2);
      let ph = rf(vec2i(ca) * 3 + vec2i(cb) * 7 + vec2i(5, 11));   // one hash per field edge
      feat = ph;
      if (h < 0.17) { m = 2u; crop = 1.05 + 0.2 * h2v + select(0.0, 0.4, h2v > 0.8); }
      else if (h < 0.33) { m = 1u; crop = 1.0; }
      else if (h < 0.52) { m = 3u; crop = 0.8; aux = select(0.15 * h2v, 0.45 + 0.4 * h2v, h2v > 0.35); }   // most flax in bloom
      else if (h < 0.85) { m = 0u; crop = 0.15 + 0.25 * h2v; }
      else { m = 5u; aux = select(0.0, 1.0, h2v < 0.5); crop = select(0.5, 0.06, h2v < 0.5); }
      // lodged patches in the grain
      if ((m == 1u || m == 2u) && rn(p / 14.0 + cid * 3.7) > 0.84) { crop = 0.35; aux = 1.0; }
      // behind a ring dike the fields run up to the dike; open islands fray out over the last 380 m
      let diked = (fF & 2u) != 0u;
      let fray = ss(select(-380.0, -110.0, diked), -40.0, e);
      if (h2v < fray * 0.75) { m = 16u; crop = 0.45; aux = 0.0; }
      if (h2v < fray * 0.3 && !diked) { m = 17u; crop = 2.8; }
      let isRow = ph >= 0.2 && ph < 0.45; let isLane = ph >= 0.45 && ph < 0.52;
      if (bd < 1.3) {
        g = Fi - 1.0 + min(1.0, bd * 0.85) + 0.15 * (rn(p / 3.0) - 0.5) * ss(0.4, 1.2, bd);
        o.wl = Fi - 0.3; m = 8u; crop = 0.0; wt = 1u; aux = 0.0; wet = 1.0;
        if (ph < 0.2) { m = 9u; crop = 1.6; }                      // reed creeping into one ditch in five
      } else if (bd < 3.5) {
        crop = min(crop, 0.3); wet = 0.6;
        if (m != 17u) { m = 12u; aux = select(0.0, 1.0, rn(p / 9.0) > 0.6); }
        if (ph < 0.2 && bd < 2.4) { m = 9u; crop = 2.0; }
      } else if (isLane && bd < 6.0) {
        // a grassed field lane: two bare wheel ruts, grass between and beside them (not a bare slab)
        m = 6u; crop = 0.2; aux = 0.0;
        let rt = abs(bd - 4.75);
        if (abs(rt - 0.75) < 0.18) { m = 7u; crop = 0.0; g -= 0.1; if (rn(p / 6.0) > 0.85) { o.wl = g + 0.05; wt = 1u; } }
      }
      // ditch at a distance: a box-filtered water line instead of geometry
      wcov = select(0.0, clamp(1.2 / s, 0.0, 1.0) * clamp(1.0 - (bd - 0.6) / (s * 0.7), 0.0, 1.0), s >= 2.0);
      if (s >= 2.0 && bd < 1.3) { g = Fi; m = 12u; crop = 0.3; o.wl = -1e4; wt = 0u; }
      gBdOut = bd; gRowOut = select(0.0, 1.0, isRow);
    }
  } else {
    // ---------------- the wild
    var ridge = rfbm(p / 2600.0 + 11.0) + clamp((-p.x - 15000.0) / 40000.0, 0.0, 0.3);
    var wetv = rfbm(p / 900.0 + 3.0);
    let creekOn = l.y < meander(l.x) - 60.0 && l.y > -14000.0 && l.x > -3000.0 && l.x < 9000.0;
    let kd = select(1e4, abs(l.x - kSc(l.y)), creekOn);
    wetv += 0.12 * (1.0 - ss(0.0, 700.0, min(rv.adc, kd)));
    let fn1 = length((p - vec2f(-5800.0, 16800.0)) / vec2f(6000.0, 5000.0)) + 0.3 * (rfbm(p / 1500.0) - 0.5);
    let inFN = 1.0 - ss(0.85, 1.05, fn1);
    let gf = min(length((p - vec2f(12480.0, -83520.0)) / vec2f(9500.0, 5000.0)) + 0.25 * (rfbm(p / 3000.0) - 0.5),
                 length((p - vec2f(43680.0, 5280.0)) / vec2f(9500.0, 3500.0)) + 0.25 * (rfbm(p / 3000.0 + 1.0) - 0.5));
    let inGF = 1.0 - ss(0.9, 1.1, gf);
    ridge -= 0.45 * inFN + 0.6 * inGF;
    let carrT = 0.53 + 0.15 * inFN + 0.12 * inGF;
    if (length((l - vec2f(7300.0, -1700.0)) / vec2f(1800.0, 700.0)) + 0.3 * (rfbm(p / 500.0) - 0.5) < 1.0) { ridge = 1.0; }
    if (length((l - vec2f(1800.0, -1900.0)) / vec2f(1000.0, 900.0)) + 0.3 * (rfbm(p / 450.0 + 2.0) - 0.5) < 1.0) { wetv = 0.75; ridge = 0.0; }
    g = F0 - 0.2 + lev; fld = F0 - 0.2;
    let mere = rfbm(p / 380.0 + 5.0);
    wet = 0.7;
    if (ridge > 0.55) {
      m = select(15u, 14u, rn(p / 350.0) < 0.5); g = F0 + 0.5 + 2.5 * ss(0.55, 0.75, ridge) + lev; fld = g; wet = 0.2;
      kindV = 5u; edgeV = (ridge - 0.55) * 3000.0 + 8.0 * (rn(p / 40.0) - 0.5);
    } else if (wetv > carrT) {
      // wet peat floor, sodden but mostly above the water: black water only in the pools and hollows
      m = 13u; g = F0 - 0.2 + 0.12 * rn(p / 6.0) + lev; o.wl = F0 - 0.25; wt = 2u; wet = 1.0; feat = rn(p / 60.0);
      if (rn(p / 3.2) > 0.5) { g = F0 - 0.15 + 0.25 * rn(p / 1.3) + lev; }   // tussocks
      if (rn(p / 11.0) < 0.22) { g = F0 - 0.4; }                              // hollows of black water
      if (rn(p / 45.0) < 0.18) { g = F0 - 0.7; m = 8u; }                      // carr pools
      kindV = 4u; edgeV = (wetv - carrT) * 1400.0 + 6.0 * (rn(p / 30.0) - 0.5);
    } else if (mere < 0.29 + 0.05 * inFN + 0.06 * inGF - 0.12 * (1.0 - ss(900.0, 2600.0, length(p - vec2f(-2980.0, 19430.0)))) && lev < 0.4) {   // beyond ME1 reed, not more open water
      g = F0 - 0.9 - 0.5 * ss(0.29, 0.2, mere); o.wl = F0 - 0.25; m = 8u; wt = 2u; wet = 1.0; feat = 0.3 + 0.7 * rn(p / 80.0);
    } else if (rn(p / 120.0) < 0.14 * (1.0 - inFN) || lev > 0.5) { m = 16u; crop = 0.5; }   // reed rules the fens
    else { m = 9u; crop = 2.4 + 0.8 * rn(p / 13.0); }
    // mantle of scrub along every wood edge, 5-20 m deep
    if (kindV == 0u && ridge > 0.5) {
      let me = (ridge - 0.55) * 3000.0;
      if (me > -(5.0 + 15.0 * rn(p / 200.0))) { m = 17u; crop = 2.0 + 4.0 * rn(p / 11.0); g = F0 + 0.4 + lev; o.wl = -1e4; wt = 0u; }
    }
    // ME1: a lobed, bitten shore; a reed fringe with gaps on the far side, the grazed foreland on the dike side
    // where a wood meets an island's fields: a mantle of scrub 2-6 m tall, 6-24 m deep, in bays and tongues
    if (kindV == 5u && e < 6.0 + 18.0 * rn(p / 90.0) * rn(p / 23.0 + 3.0)) { m = 17u; crop = 2.0 + 4.0 * rn(p / 11.0); kindV = 0u; g = F0 + 0.4 + lev; }
    let qM = length((p - vec2f(-2980.0, 19430.0)) / vec2f(380.0, 220.0)) + 0.35 * (rfbm(p / 160.0) - 0.5) + 0.16 * (rn(p / 38.0) - 0.5);
    let farSide = islE0(p, l) > 250.0 + 120.0 * rn(p / 200.0);
    // reed islands and tongues in the far half of the mere, so the reed comes in over the water in lobes
    let farHalf = dot(p - vec2f(-2980.0, 19430.0), vec2f(-0.7071, -0.7071)) > 40.0;
    if (qM < 1.0 && !(farHalf && rfbm(p / 110.0 + 2.0) > 0.6 - 0.25 * ss(0.6, 1.0, qM))) { g = F0 - 1.0; o.wl = F0 - 0.25; m = 8u; crop = 0.0; wt = 2u; kindV = 0u; feat = 0.9; }
    else if (qM < 1.0) { m = 9u; crop = 2.2 + 1.1 * rn(p / 9.0); kindV = 0u; o.wl = -1e4; wt = 0u; g = F0 - 0.3; }
    else if (qM < 1.0 + 0.1 + 0.08 * rn(p / 25.0) && farSide && rn(p / 45.0) > 0.3) { m = 9u; crop = 2.3 + 0.9 * rn(p / 9.0); kindV = 0u; o.wl = -1e4; wt = 0u; g = F0 - 0.3; }
    else if (qM < 1.6 && !farSide) { m = 16u; crop = 0.3 + 0.55 * step(0.8, rn(p / 5.0)) * rn(p / 1.7); kindV = 0u; o.wl = -1e4; wt = 0u; g = F0 - 0.15 + lev; }   // rush clumps in the sheep-grazed turf
    // reed clumps standing in the near shallows of ME1, with open water between them (VP1: reed close enough to read)
    if (qM > 0.86 && qM < 1.05 && !farHalf && rfbm(p / 55.0 + 7.0) > 0.56) { m = 9u; crop = 2.3 + 1.0 * rn(p / 7.0); kindV = 0u; o.wl = -1e4; wt = 0u; g = F0 - 0.3; }
    // two alder-carr clumps on islets in ME1, 300 and 420 m out from VP1 (dark masses in the middle ground)
    let qc = min(length((p - vec2f(-2844.0, 19464.0)) / vec2f(48.0, 36.0)), length((p - vec2f(-3058.0, 19514.0)) / vec2f(36.0, 28.0))) + 0.25 * (rn(p / 14.0) - 0.5);
    if (qc < 1.0) { m = 13u; g = F0 - 0.1 + 0.15 * rn(p / 5.0); o.wl = -1e4; wt = 0u; crop = 0.0; kindV = 4u; edgeV = (1.0 - qc) * 40.0; }
    else if (qc < 1.25) { m = 9u; crop = 2.4 + 0.8 * rn(p / 6.0); o.wl = -1e4; wt = 0u; kindV = 0u; g = F0 - 0.3; }   // reed round the islets
    // creeks: K1 fixed, elsewhere a winding network draining fen and carr
    if (creekOn && kd < 4.5) { g = F0 - 1.2 + 0.8 * ss(2.0, 4.5, kd); o.wl = F0 - 0.25; m = 8u; crop = 0.0; wt = 5u; kindV = 0u; }
    else if (kindV != 5u && rn(p / 6000.0 + 3.0) > 0.45 && iK != 0) {
      let cw = 1.5 + 6.0 * rn(p / 3000.0);
      let cd = isoD(p, 2200.0, 40.0);
      if (cd < cw) { g = min(g, F0 - 0.25 - 1.1 * (1.0 - (cd / cw) * (cd / cw))); o.wl = F0 - 0.25; m = 8u; crop = 0.0; wt = 5u; kindV = 0u; }
      else if (cd < cw + 6.0 && m == 9u) { crop = 2.8; }
      if (kindV == 4u) { edgeV = min(edgeV, cd - cw); }
    }
    // a creek through the carr is an edge of the wood: the canopy shell rounds down to it instead of standing as a
    // cliff on each bank (from afar a carr cut by creeks otherwise reads as a comb of rock walls)
    if (creekOn && kindV == 4u) { edgeV = min(edgeV, kd - 4.5); }
  }
  // ---------------- ring dikes and forelands (RD1 on F1's low north-west and west side; whole rings elsewhere)
  if ((fF & 2u) != 0u && e < 60.0 && e > -40.0) {
    var k = 1.0; var hgt = 1.5 + 1.5 * fract(gIS * 7.31);
    var e0 = e;
    if (iK == 0) {
      e0 = islE0(p, l);
      k = ss(0.25, -0.05, (l.y + 1418.0) / 1000.0) * (1.0 - ss(0.2, 0.4, (l.x - 4383.0) / 1700.0)); hgt = 2.2;
    }
    if (iK == 2) { hgt = 1.0; }
    let Fi = F0 + 0.3 + 0.5 * lev;
    // the foreland just outside the dike is kept dry and grazed: peat pools and meres stop 25-45 m short of the toe
    if (k > 0.3 && e0 > 0.0 && e0 < 25.0 + 20.0 * rn(p / 120.0) && wt == 2u) { g = max(g, F0 - 0.15 + 0.1 * rn(p / 4.0)); o.wl = -1e4; wt = 0u; }
    let fw = 30.0 + 50.0 * rn(p / 300.0);
    if (k > 0.3 && e0 > 0.0 && e0 < fw && o.wl < g) { m = 16u; crop = 0.3; kindV = 0u; }
    // where the grazed foreland cuts a wood, that is the wood's edge: the canopy shell rounds down to it
    else if (k > 0.3 && e0 > 0.0 && kindV >= 4u) { edgeV = min(edgeV, e0 - fw); }
    if (k > 0.0 && abs(e0) < 30.0) {
      let crown = Fi + hgt * k + 0.2 * k * (rn(p / 130.0) - 0.5) * 2.0;
      let hd = crown - max(0.0, abs(e0) - 2.0) / 3.0;
      if (hd > g + 0.02) {
        g = hd; crop = 0.35; o.wl = -1e4; wt = 0u; kindV = 0u; aux = 0.0; wcov = 0.0;
        m = select(6u, 7u, abs(e0) < 1.3 && k > 0.6);
        if (m == 7u) {   // cart track: two wheel ruts with puddles, a grass strip between
          let rt = abs(abs(e0) - 0.6);
          if (rt < 0.15) { g -= 0.1; if (rn(p / 5.0) > 0.9) { o.wl = g + 0.04; wt = 1u; } }
          else if (abs(e0) < 0.4) { m = 6u; crop = 0.1; }
        }
        fld = Fi;
      }
    }
  }
  // ---------------- PH1: floor, collecting pool, path, paddock, outfall ditch to K1; generated machine sites
  let dP = length(p - PH1P);
  if (dP < 160.0) {
    let Fi = F0 + 0.3;
    let ad = hdir(60.0); let sp = hdir(240.0);
    let pd = PH1P + hdir(25.0) * 12.5;
    // outfall ditch: stone-lined, from the spout to K1 (about 120 m)
    let sd0 = PH1P + sp * 5.8;
    let odw = segD(p, sd0, K1P).x;
    if (odw < 1.75 && dP > 5.0) {
      let bank = min(g, F0 - 0.15);
      g = min(g, select(F0 - 1.1, bank - 0.3, odw > 1.2)); o.wl = F0 - 0.4; m = select(8u, 21u, odw > 1.1); wt = 5u; crop = 0.0; kindV = 0u; feat = 0.9;
    }
    // paddock pad: level with the tower floor, eased into the dike over a few metres (no cut walls)
    let pe = length((p - pd) / vec2f(5.0, 4.5));
    if (pe < 1.9) { g = mix(Fi, g, ss(1.05, 1.9, pe)); if (pe < 1.0) { m = select(19u, 16u, rn(p / 2.5) > 0.55); crop = 0.15; o.wl = -1e4; wt = 0u; kindV = 0u; } }
    let pa = segD(p, PH1P + ad * 6.0, pd - hdir(25.0) * 4.0).x;
    if (pa < 0.9) { m = 19u; crop = 0.0; }
    let cp = PH1P + ad * 9.5;
    let pq = p - cp; let pr = vec2f(dot(pq, ad), dot(pq, vec2f(-ad.y, ad.x)));
    if (length(pr / vec2f(3.0, 4.0)) < 1.0) { g = Fi - 1.2 + 0.5 * length(pr / vec2f(3.0, 4.0)); o.wl = Fi - 0.5; m = 8u; wt = 1u; crop = 0.0; kindV = 0u; feat = 0.95; }
    // the lean-to's footprint on the north side (6 x 3.6 m) is level with the floor; the dike runs on up to the walls
    let lq = p - (PH1P + hdir(0.0) * 6.8);
    let le = length(vec2f(lq.x / 3.6, lq.y / 2.4));
    if (le < 1.8 && o.wl < -1e3) { g = mix(Fi, g, ss(1.0, 1.8, le)); }
    if (dP < 7.5) {
      let fl = Fi;
      let t = ss(5.6, 7.5, dP);
      if (o.wl < -1e3 || dP < 5.6) { g = mix(fl, g, t); }   // the pool and the outfall keep their beds if (dP < 5.6) { m = 19u; crop = 0.0; o.wl = -1e4; wt = 0u; aux = select(0.0, 1.0, abs(dP - 3.0) < 0.45); kindV = 0u; }
    }
    if (dP < 7.5 || le < 1.8) { fld = Fi; }
  }
  if (gMS.z > -0.5 && iK == 100 && length(p - gMS.xy) < 7.5) {
    let fl = F0 + 0.3 + 0.5 * lev;
    let t = ss(5.6, 7.5, length(p - gMS.xy)); g = mix(fl, g, t); if (t < 0.01) { m = 19u; crop = 0.0; o.wl = -1e4; wt = 0u; kindV = 0u; }
  }
  // ---------------- the shore band: ridge, reed, salt marsh (wide lagoon mosaic in the marsh bay), mudflat, sea
  let inBay = p.x > 55000.0 && p.x < 125000.0 && p.y > 0.0 && p.y < 38000.0;
  if (sd > -780.0) {
    let rgate = rn(p / 4000.0) > 0.3 || length(p - vec2f(59280.0, 12480.0)) < 5000.0;
    let rw = 12.0 + 18.0 * rn(p / 700.0);
    // near VP5 the reed band is narrow (120-180 m) and the ridge crown stands on the spec's point, so the marsh, its
    // creeks and lagoons open out below the ridge instead of hiding behind the reed tops
    let nR5 = 1.0 - ss(1500.0, 4000.0, length(p - vec2f(59280.0, 12480.0)));
    let rc = -705.0 + 27.0 * (1.0 - ss(300.0, 1500.0, length(p - vec2f(59280.0, 12480.0))));
    let reedIn = -640.0; let reedOut = mix(-230.0 + 150.0 * (rn(p / 1800.0) - 0.5), -600.0 + 30.0 * rn(p / 300.0), nR5);   // near VP5 only a 40-70 m reed fringe at the ridge foot, in clumps
    // around VP5 the marsh is narrower and opens into lagoons, so lagoon and sea reach the horizon seen from the ridge
    let nV5 = 1.0 - ss(3000.0, 8000.0, length(p - vec2f(59280.0, 12480.0)));
    let rV5 = 1.0 - ss(300.0, 1500.0, length(p - vec2f(59280.0, 12480.0)));
    let marshOut = mix(select(900.0 + 1500.0 * rn(p / 5000.0), 6500.0 + 1500.0 * rn(p / 6000.0), inBay), -120.0 + 220.0 * rn(p / 2000.0), nV5);   // near VP5 the marsh is 500-750 m wide: the sea lies across the whole horizon
    let mudOut = marshOut + mix(100.0 + 400.0 * rn(p / 2500.0), 40.0 + 60.0 * rn(p / 2500.0), nV5);
    kindV = 0u; o.wl = -1e4; wt = 0u; crop = 0.0; aux = 0.0; feat = 0.0; wcov = 0.0;
    if (sd < reedIn) {
      if (rgate && abs(sd - rc) < rw) { g = F0 + 0.4 + (1.0 + 0.8 * rn(p / 900.0) + 3.0 * rV5) * (1.0 - pow((sd - rc) / rw, 2.0)); m = select(18u, 16u, rn(p / 7.0) > 0.45); crop = 0.25; wet = 0.1; }
      else { g = max(g, F0 - 0.1); }
      fld = F0;
    } else if (sd < reedOut) {
      g = 0.65 + 0.1 * rn(p / 30.0); m = 9u; crop = mix(2.6 + 0.6 * rn(p / 11.0), 1.6 + 0.5 * rn(p / 11.0), nV5); wet = 1.0; fld = 0.6;
      if (rn(p / 90.0) > 0.74) { crop = 0.0; g = 0.3; o.wl = 0.5; m = 8u; wt = 1u; }
      if (nR5 > 0.5 && rfbm(p / 40.0 + 3.0) < 0.55) { m = 10u; crop = 0.1; g = 0.62; o.wl = -1e4; wt = 0u; aux = select(0.0, 0.5, rn(p / 18.0) > 0.45); }   // gaps of marsh and lavender between the clumps
    } else if (sd < marshOut) {
      g = 0.6 + 0.08 * rn(p / 20.0); m = 10u; crop = 0.1; wet = 0.9; fld = 0.6;
      let ln = rn(p / 35.0); aux = select(0.0, 0.5, ln > 0.64 - 0.08 * nR5 + 0.1 * (rn(p / 6.0) - 0.5));   // sea lavender in drifts, more of it below the ridge
      let sea = clamp((sd - reedOut) / max(marshOut - reedOut, 1.0), 0.0, 1.0);
      let cw = (1.5 + 13.0 * sea) * (1.0 + 1.5 * nV5) + 3.0 * nR5;   // near VP5 the first creeks are 5-8 m wide, readable from the ridge
      let cd = isoD(p, 900.0 + 600.0 * sea, 20.0);
      if (cd < cw) { g = 0.6 - 0.4 - 1.0 * (1.0 - (cd / cw) * (cd / cw)) * (0.6 + sea); o.wl = 0.05; m = 8u; wt = 6u; crop = 0.0; }
      else if (cd < cw + 4.0) { aux = 0.75; }
      else if (cd < cw + 10.0 && ln < 0.3) { aux = 1.0; m = 10u; }
      if ((inBay && rfbm(p / 2500.0 + 9.0) < 0.36 + 0.22 * sea + 0.12 * nV5) || (nV5 > 0.3 && rfbm(p / 650.0 + 4.0) < 0.28 + 0.3 * sea)) { g = -0.3 - 0.6 * sea; o.wl = 0.0; m = 8u; wt = 6u; crop = 0.0; }
    } else if (sd < mudOut) { g = 0.2 - (sd - marshOut) / (mudOut - marshOut) * 0.7; o.wl = 0.0; m = 8u; wt = 4u; wet = 1.0; fld = 0.0; }
    else { g = -0.5 - min((sd - mudOut) * 0.004, 7.5); o.wl = 0.0; m = 8u; wt = 4u; fld = 0.0; }
  }
  // ---------------- rivers: natural banks, inner-bend bars and shallows, cut banks, reed fringe
  if (sd < 1500.0) {
    let hw = rv.hw; let u = rv.u;
    let rwl = select(F0 - 0.2, 0.05, sd > -400.0);
    if (rv.adc < hw) {
      let dep = 2.8 * (1.0 - ss(-0.2, 1.0, u)) * ss(-1.0, -0.85, u) + 0.25 * (1.0 - ss(0.6, 1.0, u));
      o.wl = rwl; g = rwl - max(dep, 0.05) - 0.05 * rn(p / 9.0); m = 8u; crop = 0.0; wt = 3u; kindV = 0u; aux = 0.0; wcov = 0.0;
    } else if (u > 0.0 && rv.adc < hw * 1.7) {
      g = F0 - 0.15 + 0.2 * (rv.adc / hw - 1.0); o.wl = -1e4; m = select(8u, 22u, rv.adc > hw * 1.25); crop = 0.0; wt = 0u; kindV = 0u; wet = 0.9;
    } else if (rv.adc < hw * 1.7 + 10.0 + 10.0 * rn(p / 150.0) && e > -10.0 && m != 7u && m != 6u) {
      // reed fringe 10-20 m wide on both banks, in front of the carr and wood too, with gaps of grazed bank
      let fw = hw * 1.7 + 10.0 + 10.0 * rn(p / 150.0);
      m = 9u; kindV = 0u; o.wl = -1e4; wt = 0u; let b = min(rv.adc - hw * select(1.0, 1.7, u > 0.0), fw - rv.adc);
      if (rn(p / 70.0) > 0.25) { crop = (2.6 + 0.6 * rn(p / 9.0)) * ss(0.0, 1.5, b); }   // a reed wall standing at the bank, not a ramp else { m = 16u; crop = 0.4; }
      g = max(g, F0 - 0.15);
    }
  }
  // ---------------- GW1's tidal creek
  if (abs(p.x - 59800.0) < 3000.0 && abs(p.y - 12800.0) < 2500.0) {
    let cd = polyD(p, GWC0, GWCN).x;
    let cw = 6.0;
    if (cd < cw) { g = min(g, -0.2 - 0.6 * (1.0 - (cd / cw) * (cd / cw))); o.wl = 0.1; m = 8u; wt = 6u; crop = 0.0; kindV = 0u; }
    else if (cd < cw + 3.0) { m = 8u; crop = 0.0; g = min(g, 0.45); }
    // the reed is cut back round the wheel and shed (grazed bank), so the wheel stands clear from the ridge
    else if (length(p - vec2f(59404.0, 12440.0)) < 45.0 + 15.0 * rn(p / 30.0) && m == 9u) { m = 16u; crop = 0.3; }
  }
  // ---------------- final: shell kind, canopy, colour
  o.h = g; o.mat = m; o.wtype = wt; o.aux = aux; o.feat = feat; o.wet = wet; o.base = max(g - fld, 0.0);
  if (o.wl > g - 0.01) { o.wet = 1.0; } else { o.wl = -1e4; }
  o.wcov = wcov;
  if (kindV >= 4u) {
    // the edge distance also counts the river banks and the island edges that cut the wood, so the canopy shell
    // rounds off there instead of standing as a cliff
    o.kind = kindV; o.edge = min(edgeV, min(rv.adc - rv.hw * 1.7 - 22.0, max(e, -e) - 4.0));
    let cn = canopy(p, kindV, s);
    o.veg = cn.x; o.crown = cn.y;
  } else {
    // reed tops are ragged (plume tufts and lodged patches), so a reed bed seen from the side has no flat top
    // and far away the beds break into clumps of a few texels, so a distant reed bed has no smooth plateau top
    o.veg = select(crop, crop * (0.78 + 0.4 * rn(p / 2.3)) * (0.9 + 0.15 * rn(p / 11.0)) * (0.8 + 0.3 * rn(p / max(2.4 * s, 12.0) + 17.0)), m == 9u);
    if (m == 1u || m == 2u || m == 3u || (m == 5u && crop > 0.3)) { o.kind = 1u; }
    else if (m == 9u && crop > 1.2) { o.kind = 2u; }
    else if (m == 17u) { o.kind = 3u; }
  }
  o.alb = albedo(m, aux, p, s, o.veg);
  return o;
}
var<private> gBdOut: f32; var<private> gRowOut: f32; var<private> gSd: f32;
// canopy top above the ground: the same trees the near-tree pass places (ADR 0010), max over the crowns
// crown tops: the highest crown over p (fill 0.62 H between crowns); on coarse texels the mean crown height of the
// 3 x 3 cells instead, so the far canopy is a soft rolling surface, not a saw of point samples
fn canopy(p: vec2f, kind: u32, s: f32) -> vec2f {
  let c = vec2i(floor(p / TCELL));
  var best = 0.0; var hid = 0.0; var mean = 0.0; var wsum = 1e-4;
  for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) {
    let t = treeCell(c + vec2i(i, j), kind);
    let d = length(p - t.xy);
    let top = t.z * (1.0 - 0.3 * (d / t.w) * (d / t.w));
    // the mean crown height is weighted smoothly by distance to each tree (zero by 9 m, beyond the 3 x 3 search),
    // so it is continuous: a per-cell mean steps at every 7 m cell border, which stands up as ribs and walls
    let wk = max(0.0, 1.0 - d / 9.0); mean += t.z * 0.86 * wk * wk; wsum += wk * wk;
    if (d < t.w && top > best) { best = top; hid = treeU(c + vec2i(i, j)); }
  } }
  mean /= wsum;
  let fill = mean * 0.72;
  // far away the crowns merge into groups: lumps of about 20 m (the same scale on every level, so the shell's height
  // fraction agrees between levels), each group its own height, so a far wood has a broken, lumpy skyline, never a
  // smooth rolling hill
  let gw = 20.0;
  let grp = 0.76 + 0.4 * rn(p / gw + 31.0);
  // near the instanced trees the crowns still show as domes, at half height over the smooth mean: a wet wood mixes
  // 5 m willow and 18 m alder, and full domes sampled a few metres apart stand up as spikes
  return vec2f(mix(0.5 * max(best, fill) + 0.5 * mean * grp, mean * grp, ss(0.5, 2.5, s)), hid);
}
fn albedo(m: u32, aux: f32, p: vec2f, s: f32, veg: f32) -> vec3f {
  let n1 = rn(p / 23.0); let n2 = rn(p / 4.0);
  var c = P_MEADOW;
  switch m {
    case 0u: { c = mix(P_MEADOW, P_TUSSOCK, n1 * 0.6); }
    case 1u: { c = mix(P_GRAIN_GREEN, P_GRAIN_RIPE, 0.15 * n1); }
    case 2u: { c = mix(P_GRAIN_RIPE, P_STUBBLE, 0.25 * n1); if (aux > 0.5) { c = mix(c, P_STUBBLE, 0.5); } }
    case 3u: { c = mix(mix(P_FLAX_LEAF, P_GRAIN_GREEN, 0.35), P_FLAX_BLOOM, aux * 0.12) * 0.82; }   // flowers among green stems: a blue tinge, not a lake
    case 5u: { c = select(mix(P_MEADOW, P_GRAIN_GREEN, 0.4), mix(P_STUBBLE, P_MEADOW, 0.78) * 0.9, aux > 0.5); }   // mown hay: green regrowth with a little straw
    case 6u: { c = P_DIKE; }
    case 7u: { c = P_TRACK; }
    case 8u: { c = P_MUD; }
    case 9u: { c = P_REED; }
    case 10u: { c = select(P_SALT, mix(P_SALT, P_LAVENDER, 0.4 + 0.25 * n2), aux == 0.5); if (aux == 0.75) { c = P_PURSLANE; } if (aux == 1.0) { c = P_GLASSWORT; } }
    case 12u: { c = select(P_MARGIN, P_SEDGE, aux > 0.5); }
    case 13u: { c = mix(P_SEDGE, P_PEAT, 0.3); }
    case 14u: { c = mix(P_OAK, P_MUD, 0.5); }
    case 15u: { c = mix(P_BEECH, P_MUD, 0.6); }
    case 16u: { c = mix(P_TUSSOCK, P_SEDGE, n2) * (0.8 + 0.35 * rn(p / 17.0)); if (rn(p / 2.2) > 0.74) { c = mix(c, P_SCRUB, 0.6); } }   // grazed: rush tufts, trodden and lush patches
    case 17u: { c = P_SCRUB; }
    case 18u: { c = mix(P_SAND, P_SHELL, 0.4 * n2); }
    case 19u: { c = P_FLOOR; if (aux > 0.5) { c = P_FLOOR * 0.75; } }
    case 20u: { c = P_GREEN; }
    case 21u: { c = P_STONEFOOT; }
    case 22u: { c = P_SAND; }
    default: { c = P_MEADOW; }
  }
  return c * (0.9 + 0.2 * n2);
}
`;

export const W_GEN = (head) => head + PAL_WGSL + FLORA_WGSL + W_LOWLAND;
export const W_REGIONLOOK = PAL_WGSL + FLORA_WGSL + SPECIES_WGSL;

// which tree stands in a 7 m cell (near/edge tree pass and the player's trunk probe): wood and carr trees from
// the canopy hash, mantle shrubs, pollard willows moved onto the margin of one ditch edge in four, single alders
// and willow scrub in the fen (about one per 1.5 ha)
export const W_TREES = /*wgsl*/`
struct TreeR { a: vec4f, b: vec4f }
fn bdAt(q: vec2f) -> f32 { var cid: vec2f; return vor((q + warpW(q)) / CELL, &cid) * CELL; }
fn treeAt(c: vec2i) -> TreeR {
  var r: TreeR; r.a = vec4f(0.0); r.b = vec4f(0.0);
  let h = h2u(c.x, c.y);
  var p = (vec2f(c) + vec2f(u2f(h), u2f(pcg(h))) * 0.7 + 0.15) * TCELL;
  if (length(p - PH1P) < 32.0 || length(p - vec2f(59404.0, 12440.0)) < 45.0) { return r; }
  var g = gen(p, 0.25);
  var sp = 99u; var fl = 0u;
  if (g.kind >= 4u && g.edge > 0.0) {
    sp = treeSp(g.kind, treeU(c)); fl = select(0u, 1u, g.edge > 25.0);
    if (sp >= 9u) { fl = fl | 4u; }
  } else if (g.kind == 3u && g.mat == 17u) {
    if (u2f(pcg(h + 5u)) < 0.55) { sp = select(9u, 6u, u2f(pcg(h + 11u)) < 0.15); fl = 4u; }
  } else if (gBdOut < 8.0 && gRowOut > 0.5) {
    var cid: vec2f;
    let b0 = vor((p + warpW(p)) / CELL, &cid) * CELL;
    let other = gCid2;
    if (cid.x + cid.y * 997.0 < other.x + other.y * 997.0) {
      let gr = vec2f(bdAt(p + vec2f(0.5, 0.0)) - b0, bdAt(p + vec2f(0.0, 0.5)) - b0);
      let p2 = p - normalize(gr + vec2f(1e-6)) * (b0 - 2.4);
      let g2 = gen(p2, 0.25);
      if (g2.mat == 12u && u2f(pcg(h + 6u)) < 0.85) { sp = 7u; p = p2; g = g2; }
    }
  } else if ((g.mat == 9u || g.mat == 16u) && g.kind != 1u && gSd < -800.0 && u2f(pcg(h + 7u)) < 0.0045) {
    sp = select(6u, 5u, u2f(pcg(h + 8u)) < 0.5);
  }
  if (sp == 99u) { return r; }
  if (g.wl > g.h + 0.7 || (g.wtype == 3u && g.wl > g.h - 0.05) || g.mat == 6u || g.mat == 7u || g.mat == 19u || g.mat == 21u) { return r; }
  r.a = vec4f(p.x, g.h, p.y, treeH(sp, u2f(pcg(h + 2u))));
  r.b = vec4f(f32(sp), u2f(pcg(h + 9u)), f32(fl), 0.0);
  return r;
}
`;
