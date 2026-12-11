// ============================================================================
// WORLD-14 viewpoints (build spec section G) and the benchmark route. Positions are the greybox's snapped points;
// "snap" finds the nearest point of that kind within 300 m (and >= 6 m from trunks). Headings: 0 = north,
// clockwise. "aim" [x, z, deg]: after snapping, turn so that this point stands deg left of centre (the spec's
// framing of PH1 and GW1), so a snap of a few metres does not swing the landmark out of place. The drive of PH1 is phased (K6) so that at VP2's screenshot, about 2 s after the jump, an ox walks
// in the arch.
// ============================================================================
export const VIEWS = [
  { name: 'Over the wild fen', x: -2694, z: 19724, head: 315, pitch: 3, sun: [285, 17.5], clock: 18, weather: 'golden', wind: [270, 6], snap: 'dike' },
  { name: 'The farm island and its pump-house', x: -3386, z: 21293, head: 243, pitch: 3, sun: [200, 35], clock: 12.5, weather: 'grey', wind: [225, 7], snap: 'field', archAt: 2, aim: [-3516, 21368, 3], ring: [-3516, 21368, 135, 165], crops: true },
  { name: 'Misty morning on the ring dike', x: -3485, z: 21167, head: 197, pitch: 1, sun: [58, 4], clock: 4.42, weather: 'mist', wind: [90, 1], snap: 'dike', aim: [-3516, 21368, 8] },
  { name: 'The forest edge', x: -760, z: 19460, head: 325, pitch: 4, sun: [255, 41], clock: 15.5, weather: 'bright', wind: [247.5, 5], snap: 'field' },
  { name: 'Salt marsh from the shore ridge', x: 59280, z: 12480, head: 95, pitch: 1, sun: [296, 9], clock: 19, weather: 'golden', wind: [270, 5], snap: 'ridge', aim: [59404, 12440, 23] },
  { name: 'Wading in the river into the wild', x: -3683, z: 24072, head: 228, pitch: 1, sun: [152, 60], clock: 11, weather: 'bright', wind: [247.5, 5], snap: 'river' },
];
// extra captures for the visual critic (K6): PH1's arch from about 30 m on the island side
export const ARCH_CLOSE = { name: 'PH1 arch close-up', x: -3516 + Math.sin(Math.PI / 3) * 30, z: 21368 - Math.cos(Math.PI / 3) * 30, head: 240, pitch: 6, sun: [200, 35], clock: 12.5, weather: 'grey', wind: [225, 7], snap: null, archAt: 2 };

// benchmark legs (section G): VP1 north-west over FN1 at 60 m/s for 6 km, 40 m above the fen; back across F1 and
// along the south edge of W1 at 30 m (canopy height); then VP4 and VP6, held 10 s each. `weather`: fly in the
// light of that viewpoint
const NW = [-Math.SQRT1_2, -Math.SQRT1_2];
const P0 = [-2694, 19724], P1 = [P0[0] + NW[0] * 6000, P0[1] + NW[1] * 6000];
export const ROUTE = [
  { name: 'fen', pts: [P0, P1], alt: 40, speed: 60, weather: 0 },
  { name: 'canopy', pts: [P1, [-2000, 20500], [-869, 20074], [1805, 17666]], alt: 30, speed: 60, weather: 0 },
  { name: 'vp4', view: 3, hold: 10 },
  { name: 'vp6', view: 5, hold: 10 },
];

// K6: PH1's drive angle is theta0 + omega * clock (clock in s of solar time); at VP2's clock + 2 s the ox of sweep 0
// is mid-arch (local -z, theta = pi/2)
export const DRIVE_OMEGA = 0.6 / 3;
export const PH1_THETA0 = Math.PI / 2 - DRIVE_OMEGA * (VIEWS[1].clock * 3600 + VIEWS[1].archAt);
