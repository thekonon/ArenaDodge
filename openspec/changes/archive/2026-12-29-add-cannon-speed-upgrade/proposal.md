# Proposal

## Why

Cannons always fire on every 5th main-gun shot. Once all four are bought and placed, the cannons have nothing left to grow into. A Cannon Speed upgrade gives coins a new place to go, and lets players who focus on cannons make them a real part of their firepower.

## What Changes

- **Cannon Speed** is a new shop upgrade with 4 levels, bought with key **5**. It sets how often *every* owned cannon fires, counted in main-gun shots:

  | Level | Cannons fire on | Price of this level |
  |-------|-----------------|---------------------|
  | 0 | every 5th shot (today) | — |
  | 1 | every 4th shot | 400 |
  | 2 | every 3rd shot | 800 |
  | 3 | every 2nd shot | 1,200 |
  | 4 | every shot | 1,600 |

- Cannons still fire all together, as normal bullets that never pierce. They keep following the main gun's rate, so Attack Speed and Rapid Fire speed them up too.
- Cannon Speed can be bought before owning any cannon. It then simply applies once cannons are bought.
- The shop gets a fifth row, "[5] Cannon Speed", showing the level (`Lv n/4`), the effect (e.g. `every 5th -> 4th`), and the price or MAX. The rows are packed a little closer together to fit.
- While the cannon layout popup is open, key 5 does nothing, like keys 1–4.
- **Saving:** the Cannon Speed level is saved with the rest of the progress. Saves from before this change load it as level 0. Resetting progress sets it back to 0.

### Out of scope

- Separate speeds per cannon, or buying speed from inside the cannon layout popup.
- Cannons firing on their own timer instead of with main-gun shots.
- Cannon damage, piercing cannon bullets, or more than 4 cannons.
- Any change to Movement Speed, Attack Speed or Piercing.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shop`:
  - adds a "Cannon Speed upgrade" requirement;
  - "Buying an upgrade" adds key 5;
  - "Opening the cannon layout" also blocks key 5 while the popup is open.
- `player-shooting`: "Cannons fire" fires on every Nth main-gun shot, set by the Cannon Speed level, instead of always every 5th.
- `player-progress`: "Starting without saved progress" and "Loading older saves" cover the new level.

## Impact

- `src/game/types.ts` and `src/game/state.ts`: `Progress.cannonSpeedLevel` (0–4, default 0); `InputState.buy5`.
- `src/game/constants.ts`: `CANNON_SPEED_MAX_LEVEL = 4`, `CANNON_SPEED_PRICE_STEP = 400`, `CANNON_EVERY_SHOTS_BY_LEVEL = [5, 4, 3, 2, 1]`. These replace the single `CANNON_EVERY_SHOTS`.
- `src/game/shop.ts`: a new `'cannonSpeed'` upgrade in `upgradeCost` and `buyUpgrade`.
- `src/game/step.ts`: key 5 in the shop, ignored while the popup is open.
- `src/game/shooting.ts`: the cannon rate comes from the level.
- `src/game/progress.ts`: parsing the level, with missing treated as 0.
- `src/input/keyboard.ts`: Digit5 and Numpad5.
- `src/render/render.ts`: the fifth shop row.
