# Tasks

## 1. Arenas

- [x] 1.1 Read `hits` up to 5000 (1000 without it) for laser and wave bosses, and set both sample bosses to 1000. Test every scenario of "Enemies in a room" that concerns health; `npm run check:world` says the world is fine.
- [x] 1.2 Extend the check: a teleport that leads out, no start or exit in an arena, and leaving only when the boss can be reached. Test every scenario of "Arenas in a room file", and that 30 large rooms are still checked within a few seconds.
- [x] 1.3 Close the teleports out of an arena while its boss lives, in the server and in a browser running ahead. Test every scenario of "No way out of an arena" and "Teleports", and with the fake network at 200 ms that nobody is taken out and put back.

## 2. The boss

- [x] 2.1 Wake the boss when a living player is in its room, and heal it. Test every scenario of "Arena boss", and that the plain boss and Survival's boss don't heal.
- [x] 2.2 Bring 10 enemies every 10 seconds, with marks, at places worked out for each arena. Test every scenario of "New enemies in an arena", and over 1000 random waves that every place is free, reachable and far enough from players.
- [x] 2.3 Start the fight over when nobody living is left, and clear the arena when the boss falls. Test every scenario of "The fight starts over", "The arena after the fight", "End of an attack", "Called enemies" and "Rooms without players".

## 3. Power-ups

- [x] 3.1 Count the damage and leave a power-up for every 100. Test every scenario of "Power-ups for damage", that about half of 2000 are damage, and that a kind nobody can use isn't chosen.
- [x] 3.2 Add the damage and life power-ups, with several of the same number in an inventory and on the ground. Test every scenario of "Arena power-ups" and "Two lives", with and without Survival upgrades.

## 4. Groups

- [x] 4.1 Leave new enemies, power-ups, lives and the opening of the arena to the server. Test "Fighting in a group reacts at once" in `server/adventure.test.ts` with the fake network: two players in one arena, a third who comes in, and enemies that appear without jumping.
- [x] 4.2 Measure an update's size and a tick's time with 150 awake enemies in one arena, the boss attacking and four players there. A tick on the server takes less than 5 ms on average.

## 5. Screen

- [x] 5.1 Add sprites for the damage and life power-ups in `scripts/generate-sprites.mjs`, their names, descriptions and pick-up messages (also for a second one of the same kind). The sprite tests pass, and a second run of the script changes nothing.
- [x] 5.2 Draw the large health bar and closed teleports, and tell a player at a closed teleport what to do. Test the texts, and check in a browser with screenshots, on a desktop and a phone-sized screen, that the bar covers nothing.

## 6. Balance and guide

- [x] 6.1 Let a bot fight both arenas solo by the real rules, hitting with about 30% and 50% of its shots, and report the length of the fights, the power-ups and the most enemies alive. Report to the user if a median is over 6 minutes.
- [x] 6.2 Explain arenas in `world/README.md`: no way out, health, healing, new enemies, power-ups and the new mistakes. Follow it to build a small wave-boss arena, play it in the game and leave it after the fight.

## 7. The whole thing

- [x] 7.1 Run the type check, all tests, both builds and the CRLF check. Everything passes.
- [x] 7.2 Play the sample world to the end in a real browser, solo and as a group of two that fights in one arena together. There are no console errors, and Survival still starts and has its own boss.
- [x] 7.3 The user play-tests both arenas, solo and in a group, and says whether the fights are too long or short, and whether the second boss is too easy with the power-ups kept from the first.
