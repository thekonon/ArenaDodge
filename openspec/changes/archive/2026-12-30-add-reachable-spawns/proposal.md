# Proposal

## Why

On Divide, enemies appear just off-screen near a player. That spot can be on the far side of a wall: for example, above the long horizontal wall while the player is in the start room below it. Such an enemy has to walk the long way round the T walls. It takes far longer than the others to arrive, or it waits behind the wall, and the player has to go and find it before the wave is cleared. Every enemy should be able to walk in and reach the players within a few seconds of the others.

## What Changes

- On maps that spawn off-screen (Divide), a spawn spot is accepted only if its **walking way to the nearest player is not much longer than the straight line**: at most 1.3 × the straight distance plus 60 units. The walking way is measured round the walls for that mover's size. This means "on the same side of the walls as a player": the enemy just walks in.
- This applies to close-combat enemies, shooters and the boss alike.
- The other spawn rules stay:
  - off every player's screen;
  - within 300 units of a view;
  - clear of walls;
  - at least 200 units from every player.
- More attempts are allowed on these maps. If none passes, the attempt with the smallest detour (that still passes the other rules) is used instead of the last one tried, so a fallback still has a short way in.
- The old one-screen arena (`classic`) keeps its edge spawning exactly; its replays don't change. Divide's recorded replays change and are re-recorded.

## Out of scope

- How enemies walk once spawned (the path field and chasing are unchanged).
- Spawn distance, band width or timing; how many enemies spawn.
- Pickups (they already appear on screen).
- New maps; random wave walls (Divide has none).

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `game-maps`: "Enemies arrive from off-screen" now requires a short way in, and a new requirement, "Spawns have a short way in", defines the detour rule and its best-detour fallback.

## Impact

- `src/game/enemies.ts`: the off-screen spawn check and fallback.
- `src/game/walls.ts`: a small helper giving a point's walking distance to the nearest player from the path field (this already exists internally).
- `src/game/constants.ts`: the detour factor, slack and attempt count.
- Tests:
  - `src/game/maps.test.ts`: the new spawn checks;
  - `src/game/coop.test.ts`: re-recorded Divide replays.
- No network, rendering or UI changes.
