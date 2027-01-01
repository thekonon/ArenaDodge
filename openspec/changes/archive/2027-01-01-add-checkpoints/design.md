# Design

## Context

See proposal.md for why. What shapes the approach:

- `loseIfNobodyAlive` sets `phase = 'lost'` and leaves everything else as it is, because the `respawn` command can take a lost adventure up again. So nothing is missing when a group continues.
- `state.beaten` holds the numbers of won arenas **and** fight rooms, in the order they were won.
- `updateEnemies` already sends enemies home, removes what a boss brought and restores an arena's boss in rooms without players; `updateFights` drops the fight of an empty room.
- `leaveItems` puts all but buffs on the ground when someone dies or leaves, as loose things without an owner.
- On the lost screen `shopTapAction` turns a tap anywhere into `action`. The Leave button there is a page element (`adventureMenu.ts`).

## Goals / Non-Goals

**Goals:**
- No copy of the game is stored: a checkpoint is worked out from `beaten`.
- Nothing about the sample world is written into the code.

**Non-Goals:**
- A way to store an adventure outside of memory.

## Decisions

### 1. What a checkpoint is
The last number in `beaten` whose room is an arena (`waves === 0`). `checkpointOf(state)` returns that room and the teleport to arrive on. Nothing new is stored but `state.continues`, how often the group has continued.

*Alternative:* a full copy of the state when a boss falls, and going back to it. That would also take away everything found since, double the memory of a group, and was not what we agreed on: players keep their things.

### 2. Where they continue
Where the arena's marked teleport leads. In `lay` in `world.ts` each arena gets `checkpoint`, the number of the teleport to arrive on. All four arenas of today get the mark on the one to the crossroads. The Throne Room moves it when the frozen world is added.

*Alternative:* in the arena itself. It needs no property, but leaves players two rooms from the next shop, and after the main boss next to the exit.

### 3. Continuing
`continueAdventure(state)` in the new `checkpoints.ts`:
1. gives back what lies at the bodies (decision 4)
2. brings everyone back with `revive(m, 2)`, `fullLives` unchanged, shield ready if they have the power, cooldowns at 0
3. moves them with `arrive` onto the teleport, as if they had just come through it
4. clears `bullets`, `shooterShots`, `bossShots`, `waves`, `playerWaves`, `thrown`, `botShots`
5. sets `phase = 'playing'`, `shopTicks = 0` and `continues + 1`

The next tick does the rest: rooms without players go quiet on their own. Burning dynamite goes on.

### 4. Whose things these are
`dropped` and `coins` entries that come from a death get `from`, the member's slot. On continuing, those with a slot still in the group go back to that member. Picking something up removes the entry, and dying with it makes a new one, so the last owner gets it. When someone leaves, `from` is removed from their entries, because the next one to join gets the same slot. Weapons and heavy rounds that somebody already has stay on the ground, as when walking over them.

*Alternative:* remembering everyone's items at the moment of death. Then a key that a teammate picked up since would exist twice.

### 5. Choosing
`action` continues if that is possible, otherwise it starts again, as today. The existing `reset` press (R) starts over. `stepAdventure` looks at them in member order and uses the first one. `shopTapAction` gives nothing on the lost screen while continuing is possible; the two buttons are page elements next to Leave and send `action` and `reset`.

### 6. Limits
`continues: number | null` in `DIFFICULTIES`: null, 3 and 1.

## Risks / Trade-offs

- [A group continues by accident and uses its only one on Hard] → Space is the choice nearly everyone wants, starting over can't be undone at all, and nothing is chosen in the first half second.
- [Endless tries on Easy make bosses too easy] → That is what Easy is for, and the boss is back at full health each time.
- [Someone dies inside a room whose way in is one-way] → They are at the checkpoint, not at their body, so nobody can be stuck.
- [Updates get bigger by `from`] → One small number for each thing left by a death.
