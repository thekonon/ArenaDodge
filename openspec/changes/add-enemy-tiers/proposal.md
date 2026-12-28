# Proposal

## Why

Every enemy is the same red circle that dies to one bullet, so later waves only get harder by being faster and more numerous. Now that the shop makes the player permanently faster and quicker-firing, the game needs tougher enemies that take more bullets to bring down.

## What Changes

- Enemies get a **tier** from 1 to 4. Each tier has its own colour and size, and takes one more bullet to destroy than the tier below:

  | Tier | Colour | Radius | Bullets to destroy | First wave |
  |------|--------|--------|--------------------|------------|
  | 1    | Red    | 12     | 1                  | 1          |
  | 2    | Yellow | 14     | 2                  | 3          |
  | 3    | Green  | 16     | 3                  | 5          |
  | 4    | White  | 18     | 4                  | 7          |

- A new tier unlocks every 2 waves (wave 3, 5 and 7). Tier 4 is the last, so from wave 7 on, waves only get harder through speed and enemy count, as they do now.
- A bullet that hits an enemy above tier 1 knocks it down one tier: it changes to that tier's colour and size and keeps chasing. Hitting a tier-1 (red) enemy destroys it, as it does today.
- When a wave spawns, each enemy picks a random unlocked tier, weighted towards lower tiers. With 2 tiers unlocked, about 2 in 3 are red and 1 in 3 is yellow. With all 4 unlocked, the split is 40% / 30% / 20% / 10%. Waves 1 and 2 are all red, exactly as now.
- The number of enemies per wave (2 + 2 × wave) does not change. All tiers move at the same speed for their wave.
- **Scoring:** every bullet hit on an enemy scores +25, whether it knocks the enemy down a tier or destroys it. A yellow enemy is worth 50 in total and a white one 100. Today only kills score, and a kill is the only kind of hit, so tier 1 is worth the same as before.
- A shield still removes the enemy it touches outright, whatever its tier, and still scores nothing.
- Touching uses each enemy's own radius, so bigger enemies are easier to hit and easier to bump into.

### Out of scope

- Different speeds, movement patterns or abilities per tier. Every tier chases the same way.
- Boss enemies, enemies that split into several smaller ones, and enemies that shoot.
- Health bars or hit flashes. The colour change on each hit is the only feedback.
- Changing wave length, enemy count, speed scaling, spawn distance or the shop.
- Making the shield or power-ups interact differently with tiers.

## Capabilities

### New Capabilities

None. Tiers are part of how waves get harder, so they belong to `enemy-waves`.

### Modified Capabilities

- `enemy-waves`:
  - adds the enemy tiers and when each one unlocks;
  - "Wave spawning" picks a tier for each enemy;
  - "Enemies chase the player" uses each tier's radius instead of a fixed 12.
- `player-shooting`: "Bullets destroy enemies" becomes: a hit knocks the enemy down one tier, and only a tier-1 enemy is destroyed.
- `game-session`: "Scoring" pays +25 per bullet hit instead of per enemy destroyed.
- `power-ups`: "Shield absorbs one hit" states that the shield removes an enemy of any tier.

## Impact

- `src/game/types.ts`: `Enemy` changes from a bare position to a position with a `tier`.
- `src/game/enemies.ts`: tier unlocks, the weighted tier pick when a wave spawns, and radius per tier.
- `src/game/shooting.ts`: a hit lowers the tier or removes the enemy, and uses the enemy's radius.
- `src/game/collisions.ts`: player contact uses the enemy's radius.
- `src/game/scoring.ts` and state: count hits rather than kills.
- `src/render/render.ts`: each enemy is drawn in its tier's colour and size.
- Tests that build enemies as `{ x, y }` need a tier. Waves 1 and 2 use no extra random draws, so seeded tests for those waves keep the same enemy positions.
