// ============================================================================
// Flauma draught animals (build spec item 34, K6): body plans for the quadruped builder. Ox coats #7B6248 and
// #A08C70 (mixed per animal), horse #5C4030; sizes from item 34. Horn colour is not in the spec: a plain pale horn.
// ============================================================================
export const PLANS = [
  { name: 'ox', L: 2.5, Hw: 1.4, barrel: 0.42, neck: 0.55, neckUp: -0.08, head: 0.55, horns: true, horn: '#B8AE98', legR: 0.075, stride: 1.5, coat: ['#7B6248', '#A08C70'], tuft: '#3A2E24' },
  { name: 'horse', L: 2.2, Hw: 1.55, barrel: 0.34, neck: 0.75, neckUp: 0.18, head: 0.6, horns: false, legR: 0.055, stride: 1.8, coat: ['#5C4030', '#5C4030'], mane: '#2E2219', tuft: '#2E2219' },
];
export const OX = 0, HORSE = 1;

// WORLD-46 (proposal, the build spec left the colours open): the player's traveller in muted earth colours, and the
// hippogriff, classic form: grey-brown feathers fading into a dun coat with dark points
export const TRAVELLER = { cloak: '#5B5243', cloakIn: '#463E33', tunic: '#7A6A52', trousers: '#4E463B', boots: '#3B3128', belt: '#2F2620', skin: '#B48A6C', hair: '#4A3A2C', pack: '#6E5A42', roll: '#8C7D62', strap: '#3A2F25' };
export const HIPPOGRIFF = { feather: '#7A6F63', featherDark: '#4F463D', featherPale: '#A89B88', coat: '#B0946A', points: '#3F352C', beak: '#C8A55A', talon: '#2A2622', scale: '#B99648', eye: '#D9A13A', tail: '#3A3029' };
