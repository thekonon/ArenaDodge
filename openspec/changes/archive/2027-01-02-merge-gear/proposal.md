# Proposal

## Why

Each body part holds one piece of gear, so the armour that a class has made at its crafter and the other gear of an adventure exclude each other. A Hunter with the Hunter's coat has no use for Plate armour, and a Mage in Mage's shoes goes without Winged boots. Materials, puzzles and finds are wasted on things that end up in the bag.

## What Changes

- A piece of class armour can take in **one other piece for the same body part** and then has the benefits of both: Hunter's coat with Plate armour, Hunter's cloak with a Heat cloak, Hunter's boots with Winged boots, Hunter's hood with a Guardian helmet. The leather set can be merged too.
- The crafter of the player's class does it, on a second page "Merge" of the window, for **200 coins**.
- It is **permanent**: the added piece is used up and can't be taken out or replaced. The window therefore asks once more before it merges.
- The merged piece still gets better with gems, as before.
- The inventory shows what is merged and what both give.

The Hunter's cloak and Plate armour from the request are worn on different body parts (shoulders and body). They already work together today and need no merging.

Assumed, as the request doesn't say: a merge belongs to the player who paid for it, like the gems in a piece. If they drop the piece, whoever takes it gets it without the added one.

## Capabilities

### New Capabilities

- `adventure-merging`: merging gear into class armour: what fits, what it costs, what it gives, and what becomes of it

### Modified Capabilities

- `adventure-gear`: a slot can hold a merged piece, which works like both
- `adventure-crafting`: Winged boots and Snowshoes add up with class boots that they are merged into
- `adventure-save`: merges are kept when a player comes back, and adventures saved before this change can be continued

## Out of scope

- Merging across body parts, more than one piece into the same one, or two pieces without class armour (such as Winged boots with Obsidian boots).
- Merging weapons, upgrades, powers or buffs.
- Taking a merge apart, or moving it to another player.
- New items, new pictures for merged pieces, and other values of existing gear or enemies.
- Survival and its shop.

## Impact

- Rules: `src/adventure/gear.ts`, `carried.ts`, `armour.ts`, `crafting.ts`, `heat.ts` and `lives.ts` (through `wears`), `items.ts` (starting over), `save.ts` (version 7), and a new field of members in `src/game/types.ts` and `members.ts`.
- Screen: `src/ui/craftWindow.ts`, `src/ui/inventory.ts`, `src/main.ts`, `index.html`; the crafting sound in `src/effects/watch.ts`.
- Groups: the server has to be restarted with the new version, and everyone has to reload.
