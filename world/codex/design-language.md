# Design language

> shapes, silhouettes, level of detail, realism vs. stylisation, how magic looks

Status: **done** (decided 2026-12-02, WORLD-4).

## Rules

### DL1 Realism: push-photoreal
- DL1.1 Every build aims at **push-photoreal**: as real as procedural rendering can get. A screenshot must read as a real-life video-game world.
- DL1.2 Nothing may read as a drawing, painting or illustration: no outlines, no cel or flat shading, no brush-stroke or paper textures, no painterly hue shifts.
- DL1.3 Surfaces carry the maximum detail the engine can afford at the distance they are seen (rock strata, bark, ground cover, worn stone).
- DL1.4 The colour grade is natural: neutral, close to how a camera would record the scene.

### DL2 Forms: real-world, fantasy only in scale
- DL2.1 Landforms and rock follow real-world geology; plants follow real-world botany.
- DL2.2 A **Wonder** (now mostly a built work, see P3.2) may break real-world scale, for example a dwarven tunnel 50 m high or a wall of five huge elven statues. It does not break real-world form: stone is still cut, carved and stacked as real stone can be, and a natural Wonder still follows real geology and botany. (~~for example the colossal tree, about 190 m tall; a giant tree is still built like a tree~~ struck 2026-12-02 by the user: these examples were the loremaster's, not the user's.)
- DL2.3 Wonder comes from scale, rarity and placement, not from impossible shapes or effects.

### DL3 Magic is not visible
- DL3.1 Magic is never shown on screen. It exists only in story.
- DL3.2 No glowing lakes or stones, no runes, no light motes or floating particles, no auras, no spell effects.

### DL4 Ruins against Havens
- DL4.1 **Ruins** of the **Old Peoples** differ from living **Havens** in all three of: scale (larger), stone (a different stone) and shapes.
- DL4.2 The layers of age read at a glance: in a single screenshot, a viewer can point out what is Ruin and what is living Haven.

### DL5 Building silhouettes
- DL5.1 There is no continent-wide silhouette rule. Silhouettes vary per culture and are set in [Architecture](architecture.md) (WORLD-7).

## Background

**Why push-photoreal.** The user wants the continent to feel like a real place you walk through, not concept art. This **overrides the WORLD-3 research recommendation** (`docs/research/procedural-visual-styles.md`), which advised a stylised-natural, painterly look because pure code struggles with photoreal close-up surfaces. It also overrides the 3D prototype's own recommendation (r1, realistic-stylised). The Background of [Pillars](00-pillars.md) still cites that research for why Vastness suits the engine; that part still holds (landscape is the engine's strength), only the painterly conclusion is superseded here.

**Prototype evidence.** Branch `prototype/world-4-design-language`:
- `prototypes/world-4-design-language.html`: 2D style frames. Rejected by the user as "looks like drawings", which is where DL1.2 comes from.
- `prototypes/world-4-design-language-3d.html`: the same WebGPU vista in three realism levels (`?r=1` realistic-stylised, `?r=2` push-photoreal, `?r=3` painterly). The user chose **r2**: maximum surface detail, neutral grade.

**Known risk: close-up noise.** The research warned, and the r2 prototype showed, that procedural close-up detail can turn into noise instead of material; for example the road pebbles rendered as flat blotches. This is a risk to watch, not a change to DL1: builds must check close-up surfaces (the ground at the player's feet, walls within arm's reach), and the visual critic should flag surfaces that read as noise rather than as stone, gravel, bark or grass.

**Why fantasy only in scale.** Real geology and botany keep the world in the grounded, Lord-of-the-Rings register of the pillars (T.1, P3.3) and are what push-photoreal can make believable. Wonder (P3) then comes from what real forms cannot do at real sizes: carved stone at a scale no real people built, placed where the eye falls on it. This rules out floating rocks and similar impossible forms; the examples in P3.1 were updated on 2026-12-02 to match, and later that day replaced with the user's own (a dwarven tunnel, an elven statue wall).

**Why magic stays off screen.** Glowing water, runes and motes would break the photoreal read and pull the world toward the glossy, theme-park look the pillars avoid (A.1, A.3). Magic can still shape the world's story and history; it just never appears as an effect. The [Magic](magic.md) chapter will cover what magic is in story.

**Why Ruins must differ.** Deep age (P2.3) puts Ruins of the Old Peoples, who are not today's cultures' ancestors, in the same world as living Havens. If the two look alike, the player reads one continuous culture, not two eras. Larger scale, other stone and other shapes make the break visible from a distance, which suits an engine that shows settlements mostly from afar.

**Why no silhouette rule here.** The user wants each culture to have its own building silhouette, so a continent-wide rule would only get in the way. Architecture (WORLD-7) decides them per culture.

## Open questions

All items below are **proposals** by the loremaster; none is canon until the user accepts it.

- **proposal**: Make the close-up check binding: one of every build spec's 6 viewpoints sits at walking height looking at the ground or a wall within 3 m, so close-up noise is always judged.
- **proposal**: Make DL4.1 measurable, e.g. Ruin blocks at least 3 times the size of living masonry, and Ruin stone a clearly different hue (hex values to be set in [Palette and light](palette-and-light.md)).
- **proposal**: Does anything other than a Wonder exceed real-world scale (e.g. mountains higher than any on Earth)? Recommendation: no; ordinary land stays at real sizes so Wonders stand out. Mountain heights belong to [Geography and climate](geography-and-climate.md).
- **proposal**: Are real natural lights allowed, such as auroras, bioluminescent fungi or glow-worms? They are real-world, but on screen they can read as magic (DL3.2). Recommendation: auroras yes, glowing life no.
- **proposal**: Do creatures follow real-world anatomy, with fantasy only in scale like plants (DL2)? This matters for anything the map implies, such as the Dragon mountains. Belongs to [Flora and fauna](flora-and-fauna.md); open a World Codex ticket.
- **proposal**: Exact grade settings (film grain, contrast curve, saturation) belong to [Palette and light](palette-and-light.md); the r2 prototype used a neutral, slightly desaturated grade with a filmic toe and light grain as a starting point.
