## Context

- **Ready check:** `allReady` in `src/game/step.ts` requires `m.ready` from every member, both for the next run and for resuming a paused one.
- **Out:** `resolveEnemyCollisions` sets `m.out = true`, the only place that does. Nothing records when. `isActive(m)` means `inRun && !out`; watchers have `inRun` false.
- **Buying for a paused run** already exists: Extra Life adds a life to every active player at once.
- **Placing a wall:** `buyWall` takes 200 coins, sets `placing = 'wall'` and clears `ready`. That kept a group paused until the wall was placed or cancelled. `resumeRun` does not touch `placing`.
- **Shop screen:** 640 units high. Row 8 is at y 514, the prompt at 552 and the ready names at 582. The map line at 612 is not shown while paused.

## Goals / Non-Goals

**Goals:**
- Players who can't play never hold up those who can.
- A revive that is safe wherever it happens and can't be paid for twice by accident.

**Non-Goals:**
- Reviving during live play, or from the shop after a run.
- Choosing whom to revive.
- Changing who may pause, wave scaling (`runPlayerCount` stays as it was at the start) or how the next run starts.

## Decisions

- **`allReady` looks at a different list when paused.** Paused: `activePlayers(state)`; otherwise all of `state.players`. Both need at least one member. A paused run always has an active player, because `endRunIfEveryoneOut` ends the run when the last one leaves.
- **Ready presses from members who aren't active are ignored while paused.** Otherwise a tick next to their name would suggest it matters. If they are revived they start as not ready, so the group waits for them.
- **`resumeRun` calls `cancelWall` for every member.** Only someone who isn't active can still be placing a wall at that point, because buying a wall clears `ready`. `cancelWall` already refunds and does nothing for anyone else.
- **`Member.outTick: number | null` records when a player went out**, from `state.runTicks`, set where `out` is set and cleared in `startRun` and on a revive. `reviveTarget(state)` picks the lowest `outTick` among members with `inRun && out`, with ties going to the lowest slot. A counter in the game state would also work, but needs its own reset.
- **`reviveCost(state)` and `buyRevive(state, buyer)` live in `src/game/shop.ts`** next to the other purchases. The cost is null when the game isn't a paused group run or nobody is out. Members are handled one after the other within a tick, so when two press 9 for one player, the second finds nobody out and pays nothing.
- **The revived player appears exactly where a teammate stands**: the buyer if active, else the active player with the lowest slot.
  - That spot is always open floor, on any map and with any built walls, so no search is needed. Players don't block each other and separate as soon as they move.
  - The alternatives were worse: the map's start point can be under a built wall or full of enemies, and the spot where they fell is where they were just hit.
- **State after a revive:**
  - `out` false, `outTick` null, `lives` 1, `ready` false, `invulnerableTicks` = `LIFE_INVULNERABLE_TICKS` (120, 2 seconds);
  - shield, boosts and fire cooldown cleared;
  - grenades, laser, turrets and the counts toward the next life kept.
- **A new `buy9` flag on Digit9 and Numpad9.** It is added to `INPUT_FLAGS` and to the server's `ONE_TICK_FLAGS`. Missing the second would make one press count on several ticks, and so could revive two players.
- **Layout.** The Team rows show only when the run is a paused group run, and only then do the prompt and names move down into the space of the hidden map line. A function returns the prompt and names positions for a state, used by both drawing and tapping. Starting values, to be tuned from screenshots:

  | Element | Group's pause shop | Elsewhere |
  | --- | --- | --- |
  | "TEAM" label | 538 | not shown |
  | row 9 | 562 | not shown |
  | prompt | 600 | 552 |
  | names | 626 | 582 |

- **Row text:** "Revive <name>", "1 out" (how many are out), "1 life", "10000 coins". With nobody out: "Revive", "0 out", and "nobody is out" in place of the price. A long name is shortened with "…" to fit its column.

## Risks / Trade-offs

- **A player who is out can spend the group's 10,000 coins on themselves.** The user chose this; every other purchase from the shared wallet works the same way.
- **A revived player who is away blocks resuming again,** since they are back in the run. Their teammates chose to revive them, and leaving the group or losing connection still stops the wait.
- **A player who is out can still pause the run,** as today. The players in the run can now resume without them.
- **An old browser tab with a new server** sends no `buy9`, which counts as not pressed. Reloading the page fixes it.
