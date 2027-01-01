# Tasks

## 1. Room files

- [x] 1.1 Read `ground` and the theme `frost`, and cut `thin-ice` into plates. Test every scenario of "Ground in a room file", "Objects in a room" and "Theme and practice room".

## 2. Walking

- [x] 2.1 Add `src/adventure/ground.ts` with `groundAt` and deep snow. Test every scenario of "Deep snow" and "Who feels the ground", and that Survival's recorded runs are as before.
- [x] 2.2 Add sliding ice. Test every scenario of "Sliding ice" and "Nothing carries a glide along", and that in 1000 random walks over ice nobody is ever in a wall or outside of the room.
- [x] 2.3 Add breaking ice and holes. Test every scenario of "Breaking ice" and "Holes block the way", and that in 1000 random walks nobody is unable to move for more than 6 seconds.

## 3. Groups

- [x] 3.1 Send `glide` and `cracks` with updates. Test every scenario of "Ground in groups" with the fake network at 200 ms in `server/adventure.test.ts`, also with uneven delays.
- [x] 3.2 Measure an update with four players on breaking ice in a full arena: it has less than 32 KB, and a tick takes less than 5 ms on average.

## 4. Screen

- [x] 4.1 Add sprites for the ground and the frost theme in `scripts/generate-sprites.mjs`. The sprite tests pass, no old sprite changes, and a second run changes nothing.
- [x] 4.2 Draw the ground, cracks and holes, and the ground on the map. Look at screenshots, one of them in grey, of every kind with players, all kinds of enemies, shots, strips, rings, coins and items on it.

## 5. World and guide

- [x] 5.1 Build `ice-trial` and the teleport to it in `training`. `npm run check:world` says that 20 rooms are fine, and the tests of the sample world pass with the new numbers.
- [x] 5.2 Describe the three kinds, the theme and advice on where to use them in `world/README.md`. Follow it to add a room with all three, and walk through it in the game.

## 6. The whole thing

- [x] 6.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 6.2 In a real browser, walk through the Ice Trial with the keyboard, with a touch stick on a phone-sized screen, and in a group of two with 200 ms of delay. There are no console errors, and the movement looks even in a recording of positions.
- [x] 6.3 The user play-tests the Ice Trial and says whether sliding feels right, before `add-frozen-kingdom` is begun.
