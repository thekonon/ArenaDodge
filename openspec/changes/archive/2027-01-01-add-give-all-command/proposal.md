# Proposal

## Why

To try out whether all rewards of the adventure work, the host or a solo player has to type `give` about thirty times, or beat every boss first. One command should hand out everything at once.

## What Changes

- In the server window, `give all <player>` gives a player everything the adventure has to offer (`give all Ana`, or `give all Ana in Friends`).
- In a solo adventure the browser's console does the same with `adventure.give("all")`.
- "Everything" is as much of each item as does something: all buffs up to their limit, every power and weapon, a heart, dynamite, a turret, every key and letter, the lives of all arena bosses, and 1000 coins.
- It only adds what is missing. Typing it twice doesn't pile things up.
- The inventory shows five rows of items instead of four, and a scrollbar no longer covers them. With everything in it, it has 17 kinds, which a late game can reach as well.
- The help and `world/README.md` name it.

**Out of scope:** beating bosses, opening doors, checkpoints or exploring rooms by command, a command for a whole group at once, taking things away again, Survival, choosing the amounts, and any change to giving single items.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `item-gifts`: one command gives a player everything.
- `adventure-items`: the inventory shows all kinds of items whole.

## Impact

- **Rules:** `src/adventure/gifts.ts`.
- **Server:** `server/commands.ts` (the word `all`, and the help).
- **Browser:** `src/main.ts` (the same word in `adventure.give`).
- **Inventory window:** its sizes in `index.html`.
- **Text:** `world/README.md`.
- No new messages between browser and server, no new dependencies, and nothing changes in saved files.
- The planned Ricochet and Frost rounds are included by themselves once they are in the list of gifts.
