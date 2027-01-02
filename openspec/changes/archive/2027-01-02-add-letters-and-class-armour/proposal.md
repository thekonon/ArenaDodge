# Letters and class armour

## Why

The rooms are full of text on the floor: names, explanations and the solutions of puzzles all lie open, so nobody has to look for anything. Rooms look like manuals, and reading gives no advantage. And each class has its own weapons but the same armour as everyone else, while bosses leave nothing that lasts on a piece of gear.

## What Changes

- **Signs only in the tutorial.** Text on the floor stays in the left half of the starting area, in the combat guide and in the Ice Trial. All signs in every other room go.
- **Letters instead.** Each of those rooms with something to say has a letter near the way in. It says what its signs said: which enemies wait, how a boss is beaten, in which order plates are pressed, which portal leads where. Whoever walks past without reading has to find out the hard way.
- **Everyone takes their own letter.** Like weapons, a letter stays for teammates, can't be dropped and isn't lost by dying. **R** or the touch Read button opens the newest one at once; all stay in the bag.
- **Two simple materials**, hide and iron, which lie openly in the levels of the three kingdoms.
- **Three class crafters** in the yard of the starting area: one each for Hunters, Mages and Warriors. Each makes four pieces of armour for their class (head, shoulders, body, boots) of hide and iron. That is tier 1, already better than the leather set.
- **Upgrade gems.** Each of the six arena bosses leaves one gem when defeated. It counts for everyone in the group, and each player uses it once: on the weapon in hand (2 levels, up to 3 gems) or on one piece of class armour that they wear (the next tier, up to tier 3).
- **BREAKING:** adventures saved before this can't be continued, because the rooms and what is saved change.

## Capabilities

### New Capabilities

- `adventure-class-armour`: simple materials, the crafters of the three classes, their armour and its tiers, and upgrade gems.

### Modified Capabilities

- `adventure-items`: letters are there for every player, stay with them and can be read at once with a key.
- `adventure-kingdoms`: signs only in the tutorial, letters in all other rooms; crafters in the yard; a gem in each arena; hide and iron in the kingdoms.
- `adventure-rooms`: new item kinds `hide`, `iron` and `gem`, crafters for a class in a room file, and the control `{read}` for signs.
- `adventure-crafting`: more materials than three.
- `adventure-gear`: where class armour is worn, and its lives.
- `adventure-save`: letters stay with a player who is gone.

## Out of scope

- No damage or other penalty for not having read a letter, and no check whether somebody did: not knowing is the punishment.
- No fourth tier, no sets with a bonus for wearing all four pieces, no armour for a class other than one's own.
- Gems don't work on leather gear or on what the old craftsman makes; his eight items and their recipes stay as they are.
- Armour isn't drawn on the character. No changes to Survival.
- Messages on the screen (a locked door, a cracked wall, heat) stay: they aren't text on the map.

## Impact

- `world/*.tmj`: signs removed in 30 rooms, letters, hide, iron, gems and crafters added; `world/README.md`.
- `src/adventure/`: `room.ts`, `world.ts`, `recipes.ts`, `crafting.ts`, `gear.ts`, `carried.ts`, `items.ts`, `itemText.ts`, `gifts.ts`, `save.ts`.
- `src/ui/` (craft window, inventory, touch buttons), `src/render/` (crafters, items, notices, prompts), `src/input/keyboard.ts`, `src/main.ts`.
- `scripts/generate-sprites.mjs` and the sprite sheet: 12 pieces of armour, 3 materials, 3 crafters.
- Saved adventures: a new version, older ones can't be continued.
