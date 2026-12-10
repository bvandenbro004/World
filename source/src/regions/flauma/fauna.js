// ============================================================================
// Flauma draught animals (build spec item 34, K6): body plans for the quadruped builder. Ox coats #7B6248 and
// #A08C70 (mixed per animal), horse #5C4030; sizes from item 34. Horn colour is not in the spec: a plain pale horn.
// ============================================================================
export const PLANS = [
  { name: 'ox', L: 2.5, Hw: 1.4, barrel: 0.42, neck: 0.55, neckUp: -0.08, head: 0.55, horns: true, horn: '#B8AE98', legR: 0.075, stride: 1.5, coat: ['#7B6248', '#A08C70'], tuft: '#3A2E24' },
  { name: 'horse', L: 2.2, Hw: 1.55, barrel: 0.34, neck: 0.75, neckUp: 0.18, head: 0.6, horns: false, legR: 0.055, stride: 1.8, coat: ['#5C4030', '#5C4030'], mane: '#2E2219', tuft: '#2E2219' },
];
export const OX = 0, HORSE = 1;
