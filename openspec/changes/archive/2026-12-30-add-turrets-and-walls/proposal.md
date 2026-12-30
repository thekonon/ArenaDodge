# Proposal

## Why

The shop only sells permanent upgrades. Players want things to spend coins on that change a fight tactically: a turret that holds a spot and draws enemies away, and a wall to funnel enemies or shield against shooters. Both are consumables, so coins keep having a use after the upgrades are maxed.

## What Changes

### Turret
- **Buying:** row 6 of every shop (after a death or paused) sells a turret for 300 coins. You hold up to 2.
  - Held turrets are kept between runs until used, and they are saved in solo.
  - In a group, each member holds their own, bought from the shared wallet.
- **Placing on a computer:** during a run, key **3** shows a placement ghost at the mouse cursor. A **mouse click** places it there; 3 again or Esc cancels.
  - It can't go into a wall or off the map. The ghost turns red where it can't go, and a click there does nothing.
  - The run keeps going while you aim it.
- **Placing on touch:** a **Turret** button places one straight away, 120 units ahead along your aim (or as near as fits).
- **A placed turret:**
  - has **20 HP** and lasts until destroyed or the run ends (it survives wave changes);
  - **attracts enemies:** close-combat enemies, shooters and the boss treat it as a target like a player, going for whichever is nearest;
  - **shoots slowly:** one bullet a second at the nearest enemy, shooter or boss within 350 units, with a clear line. Its hits score like yours.
- **Damage to a turret:**
  - an enemy that touches it is destroyed and takes 1 HP off it;
  - the boss touching it takes 1 HP every 0.5 s;
  - each shooter or boss shot that hits it takes 1 HP.
- **Players can't damage turrets:** their bullets and grenades pass over them.

### Wall
- **Buying:** row 7 of the **pause shop** sells a wall for 200 coins. It is shown as unavailable in the shop after a death.
- **Placing:** buying it opens a **placement view** over the frozen run.
  - The wall (160 × 20 units) follows the cursor, or your finger on touch.
  - **R** or a right-click rotates it, and a **click** places it. **Esc** cancels and refunds the 200 coins.
  - On touch, drag the ghost and lift your finger to place it, with **Rotate** and **Cancel** buttons.
  - Then you are back in the pause shop.
- **Where it can go:** inside the map, clear of every wall and turret, and off every player and enemy. It also must not cut any part of the map off for enemies, including the boss, so nothing can be sealed in or out. A red ghost shows a spot where it can't go.
- **A placed wall:**
  - works like the map's walls for movement: players, enemies and the boss go around it, and pathfinding includes it;
  - **enemy shots** (shooter and boss) hit it and take 1 HP each, out of **10 HP**, and it is removed at 0;
  - **your bullets and grenades pass through it**, so you can shoot over your own walls;
  - lasts until destroyed or the run ends.
- **Limit:** each player has at most **2 of their walls standing**. While 2 stand, row 7 shows "2/2 placed" and can't be bought.

### Elsewhere
- **Run start:** placed turrets and walls are cleared when a new run starts.
- **Reset progress:** it also removes held turrets.
- **HUD:** a "Turrets N" line shows while you hold any. Turrets and walls show their HP when damaged.
- **The shop:** it grows to 7 rows: rows 6 and 7 are new, and the rows are closer together.
- **Help line:** it adds "Turret: 3".
- **Unchanged:** the old arena keeps working: random wave walls stay, and player walls are separate from them. Existing replays don't change, since nobody buys or places anything in them.

## Out of scope

- Selling or picking up turrets and walls once placed.
- Repairing them; upgrading turret damage, range or rate.
- Walls bought between runs, or walls with other sizes.
- Turrets in the spawn rules: enemies still spawn by the players only.

## Capabilities

### New Capabilities
- `turrets`: buying, holding, placing (keyboard with confirm, touch button), attracting enemies, shooting, taking damage.
- `built-walls`: buying in the pause shop, the placement view, placement rules, blocking movement and pathing, HP from enemy shots, and the per-player limit.

### Modified Capabilities
- `shop`: a new requirement, "Consumables in the shop", for rows 6 and 7, their prices, holding, availability, and reset clearing held turrets.
- `touch-controls`: new requirements for the Turret button, and for placing a wall on touch.

## Impact

- **Simulation (`src/game`):**
  - new `turrets.ts` and `builtWalls.ts`;
  - `types.ts`: `Turret`, `BuiltWall`, `Member.turrets`, placement state, `Progress.turrets`, and new input flags;
  - `walls.ts`: obstacles include built walls; open-cell keys include them;
  - targeting in `enemies.ts`, `shooters.ts` and `boss.ts`: the nearest of players and turrets;
  - shot collisions in `shooters.ts` and `boss.ts`;
  - `shop.ts`: purchases;
  - `step.ts`: placement modes;
  - `state.ts`: clearing at run start.
- **Input:**
  - `keyboard.ts`: keys 6 and 7, key 3 as turret, R for rotate in placement, Esc;
  - `mouse.ts`: right-click for rotate;
  - `INPUT_FLAGS` and `ONE_TICK_FLAGS`.
- **Client:**
  - `ui.ts` and `shopLayout.ts`: 7 rows, the placement view, and the HUD;
  - `render.ts`: turret and wall sprites, ghosts, and HP bars;
  - new turret and built-wall frames in the sprite sheet;
  - `main.ts`: aim during placement;
  - new touch buttons `#turret`, `#rotate-wall` and `#cancel-wall`.
- **Storage:** `progressStore.ts` saves `turrets`, and reads 0 when missing.
- **Tests:** unit tests for both features, session tests, and wording; the replays are unchanged.
