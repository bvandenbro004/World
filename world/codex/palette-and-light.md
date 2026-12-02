# Palette and light

> master palette (hex), per-climate shifts, times of day, sky and fog

Status: **done** (decided 2026-12-02, WORLD-5).

## Rules

### PL1 Colour: fully natural
- PL1.1 Every colour is a natural, real-world colour: ground, rock, plants, water, sky and light look as they would in reality.
- PL1.2 No grade-driven desaturation or stylisation: no colour grade pulls the scene away from how it would really look (no washed-out, teal-orange, tinted or stylised looks).

### PL2 Real day-night cycle
- PL2.1 Time passes: the sun follows a real-life day structure, rising, arcing across the sky, setting, then night.
- PL2.2 Light, shadows and sky follow the sun's position; no region is locked to one time of day.

### PL3 Real dynamic weather
- PL3.1 Weather is dynamic: it changes over time.
- PL3.2 Weather depends on the area and its climate; each region has its own likely weather.

### PL4 Light and weather differ per region
- PL4.1 Each region's light and weather follow its climate. The user's examples: swamp-like areas such as **Flauma** have many misty mornings; there is a very sunny, dry desert area.
- PL4.2 A region spec states its typical weather and light under *Climate, weather, time of day* and *Palette and light*.

### PL5 Signature light: golden afternoon
- PL5.1 **Golden afternoon** is the signature mood of the continent: the preferred light for key viewpoints and screenshots.
- PL5.2 Golden afternoon is a moment in the day-night cycle (PL2), not a fixed state of the world.

## Background

**Why natural colour.** This follows from push-photoreal ([Design language](design-language.md) DL1, DL1.4): a screenshot must read as a real place, so colour must be real too. It supersedes the starting point noted in a Design language proposal (the r2 prototype's "slightly desaturated" grade): the user wants no grade-driven desaturation.

**Why a living sky.** The user wants the world to behave like the real one: days pass, weather comes and goes, and each climate has its own character. That makes regions recognisable by their light and weather (misty Flauma mornings against a sunny, dry desert), not only by their terrain.

**Why golden afternoon.** It is the user's favourite light. It sets the mood for showcase moments without freezing the world in one time of day.

**Engine impact (not decided here).** The rules need an engine day-night cycle and a per-region weather system. How these work (sun model, sky and fog, weather states and transitions, cost) is an architect matter for an ADR, not a Codex decision. Where the desert area is and which climates exist belongs to [Geography and climate](geography-and-climate.md).

## Open questions

All items below are **proposals** by the loremaster; none is canon until the user accepts it.

- **proposal**: Build-spec viewpoints and visual-critic screenshots are taken at a fixed in-game time, by default golden afternoon, so builds can be compared; other times only where a viewpoint names them.
- **proposal**: Day length in real time (e.g. one in-game day = 24 real minutes) and whether the player can set or pause time; an architect/user decision with the day-night ADR.
- **proposal**: A master palette of reference hex values per climate (rock, soil, vegetation, water, sky) once [Geography and climate](geography-and-climate.md) sets the climate zones.
