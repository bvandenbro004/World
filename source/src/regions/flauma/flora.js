// ============================================================================
// Flauma plants (WORLD-14 items 21-33, P14-12): the woody species the woody-plant builder makes, which land cover
// grows which, heights and crown sizes. Ash and hornbeam are drawn as tints of oak and beech, birch bark pale grey,
// holly darker than the mantle (the region spec gives no hex for them; plainest choice, listed in the report).
// The WGSL half decides, from the engine's integer hash, which tree stands in each 7 m cell (ADR 0010): the same
// function feeds the canopy shell in the generator and the near/edge tree pass, so the hand-over does not jump.
// ============================================================================
// species ids
export const SP = { oak: 0, beech: 1, ash: 2, veteran: 3, birch: 4, alder: 5, greyWillow: 6, pollard: 7, poplar: 8, shrub: 9, snag: 10, log: 11, holly: 12 };
export const NSP = 13;
// builder parameters (heights normalised to 1): crown base, crown width/height, lobes, stems, bark and leaf colours
export const SPECIES = [
  { name: 'oak', base: 0.32, wid: 0.62, lobes: 7, stems: 1, trunk: 0.035, bark: '#4A443A', leaf: '#4A5A2E', form: 'round', limbs: 4 },
  { name: 'beech', base: 0.3, wid: 0.5, lobes: 6, stems: 1, trunk: 0.03, bark: '#6E6A60', leaf: '#5A6B32', form: 'round', limbs: 3 },
  { name: 'ash', base: 0.36, wid: 0.5, lobes: 6, stems: 1, trunk: 0.028, bark: '#5E5A50', leaf: '#56662F', form: 'open', limbs: 3 },
  { name: 'veteran oak', base: 0.22, wid: 0.85, lobes: 9, stems: 1, trunk: 0.075, bark: '#433D33', leaf: '#465628', form: 'round', limbs: 5 },
  { name: 'birch', base: 0.35, wid: 0.36, lobes: 5, stems: 1, trunk: 0.02, bark: '#C9C5BA', leaf: '#62733A', form: 'open', limbs: 2 },
  { name: 'alder', base: 0.3, wid: 0.42, lobes: 6, stems: 3, trunk: 0.022, bark: '#4C4840', leaf: '#4F5E36', form: 'conic', limbs: 2 },
  { name: 'grey willow', base: 0.12, wid: 0.95, lobes: 6, stems: 5, trunk: 0.03, bark: '#5A5648', leaf: '#6A7848', form: 'bush', limbs: 0 },
  { name: 'pollard willow', base: 0.38, wid: 0.75, lobes: 5, stems: 1, trunk: 0.085, bark: '#5B554A', leaf: '#8A9670', form: 'pollard', limbs: 0 },
  { name: 'poplar', base: 0.12, wid: 0.2, lobes: 5, stems: 1, trunk: 0.016, bark: '#6A675C', leaf: '#5C6E3E', form: 'column', limbs: 0 },
  { name: 'mantle shrub', base: 0.05, wid: 1.2, lobes: 5, stems: 4, trunk: 0.03, bark: '#4A443A', leaf: '#4E5A34', form: 'bush', limbs: 0 },
  { name: 'dead snag', base: 1, wid: 0.3, lobes: 0, stems: 1, trunk: 0.05, bark: '#6B6356', leaf: '#000000', form: 'snag', limbs: 3 },
  { name: 'fallen log', base: 1, wid: 0, lobes: 0, stems: 1, trunk: 0.4, bark: '#5A5246', leaf: '#000000', form: 'log', limbs: 0 },
  { name: 'holly', base: 0.15, wid: 0.55, lobes: 5, stems: 1, trunk: 0.03, bark: '#5E5C54', leaf: '#33452A', form: 'conic', limbs: 0 },
];

export const FLORA_WGSL = /*wgsl*/`
const TCELL: f32 = 7.0;
fn treeU(c: vec2i) -> f32 { return u2f(pcg(h2u(c.x, c.y) + 1u)); }
// which species grows in a cell: kind 4 wet wood (alder carr), 5 wood on the higher ground, 3 mantle and scrub
fn treeSp(kind: u32, u: f32) -> u32 {
  if (kind == 5u) {
    if (u < 0.40) { return 0u; } if (u < 0.72) { return 1u; } if (u < 0.84) { return 2u; } if (u < 0.87) { return 3u; }
    if (u < 0.91) { return 4u; } if (u < 0.95) { return 12u; } return 10u;
  }
  if (kind == 4u) {
    if (u < 0.66) { return 5u; } if (u < 0.80) { return 4u; } if (u < 0.93) { return 6u; } if (u < 0.97) { return 10u; } return 11u;
  }
  return 9u;
}
fn treeH(sp: u32, v: f32) -> f32 {
  switch sp {
    case 0u: { return 22.0 + 6.0 * v; } case 1u: { return 25.0 + 7.0 * v; } case 2u: { return 22.0 + 6.0 * v; } case 3u: { return 18.0 + 5.0 * v; }
    case 4u: { return 13.0 + 5.0 * v; } case 5u: { return 12.0 + 8.0 * v; } case 6u: { return 5.0 + 3.0 * v; } case 7u: { return 6.0 + 2.0 * v; }
    case 8u: { return 20.0 + 10.0 * v; } case 9u: { return 2.0 + 4.0 * v; } case 10u: { return 8.0 + 6.0 * v; } case 11u: { return 0.8; }
    default: { return 6.0 + 3.0 * v; }
  }
}
fn crownR(sp: u32, H: f32) -> f32 {
  switch sp {
    case 0u: { return 0.31 * H; } case 1u: { return 0.25 * H; } case 2u: { return 0.25 * H; } case 3u: { return 0.42 * H; }
    case 4u: { return 0.18 * H; } case 5u: { return 0.21 * H; } case 6u: { return 0.48 * H; } case 7u: { return 0.38 * H; }
    case 8u: { return 0.1 * H; } case 9u: { return 0.6 * H; } case 10u: { return 0.5; } case 11u: { return 0.5; }
    default: { return 0.28 * H; }
  }
}
// the tree of a 7 m cell: position (world xz), height, crown radius
fn treeCell(c: vec2i, kind: u32) -> vec4f {
  let h = h2u(c.x, c.y);
  let j = vec2f(u2f(h), u2f(pcg(h))) * 0.7 + 0.15;
  let sp = treeSp(kind, treeU(c));
  let H = treeH(sp, u2f(pcg(h + 2u)));
  return vec4f((vec2f(c) + j) * TCELL, H, crownR(sp, H));
}
`;

const linH = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const v3 = (h) => `vec3f(${linH(h).map((x) => x.toFixed(4)).join(', ')})`;
// leaf and bark colour by species, for the canopy shell and the tree shading
export const SPECIES_WGSL = `fn leafCol(sp: u32) -> vec3f { switch sp { ${SPECIES.map((s, i) => `case ${i}u: { return ${v3(s.leaf)}; }`).join(' ')} default: { return vec3f(0.05); } } }
fn barkCol(sp: u32) -> vec3f { switch sp { ${SPECIES.map((s, i) => `case ${i}u: { return ${v3(s.bark)}; }`).join(' ')} default: { return vec3f(0.05); } } }
`;
