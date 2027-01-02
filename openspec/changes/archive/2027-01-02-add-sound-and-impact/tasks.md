# Tasks

## 1. What has just happened

- [x] 1.1 `src/effects/watch.ts`: your own and teammates' actions, hits, defeats and explosions. Verify: tests with the real rules for shooting, two hits on a yellow enemy, leaving a room, bombers and snowballs, in Survival and an adventure.
- [x] 1.2 Lives, shield, finds, purchases, doors, checkpoints, teleports, waves and ends. Verify: tests for the scenarios of "Sounds about yourself" and "Sounds of finding and opening".
- [x] 1.3 Warnings of every boss and every enemy that marks its attack. Verify: a test for each of them that counts one warning for each mark, and none from another room.
- [x] 1.4 Silent learning and corrections. Verify: tests for joining, continuing, starting again and a hidden tab; and a group over the tests' slow network (150 ms) in which each shot and each defeat is reported once.
- [x] 1.5 Nothing in the run changes. Verify: a recorded run gives equal states with and without watching; the largest wave takes at most 0.5 ms per tick.

## 2. Sound

- [x] 2.1 `src/effects/mix.ts`: limits, distance, side, loudness and importance. Verify: tests for the scenarios of "Pleasant also in a crowd", and that a lost life and warnings are never dropped for shots.
- [x] 2.2 `src/effects/sounds.ts` and `speaker.ts`: the table and the playing, beginning with the first key, click or tap, silent in a hidden tab, without errors where there is no sound. Verify: a test that every effect has a sound; in the browser each sound is rendered, isn't silent, isn't longer than 1.5 seconds and doesn't exceed full loudness with 16 at once.
- [x] 2.3 Volume and mute in `settingsStore.ts`. Verify: tests for the scenarios of "Sound settings are remembered" and for blocked storage.
- [x] 2.4 The Sound button with its slider, and N with its short text. Verify: tests for the text, the mute rules and typing "Nina"; in the browser it is on every screen named in the spec, covers nothing (desktop, phone of 844 × 390, alone and in a group), and P, Space and N work after using the slider.

## 3. Impact

- [x] 3.1 `src/effects/impact.ts`: sparks, lights, shake and edge with their limits and ages. Verify: tests for the numbers in the spec, for reduced motion, and that pausing or starting again clears everything.
- [x] 3.2 Draw them. Verify: pictures from the browser of a hit, a defeat, a lost life, a lost shield and a defeated boss; marks and texts stay readable; a shot during shaking goes where it goes without.
- [x] 3.3 Connect everything in `main.ts`. Verify: in the browser, Survival and an adventure, alone and with two players, without console errors and at the same pictures per second as before.

## 4. The whole thing

- [x] 4.1 Run the type check, all tests, both builds, the world check, `openspec validate --strict`, the CRLF check and the import order check. Verify: everything passes.
- [x] 4.2 The user play-tests it with sound on: play Survival for some waves, fight a boss in an adventure, change the volume, press N, and say which sounds are annoying, too loud or too quiet.
