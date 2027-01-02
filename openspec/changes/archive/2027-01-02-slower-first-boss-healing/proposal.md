# Proposal

## Why

On Medium and Hard an arena's boss regains 5 health every second. At the first boss players still have their starting weapon: a Hunter who hits with every pistol shot deals 6 damage a second, and a Mage 8. So healing undoes nearly all of it, and a Hunter who misses now and then can't win at all without damage bonuses. Later bosses don't have this problem, because players are far stronger by then.

## What Changes

- On Medium and Hard the first kingdom boss that a group fights regains 1 health every second instead of 5. That is the laser boss, wave boss or charging beast, whichever they go to first.
- It stays so for all of that fight, and again if the fight starts over, until one of the three is defeated.
- All later bosses still regain 5 every second, and on Easy none regains any.
- `world/README.md` says so.

**Out of scope:** the healing of the second and third kingdom boss, the main boss, the Frost King and the Volcano King; the health, attacks, crowds and power-ups of any boss; Easy; the weapons of players; Survival; the line about difficulties in the lobby, which stays true.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `adventure-bosses`: how much an arena's boss regains depends on whether it is the first one.
- `adventure-difficulty`: the example for Medium says which boss it means.

## Impact

- **Rules:** `src/adventure/arena.ts` (how often a boss heals), `src/adventure/enemies.ts` (the call).
- **Text:** `world/README.md`.
- **Tests:** `arena.test.ts`, whose bosses are all first ones.
- No changes to messages, saved adventures or the world, and no new dependencies. Groups need the server to be restarted with the new version.
