# Proposal

## Why

Today almost everything a player carries falls to the ground when they die: keys, coins, dynamite, turrets and the three boss weapons. Any teammate who walks past gets it, and it is theirs from then on. Dying already costs a player their place in the game until somebody brings a heart; they shouldn't lose what they have found as well.

## What Changes

- Whoever dies keeps everything: items, keys, coins, boss weapons, buffs, powers and gear. They have it again when they are brought back, respawned or continue.
- Nobody can take anything from a body, except for **hearts**: those lie there for anyone, so that a dead player's own heart can bring them back.
- **The key of a dead teammate opens doors for the living.** It stays with the dead player, but nobody is stuck in front of the door it belongs to. Without this, a survivor in the Mirror Halls couldn't get on.
- The line that dead players see says that they keep their things.

Assumed, as the request doesn't name them: coins count as things, and dynamite and placeable turrets stay with the dead like the rest.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adventure-enemies`: what happens to a player's things when they die
- `adventure-checkpoints`: what players have after continuing
- `adventure-items`: a dead teammate's key opens doors
- `adventure-shop`: coins and bought things stay with the dead
- `adventure-weapons`: boss weapons stay with the dead
- `adventure-fights`, `adventure-map`, `respawn-command`: what lies at a body

## Out of scope

- Dropping things on purpose, which stays as it is, also for teammates.
- Leaving the group or losing the connection: keys and dynamite still lie there for the others, as now, also when a dead player leaves.
- Turrets that are already placed: they stay in the world, and teammates can take them back.
- Starting the adventure again, which still empties every bag.
- Survival, and how hearts work.

## Impact

- `src/adventure/items.ts` (what is put down at death, doors, missing key), `carried.ts`, the message in `src/render/adventureHud.ts`, the heart's description in `itemText.ts`.
- Tests that expect things at a body. Saved adventures stay usable.
