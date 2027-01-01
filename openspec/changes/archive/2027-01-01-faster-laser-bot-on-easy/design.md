# Design

## Context

- `fireBot` in `src/adventure/weapons.ts` sets the owner's `botTicks` to `BOT_EVERY_TICKS` (3 seconds) after each shot, and the bot fires again when they have run down.
- What differs between difficulties is in one table in `src/adventure/difficulty.ts`, which rules read with `rulesOf(state)` and never by name.
- The laser of a shot is seen for a third of a second. The bot takes 3 seconds to fly once around its owner.
- `itemDescription` knows the item, but not the adventure. The inventory, the line over an item on the ground, and the list of gifts all use it.

## Goals / Non-Goals

**Goals:** one value in the table, and no change at all on Medium and Hard.

**Non-Goals:** see "Out of scope" in the proposal.

## Decisions

**1. `botEvery` in `DifficultyRules`,** in ticks: 1 second for Easy, 3 for the others. `fireBot` uses it instead of the constant, which goes.

**2. One description for all difficulties:** "Flies around you. Every 3 seconds, or every second on Easy, it shoots the nearest enemy you can see, for 5 damage and your extra damage on top."
*Instead of:* the time of the current difficulty. That would need the state in every place that describes an item, also in the host's list of gifts, which belongs to no adventure.

**3. Nothing else is balanced against it.** More help on Easy is the purpose. The boss bot measures how much shorter the fights get, so that it is known.

## Risks / Trade-offs

- **Fights on Easy get shorter,** most of all the main boss, when players have collected damage bonuses, since the bot adds all of them to each shot → measured and told to the user before the play-test.
- **More shots in a group's updates** → a shot is 20 ticks in the state, so there is never more than one for each bot, as today.
- **A running group** → takes the new time with its next shot once the server has the new version; there is nothing to convert.
