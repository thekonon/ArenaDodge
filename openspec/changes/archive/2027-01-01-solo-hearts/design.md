# Design

## Context

- A tick ends in `stepAdventure`: `hurtPlayers` finds who was killed, sets their lives to 0 and lets their things fall (`leaveItems`), then `bringBack` uses hearts for dead teammates, then `loseIfNobodyAlive` ends the adventure.
- `takeHit` and `resolveHits` have set `out` and `outTick` by then.
- `state.mode` is `'solo'` only in the browser's own game. Someone alone in a group has `'group'`.
- `GOODS` is one fixed list. The shop window makes one row for each, and `buy1` to `buy5` are its indexes, in the rules and in the window.
- `sparedTick` of a member already shows a message for 3 seconds (practice rooms).

## Goals / Non-Goals

**Goals:** a heart saves a solo player. Groups behave exactly as before.

**Non-Goals:** see "Out of scope" in the proposal.

## Decisions

**1. In `hurtPlayers`, before anything falls to the ground.** For each killed member, if the mode is solo and they have a heart: remove one, set `out = false`, `outTick = null`, `lives = 1`, `invulnerableTicks = LIFE_INVULNERABLE_TICKS` and `savedTick = runTicks`, and go on with the next. Otherwise as today. So no item has to be picked up again, and no later part of the tick ever sees the player dead: arenas, fights and the exit need no change.
*Instead of:* doing it in `bringBack`, where the heart would already lie on the ground.

**2. Practice rooms** never kill, so they use no heart. **The shield** takes a hit before a life is lost, as today.

**3. `Member.savedTick: number | null`** for the message "A heart brought you back with 1 life.", shown by `adventureHint` like `sparedTick`. It is cleared at the start. Groups send it as null.

**4. `goodsFor(mode)`** in `shop.ts` gives the goods a player sees: all of them in a group, all but the heart alone. `buyFrom` and `shopRows` use its order for the keys. The refusal `'groups only'` and its text go.
*Instead of:* leaving a gap (1, 2, 3, 5). Numbers that follow what is shown are what the pause shop does too.

**5. The window** keeps its rows, made once, and binds them by their place: row 4 shows whichever good is fourth, and rows without a good are hidden. The icon is then set when the good in a row changes, because the same page can be used for solo and then for a group.

**6. The description** is one text for both: it says what the heart does alone and in a group. Item texts know nothing of the mode, and letters, gifts and the map use them too.

## Risks / Trade-offs

- **Solo adventures get easier** → the user asked for it. 1 life and a used-up heart keep each rescue small, and the shop sells none.
- **Players used to key 5 press it alone** → it does nothing there, and the window shows the number 4.
- **A player stands up in the middle of a crowd or a laser** → 2 seconds of safety, as for teammates. That is twice as long as an enemy's marked laser takes.
