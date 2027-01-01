# Design

## Context

Items on the ground are of two kinds: those at their first place, and `state.dropped`, which holds what dead or departed players left. `pickUp` in `src/adventure/items.ts` gives whatever lies within 30 units to the first player there, buffs included, and maps, hints and notices read the same list. So a dropped item needs no new way of being picked up, drawn or sent. What is missing is a way to put one there on purpose.

While the inventory is open in a group, `main.ts` sends no input at all for the character. Shops do the same but send their purchases, which is the pattern to follow.

## Goals / Non-Goals

**Goals:** any item but those every player can get for themselves changes hands with one click; no item is lost or doubled, also at 200 ms.

**Non-Goals:** trading, reserving, throwing, and anything listed as out of scope in the proposal.

## Decisions

### 1. An item lies where its owner stands
That place is always free, in the right room and reachable, since a player is there. Putting it some steps ahead would need checks against walls, doors, blocks, holes and the room's edge, and could still lock a key in behind a gate.

### 2. `by`: who dropped it, until they have gone away
Lying at the owner's feet, it would be picked up again in the same tick. So `DroppedItem` and `CoinPile` get an optional `by` with the slot of who dropped it. `pickUp` and `takeCoins` skip what is `by` the member, and remove the mark once the member is more than `PICKUP_REACH` away, also through a teleport. Others ignore it. A waiting time instead would give items back to a player who stands still with the inventory open.

`by` is separate from `from` (who died with it): what was dropped on purpose isn't given back when a group continues from a checkpoint. When someone leaves the group, both marks with their slot go, since the next one to join gets that slot.

### 3. One list in the input
`InputState` gets `drop?: (number | 'coins')[]`: the numbers of the items to drop, in order. When inputs are merged because several arrive at once, the lists are joined, so that two quick presses are two drops; `heldInput` empties it. `sanitizeInput` takes at most 8 entries that are whole numbers of 0 or more, or `'coins'`. A flag per press, as shops use, can't name an item and would lose a second press.

`dropFrom(state, input, m)` in `items.ts` runs in `adventureTick` before picking up, on the server and in the browser running ahead. For each entry it checks that this is a group, that the member is alive and has the item, and that `isDroppable` holds.

### 4. What can be dropped
`isDroppable` in `carried.ts` is everything but Dash and the crafted kinds. `isBuff` stays as it is, since it decides what falls at death. Materials and lives are never in `m.items`.

The inventory groups equal items, whose numbers can differ. Each line gets the number of its first item, which is the one that is dropped.

### 5. The shield
Dropping the last shield power sets `shielded` to false. `shieldTicks` stays, and counts only while the member has the power. So passing one shield power round never makes a shield ready early for someone who has used theirs.

### 6. The window
Drop is a second, plain button beside Read, Light or Place, and never closes the inventory. Coins and "Drop 50" (or "Drop 30" with 30 left) are in the line with Close, so the grid of items keeps its size. Both only exist when `state.mode` is `group`, also while only one member is there. Dropping the last piece unselects the line, as happens today when an item is used up.

## Risks / Trade-offs

- **All damage on one player.** → Wanted, and chosen by the user. Everyone else does less damage, so the group's total stays the same, except for what piercing through crowds and multiple cannons make of it.
- **A weapon's or key's owner drops it by mistake.** → It needs two clicks, and it lies at their feet.
- **Things dropped in an arena before everyone dies.** → They stay there, as what the dead leave does today, and can be fetched after continuing.
- **Several things on one place cover each other.** → As at a body today; the map and hovering show them, and whoever walks there gets all of them.
- **Larger updates.** → `by` is a few bytes, and only on things just dropped.
