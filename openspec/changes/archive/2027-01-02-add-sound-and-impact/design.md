# Design

## Context

The rules run in the browser when playing alone, and on the server for groups. There the browser shows a copy that runs ahead and is replaced 20 times a second (`src/net/prediction.ts`), then smoothed (`smoothing.ts`). The rules report no events. `src/render/pickupNotices.ts` already shows the way out: it works out news by comparing the state with the one before, and ignores jumps in time.

Pictures are drawn at 480 × 320, moved by `screenCamera`. `render.ts` already knows whether reduced motion is wanted (`calm`).

## Goals / Non-Goals

**Goals:** one way for both modes, alone and in groups; testable in Vitest without a browser; nothing in `src/game`, `src/adventure` or `server` changes.

**Non-Goals:** exact numbers, such as how many of 30 simultaneous defeats were heard.

## Decisions

**1. Compare what the screen shows, once per tick.** `src/effects/watch.ts` takes the state from `current()` and the viewer, and returns a list of `Effect { kind, x?, y?, yours?, strength? }`. It keeps its own small copy of the numbers it needs, since a solo state is changed in place.
*Instead of* events from the rules: these would have to be sent to groups, would come late for your own shots, and would be repeated whenever the browser replays inputs.

**2. Every effect has one cause in the state:**

| Effect | Seen from |
|---|---|
| shot, stab | `shotsFired` rising, with the weapon |
| dash, skill, blast wave, laser, explosion | `dash`, `skillTicks`, `blastTicks`, and new `laserBeams`, `blasts`, `waves` with a `reach` |
| hit | a foe's hits or health below the lowest remembered |
| defeat | a foe gone from your room while you stay in it |
| lost life, shield, death, back, extra life | `lives`, `shielded`, `out`, `fullLives` |
| finds | `items`, `purse`, `stock`, `pickup`, `level`, `crafted`, `opened`, `reached` |
| warnings | `attack` or its round beginning, new circles and ice walls that are marked |
| wave, end | `wave`, `phase` |

A bomber that explodes and a large snowball that splits count as an explosion and a defeat, not both.

**3. Corrections don't repeat anything.** Counters are remembered at their highest within a run, and a foe's health at its lowest. A foe that is gone is remembered for half a second: by its number in an adventure, in Survival (no numbers) by the nearest place within 32 units, as `smoothing.ts` does. If it is back in that time, it is the same one. A foe that stays back longer, or a fight that starts over, is learned anew.

**4. Learning silently.** The first state, another mode, map or phase, a new `continues`, or `runTicks` jumping by more than a second: take everything over and report nothing. Changing the room does so for foes, warnings and doors. This covers hidden tabs, joining, continuing and teleporting commands.

**5. Sounds made by the Web Audio API.** `src/effects/sounds.ts` is a table: for each sound one to three layers (wave or noise, pitch from and to, length, loudness, filter) and its importance. `src/effects/speaker.ts` plays them. *Instead of* audio files: no downloads, no licences to check, easy to adjust. They fit the pixel look. Should files be wanted later, only the table changes.
Noise is one buffer made once. Every sound goes through its own loudness and left-right position, then the volume, then a compressor against crackling.

**6. Limits are decided in plain code.** `src/effects/mix.ts` chooses what plays from the effects, the time and what is still playing: 50 ms per sound, 16 at once, distance, side, importance. It is tested without audio. The speaker only carries it out, and swallows every error.

**7. Volume.** The slider's loudness is squared, so that 50 sounds like half. Settings are two values under one new key in `settingsStore.ts`. Muting remembers the volume.

**8. The Sound button** is one element for all screens, at the bottom right, where all of them have room: the group shop's teleport line ends before it, and the buttons of touch play are hidden on these screens. It gives the focus back after each use, because keys belong to a focused control (`isTypingTarget`). N is free in both modes and is handled like B, outside the input sent to the server.

**9. Impact is drawn, not played.** `src/effects/impact.ts` turns effects into sparks, lights, shake and edge, each with an age. Shake moves only the `scene` container, by whole game pixels; `screenCamera` stays as it is, so aiming, names and bars do too. Lights are circles in the existing `glow` layer under marks. The edge is drawn on the upper canvas under the texts.

**10. Order in `main.ts`:** after the tick, `watch` runs once, and its effects go to the mix and to the impact. Drawing only reads.

## Risks / Trade-offs

- [Made sounds can sound cheap or annoying] → all in one table; short and soft shots; the user's play-test decides; changing values needs no new plan.
- [A hit foreseen by the browser that the server doesn't confirm is heard although it didn't happen] → rare, and the picture shows the same.
- [In groups, lost lives are heard only when the server says so, about 0.1 s after the picture of the hit] → as the hearts today.
- [Comparing costs time in large waves] → only foes of your room; measured with the largest wave, at most 0.5 ms per tick.
- [Import order problems that Vitest doesn't see] → `src/effects` imports only types and constants where possible; checked in the browser.
- [At the very edge of a map up to 6 units of dark background show while shaking] → accepted; it is dark there anyway.
