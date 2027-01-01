# Proposal

## Why

Easy is meant for players who want a relaxed adventure, but the laser bot, the reward for opening a cell at the crossroads, helps them only every 3 seconds, as on Medium and Hard. On Easy it should be a real help.

## What Changes

- On Easy a laser bot fires every second instead of every 3 seconds. On Medium and Hard it stays at every 3 seconds.
- Its description in the inventory, and `world/README.md`, say both.

**Out of scope:** the laser boss, the bot's damage, reach and choice of target, the blast wave and the ring cannon on Easy, other changes to bosses or enemies to make up for it, and a new line about it in the lobby.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `adventure-weapons`: how often the laser bot fires depends on the difficulty.
- `adventure-difficulty`: one more point in which Easy differs.

## Impact

- **Rules:** `src/adventure/difficulty.ts` (one more value in the table), `src/adventure/weapons.ts` (uses it).
- **Text:** `src/adventure/itemText.ts`, `world/README.md`.
- No changes to messages, saved files or the world, and no new dependencies. Groups need the server to be restarted with the new version.
