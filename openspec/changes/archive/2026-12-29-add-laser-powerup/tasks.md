## 1. Game rules

- [x] 1.1 Add the laser state and input (design §1). This covers:
  - `Member.lasers`, `InputState.laser`, `GameState.laserBeams` and the `'laser'` pickup kind;
  - the constants `LASER_MAX_HELD`, `LASER_BOSS_DAMAGE` and `LASER_SHOW_TICKS`;
  - resets in `createMember`, `createInitialState` and `startRun`;
  - `NO_INPUT`, `INPUT_FLAGS` and `ONE_TICK_FLAGS`;
  - key 2 setting both `buy2` and `laser`.

  Verify with unit tests:
  - key 2 sets both flags once per press;
  - a new run starts with 0 lasers;
  - `sanitizeInput` keeps `laser`.
- [x] 1.2 Add `src/game/laser.ts`: `fireLaser` and `updateLaserBeams`, called from `step` (design §2). Verify with unit tests:
  - it fires only while holding a laser, then holds none;
  - holding 2 fires once;
  - key 2 in the shop buys and keeps the laser;
  - every enemy and shooter is removed, wherever they are and behind walls, and `hits` rises by their tiers and hp;
  - all boss and shooter shots vanish;
  - players are unharmed;
  - the boss loses 30 (100 → 70);
  - a boss at 25 is defeated, with its bonus scored and the wave shortened;
  - the beam targets match what was hit;
  - beams are gone after 20 ticks;
  - in a group, one member's laser does not spend another's.
- [x] 1.3 Make pickup choice weighted and add Laser collection (design §3, §4). Verify with unit tests:
  - the existing equal-chance test (with every player holding a laser) still gives quarters;
  - with Laser eligible, it comes about 1 time in 9 and the others about 2 in 9;
  - no Laser while every active player holds one;
  - collecting gives 1 laser, and a second one is lost;
  - with Laser ineligible, the chosen type is exactly as before for the same random value.
- [x] 1.4 Run the full suite. If a recorded replay changed, probe that only pickup kinds differ, then re-record it and update its comment (design §7).

## 2. Screen and controls

- [x] 2.1 Add the `pickup-laser` sprite (new palette letters `i`, `p`, `w`) and regenerate. Then add the beams and flash in `render.ts`, `PICKUP_COLORS.laser`, the HUD "Laser" line (`laserCount` in `hud.ts`) and "Laser: 2" in the controls line (design §5). Verify:
  - all old frames are pixel-identical;
  - a sheet test that the laser pickup is mostly red and differs from the other pickups;
  - the prompts test is updated;
  - a HUD helper test;
  - a headless screenshot of the beams firing at a full arena with the boss.
- [x] 2.2 Move the shared button body into `src/ui/tapButton.ts`, keep `grenadeButton.ts`'s exports, and add `src/ui/laserButton.ts`, its CSS (`#laser`) and the wiring in `main.ts` (design §6). Verify:
  - unit tests for `laserButtonCount`;
  - the grenade button tests still pass;
  - a phone screenshot (844×390) with both buttons showing.

## 3. Check

- [x] 3.1 Run `npx tsc --noEmit`, `npx vitest run`, `npm run build` and `npm run build:server`. Add a session test that one member's laser clears the arena and its beams appear in the snapshot.
- [x] 3.2 Play-test:
  - a Laser pickup appears now and then, and the HUD shows "Laser";
  - key 2 clears a full arena (walls included), and the beams show;
  - the boss loses 30, and is finished when low;
  - key 2 still buys in the shop;
  - the touch button works;
  - a group run.
