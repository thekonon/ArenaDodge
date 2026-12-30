# Tasks

## 1. Key mapping

- [x] 1.1 In `src/game/step.ts` `stepMemberShop`, remap the buy keys to 1 life, 2 speed, 3 fire, 4 pierce, 5 cannon, 6 cannonSpeed, 7 turret and 8 wall. Wall keeps its early return. The map popup's 1–5 stay as they are. Verify with `npx tsc --noEmit -p .`.
- [x] 1.2 Remap every test that presses a shop buy key or taps a row by what it buys, not by number. The affected tests are shop, groupShop, builtWalls, turrets, lives, grenades, laser, layout, mapChoice, pause, shopLayout, pausePrompts and server/session. Add one shop test that presses 1 to 8 in turn and checks each buys its item (the "Old key for Movement Speed" scenario included). Verify with `npx vitest run --pool=vmThreads`: all tests pass.

## 2. Shop screen

- [x] 2.1 In `src/render/shopLayout.ts`:
  - set the new `ROW_Y`, `CANNON_HINT_Y`, `PROMPT_Y`, `RESET_Y` and `MAP_LINE_Y` from design.md;
  - add `UPGRADES_LABEL_Y` and `PLACEABLE_LABEL_Y`;
  - make the Turret key '7' and the Wall key '8' in `consumableRows`.

  Update shopLayout.test so that each row's tap gives `buy1`–`buy8` in order, a tap on either label gives nothing, and the prompt, reset and map line taps still work.
- [x] 2.2 In `src/render/ui.ts`, draw the "UPGRADES" and "PLACEABLE" labels and the rows in the new order: Extra Life, Movement Speed, Attack Speed, Piercing, Cannons (with its hint), Cannon Speed, Turret, Wall. Move the score and wallet lines to the design's y values.
- [x] 2.3 Take screenshots of the shop after a run, the pause shop and a group shop, on desktop (1100 × 760) and on a phone in landscape (844 × 390). Check that nothing overlaps or is clipped, and adjust the numbers if needed.

## 3. Checks

- [x] 3.1 Run `npx tsc --noEmit -p .`, `npx vitest run --pool=vmThreads`, `npm run build`, `npm run build:server` and the CRLF check. All pass.
- [x] 3.2 Play-test: the shop reads as Upgrades then Placeable; keys 1–8 and taps buy what each row shows; walls (8) place in the pause shop; grenade (1), laser (2) and turret placement (3) still work during a run.
