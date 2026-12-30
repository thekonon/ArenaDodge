## Why

The shop has grown to 8 rows in the order they were added: five upgrades, then Turret and Wall, then Extra Life at the bottom. An upgrade sits after the placeable items, and nothing on screen says which rows make you stronger and which ones give you something to put down. Grouping the rows and numbering the keys in screen order makes the shop easier to read and to use.

## What Changes

- The shop shows two labelled groups: **Upgrades** (permanent, for you or your group) and **Placeable** (items you put in the arena).
- Upgrades are ordered by theme: your character first, then your gun, then the cannons.
- **BREAKING** (key layout): the shop keys follow the new screen order:
  - 1 Extra Life (was 8)
  - 2 Movement Speed (was 1)
  - 3 Attack Speed (was 2)
  - 4 Piercing (was 3)
  - 5 Cannons (was 4)
  - 6 Cannon Speed (was 5)
  - 7 Turret (was 6)
  - 8 Wall (was 7)
- Taps on a row still buy that row. The "C: cannon layout" hint stays under Cannons.
- The prompt, the reset hint and the map line move down a little to make room for the two group labels.
- Unchanged:
  - prices, levels, effects and what each item does;
  - the run's keys: 1 grenade, 2 laser, 3 place turret;
  - the map popup's keys 1 to 5;
  - saved progress.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shop`: the screen shows the two groups in the new order, and the upgrade keys are renumbered; turrets and walls are on keys 7 and 8.
- `player-lives`: Extra Life is on key 1.
- `built-walls`: a wall is bought with key 8.
- `grenades`: in the shop, key 1 buys Extra Life (not Movement Speed).
- `touch-controls`: the shop row taps cover all 8 rows, and buying Movement Speed by tap is "as with key 2".
- `co-op-play`: the group shop buys with keys 1 to 8.
- `pause-shop`: the pause shop buys upgrades with keys 1 to 6, and placeable items with 7 and 8.

## Impact

- Code:
  - `src/game/step.ts`, which maps the buy keys to items;
  - `src/render/shopLayout.ts`, which holds the row positions, the label positions and the placeable rows' keys;
  - `src/render/ui.ts`, which draws the rows in the new order under group labels.
- Tests: every test that presses a shop buy key or taps a row is renumbered (shop, group shop, built walls, turrets, lives, grenades, laser, layout, map choice, pause, shop layout, pause prompts, and the server session tests).
- No change to the network messages, the saves or the server's state format. The input flags `buy1` to `buy8` keep their names; only what they buy changes.
