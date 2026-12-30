## Why

When a group pauses, the run continues only once every member is ready, including players who are out and have nothing left to play. One of them stepping away blocks everyone else. Being out is also final: a player hit early in a long run can only watch, and the group has no way to spend its coins on getting them back.

## What Changes

- **Resuming a paused group run** waits only for the players still in the run. Members who are out, or who joined during the run and are watching, are no longer waited for.
- **Reviving:** a group's pause shop gets a "Team" group with one row, key 9: revive a teammate for 10,000 coins from the shared wallet.
  - It brings back the player who has been out longest, and the row names them. Press again, and pay again, for the next one.
  - Any member can buy it, including a player who is out, for themselves.
  - The revived player returns with 1 life, next to a teammate, and can't be hurt for 2 seconds.
  - They are then in the run, so the group waits for their ready mark too.
- **Wall being placed:** if the run resumes while a player who is out is still placing a wall, the placement is cancelled and its 200 coins are refunded.
- **Unchanged:**
  - starting the next run still waits for every connected member, because everyone plays in it;
  - anyone in the group can still pause;
  - solo play.

## Capabilities

### New Capabilities

None. Reviving is part of the group's pause shop.

### Modified Capabilities

- `pause-shop`: who must be ready to resume a group run, and the new revive purchase.
- `co-op-play`: being out lasts until the player is revived or the run ends.
- `shop`: the "Team" group with row 9 in a group's pause shop; key 9 does nothing while the cannon layout is open.
- `built-walls`: a wall still being placed when the run resumes is refunded.
- `touch-controls`: a tap on row 9 buys it.

## Impact

- **Game rules:** `src/game/step.ts` (ready check, resume, key 9), `src/game/shop.ts` (price and purchase), `src/game/collisions.ts` and `src/game/members.ts` (when a player went out), `src/game/constants.ts`.
- **Input and network:** a new `buy9` input flag in `src/game/types.ts`, `src/input/keyboard.ts`, `src/net/messages.ts` and `server/session.ts`. The browser and the server must be updated together, as they are when built from the same commit.
- **Screen:** `src/render/shopLayout.ts`, `src/render/ui.ts`, `src/render/players.ts` and `src/render/prompts.ts`.
- **Saved data:** none changes. Whether a player is out is never saved.
