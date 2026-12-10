// ============================================================================
// Flauma weather states (build spec item 38; region spec, Light and sky over the lowland), as static ADR 0006
// climate inputs. Sun direction comes from the viewpoint; light levels are linear radiance, tuned against the
// palette so a lit meadow reads near #6E7B45.
// ============================================================================
const lin = (h, k = 1) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * k; });
const base = { direct: true, interior: 0.18, bounce: 0.25, glow: 0.5, mist: 0, mistDepth: 3, clear: 2000, exposure: 1 };
export const CLIMATE = {
  // clear, a few high thin clouds; visibility ~40 km with soft haze beyond 6-8 km; sun warm #FFD9A0
  golden: { ...base, name: 'golden afternoon', sunCol: lin('#FFD9A0', 3.4), sky: lin('#7F9CC0', 0.62), zen: lin('#6F93BE', 1.0), hor: lin('#E0D2B6', 1.05),
    cloudCol: lin('#D8D2C4'), cover: 0.2, cloudType: 0, cloudBase: 7000, vis: 40000, clear: 6500, hazeCol: [1.0, 0.88, 0.72], glow: 1.6, windFrom: 270, windSpeed: 6, exposure: 1.0 },
  // unbroken low cloud at 300-600 m, underside #8E9497; no direct sun; visibility ~10 km; ground damp
  grey: { ...base, name: 'grey day', direct: false, sunCol: [0.0, 0.0, 0.0], sky: lin('#A4A9AB', 1.25), zen: lin('#9DA3A6', 1.05), hor: lin('#A9AEB0', 1.08),
    cloudCol: lin('#8E9497', 1.15), cover: 1, cloudType: 1, cloudBase: 450, vis: 10000, clear: 400, hazeCol: [1, 1, 1], glow: 0, windFrom: 225, windSpeed: 7, exposure: 1.15 },
  // radiation mist from the ground to 2-4 m, dense below 1.5 m, thin at dike-crown eye height; pale sky; calm
  mist: { ...base, name: 'misty morning', sunCol: lin('#F2D7B0', 2.2), sky: lin('#9FB3C8', 0.7), zen: lin('#8FA9C4', 0.95), hor: lin('#D9D6CC', 1.05),
    cloudCol: lin('#E0DCD2'), cover: 0.05, cloudType: 0, cloudBase: 7000, vis: 9000, clear: 800, hazeCol: [1.02, 0.98, 0.92], glow: 1.0, mist: 0.055, mistDepth: 3.2, windFrom: 90, windSpeed: 1, exposure: 1.1 },
  // broken stratocumulus, sun through gaps, visibility ~25 km
  bright: { ...base, name: 'bright overcast with breaks', sunCol: lin('#FFF1DC', 2.6), sky: lin('#A9B6C2', 0.85), zen: lin('#8FA6BF', 1.0), hor: lin('#C4C8C6', 1.05),
    cloudCol: lin('#B4B8BA', 1.1), cover: 0.62, cloudType: 2, cloudBase: 1400, vis: 25000, clear: 3000, hazeCol: [1, 1, 1], glow: 0.3, windFrom: 247.5, windSpeed: 5, exposure: 1.05 },
};
