## Why

One unshielded hit ends a run, which makes long runs on the big maps fragile. Spare lives you buy in the shop, and earn back by playing well (killing enemies) or by surviving (lasting waves), give a new long-term goal and a second chance.

## What Changes

- **Lives:** every player has lives. A run starts with full lives: 1 by default, raised by the new shop upgrade **Extra Life** (key 8, 3 levels for 400, 800 and 1,200 coins, up to 4 lives).
- **Losing a life:** an unshielded hit while holding more than one life costs one life instead of putting the player out. It works like a shield break: what hit you is removed (the boss stays), and you can't be hurt for 2 seconds, blinking. With one life left a hit puts you out as today. A shield is always used before a life.
- **Earning lives back,** with two independent counters per player, each giving +1 life up to the maximum (a refill at full lives is not kept):
  - every 100 kills: an enemy or shooter removed completely by that player's bullets, cannons, grenades, laser or turrets counts as 1, and so does the boss; dropping a tier doesn't count, and nor does an enemy removed by a shield or a lost life;
  - every 5 waves passed in the run (on reaching waves 6, 11, 16, …).
- **Group:** the Extra Life level is shared like every group upgrade; each player has their own lives and counts their own kills.
- **HUD:** your lives as hearts (shown when you can hold more than 1), and how far you are from the next life ("next ♥: 37 kills · 2 waves").
- **Pause shop:** buying Extra Life during a paused run also adds the new life at once to every player still in the run.
- The Extra Life level is saved with the rest of the progress, and older saves load at level 0.

## Capabilities

### New Capabilities

- `player-lives`: lives, losing one, the two refill counters, kills and who they count for, the Extra Life upgrade, lives in a group, and the HUD.

### Modified Capabilities

- `game-session`: "Touching an enemy ends the run": the hit costs a life while one is spare.
- `co-op-play`: "Out for the run": out only when hit on your last life.
- `shooter-enemies`: "Hit by a shooter shot": costs a life like any other hit.

## Impact

- **Simulation (`src/game`):**
  - collisions: a life is used after the shield;
  - kill attribution: an `owner` on bullets and grenades, credited where enemies, shooters and the boss are removed;
  - waves: the 5-wave refill;
  - `Member` gains `lives`, `killsTowardLife` and `wavesTowardLife`;
  - `Progress` gains `lifeLevel`, with its parsing and reset;
  - the shop buys Extra Life with `buy8`.
- **Input:** `buy8` on key 8, in `INPUT_FLAGS` and `ONE_TICK_FLAGS`.
- **Rendering:** a shop row for key 8 (the shop layout moves down a little), and hearts and the refill line in the HUD.
- Replays where nothing is bought stay unchanged: with 1 life, a hit still puts the player out.
