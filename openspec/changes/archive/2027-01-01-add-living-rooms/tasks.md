# Tasks

## 1. Pictures

- [x] 1.1 Measure the time per frame in a fortress room and a volcano arena before anything changes. Verify: numbers noted for 5.1
- [x] 1.2 Floors of 64×64 for the six themes and for rooms without one. Verify: sprite test; screenshot of all in colour and in grey, 3 tiles wide, without seams
- [x] 1.3 Walls of the six themes, 20×20 and also fitting at 10 pixels. Verify: sprite test; screenshot next to cracked walls, doors, gates and built walls
- [x] 1.4 At least four things per theme, one of them with 2 frames. Verify: sprite test; sheet of all in colour and in grey
- [x] 1.5 Limits for brightness of floors and things. Verify: `sprites.test.ts` fails with a floor that is too bright; the frames from before haven't changed

## 2. Places

- [x] 2.1 `src/render/scenery.ts`: places from the room alone, away from everything in the spec. Verify: `scenery.test.ts` over all 37 rooms (same result twice, clear of walls, ground, signs, items, teleports, puzzles; at least four kinds per theme; at most 250 in a room)

## 3. Drawing

- [x] 3.1 New floors and walls in adventures; Survival and the start screen as before. Verify: screenshots of each theme, of Survival and of the start screen
- [x] 3.2 Still and moving things. Verify: in the browser, leaving a room and coming back; walking over them
- [x] 3.3 Flowing lava and water. Verify: two screenshots one second apart
- [x] 3.4 Particles for each theme, 24 or 12. Verify: `scenery.test.ts` (number, places on the screen), and in the browser with a phone's size
- [x] 3.5 Standing still in a pause and with reduced motion. Verify: in the browser, two equal screenshots each

## 4. Guide

- [x] 4.1 `world/README.md`: what each theme looks like, and that scenery comes by itself. Verify: a copy of a room with another theme shows that theme's scenery

## 5. Whole

- [x] 5.1 Cost: time per frame as in 1.1, and on a phone's size. Verify: less than 1 ms more on average; update size test unchanged
- [x] 5.2 Readable fights in each theme, with strips, rings, fireballs, snow, ice, coins and items. Verify: screenshots in colour and in grey
- [x] 5.3 All tests, type check, both builds, `npm run check:world`, `openspec validate --strict`
- [x] 5.4 Play-test by the user: one room of each kingdom, a boss fight, and a phone if there is one
