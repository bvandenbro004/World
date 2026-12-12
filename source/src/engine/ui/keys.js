// ============================================================================
// Command keys (M map, H stats, F flight, E use, R whistle, B test, C centre) go by the letter printed on the
// key (e.key), so they follow the keyboard layout: on AZERTY the key labelled M sends code 'Semicolon', and
// e.code 'KeyM' is the comma key. Steering keys (WASD, Q/E, Space, C descend) stay physical (e.code).
// A layout that types no Latin letter there (Cyrillic, Greek…) falls back to the physical key.
// ============================================================================
export const keyIs = (e, letter) => e.key.length === 1 && e.key.toLowerCase() === letter
  || (e.code === 'Key' + letter.toUpperCase() && !/^[\x20-\x7e]$/.test(e.key));
