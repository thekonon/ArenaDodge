# Design

## Context

- Each member has `worn` (one kind per slot), `gems` (per weapon or class piece) and `crafted`. `wears(m, kind)` answers every question about special gear: shield, heat, lava, snow, cap, pads. `armourBonus` adds up what class armour gives, `livesOf` in `gear.ts` the lives of one piece.
- Each class has exactly one piece per slot, so a piece of other gear decides by itself which class piece it goes into.
- Crafting runs in `craftFrom`, on the server and ahead in the player's browser. It gets `buy1` to `buy8`; what is done with gear comes as texts like `wear:snowshoes` in `input.gear`, which the server checks against a pattern.
- In groups a browser sends only the `buy` keys while the crafter's window is open.
- A save has a version, now 6, and version 5 is still read by filling in new fields.

## Goals / Non-Goals

**Goals:** both benefits with few rules, and no case in which a merge heals repeatedly, is paid twice or can be lost.

**Non-Goals:** a general system for combining any items.

## Decisions

### A merge is stored like gems, apart from the item
A new field `merged: Partial<Record<ArmourKind, ItemKind>>` of each member says what is in which class piece. The added piece leaves `items`. Alternative: a new kind of item for each pair (30 pairs with names, pictures, numbers in saves). Rejected as far too much. Alternative: storing it on the item itself. Items are plain numbers, so this would change dropping, saving and every message.

The result is that a merge stays with its player when the piece changes hands. Gems already work that way, so players have one rule to learn. What is lost to a teammate is only the added piece.

### `wears` includes what is merged
`wears` is true for what is in `worn` and what is merged into it. Shield, heat, lava, snow, cap and pads then work without further change. Three places need more:
- `walkFactor`: other boots and class boots already add up there, so only the `wears` change is needed. At most this is 100% + 50% buffs + 25% skill points + 35% + 25% = 235%.
- Lives: a helper gives the lives of a piece together with what is in it, used by putting on, taking off, `armourLives` and dropping.
- `ownedOf` and `hasTaken` also count merged pieces, so nobody makes, finds or is given one again. Otherwise a leather vest could be taken again for a life.

The inventory asks `worn` for what is in a slot, and merged pieces aren't in `items`, so nothing appears twice.

### `merge:<kind>` in `input.gear`, handled by `craftFrom`
It fits the server's pattern, and the kind is enough (see Context). `useGear` ignores it, as it doesn't know where the player stands; `craftFrom` requires the crafter of their own class, both pieces, an empty place in the class piece and 200 coins. While the window is open the browser sends these texts along with the `buy` keys, and no others. Alternative: using `buy6` to `buy8`. There are up to ten pieces, and the server and browser would have to agree on a changing order.

### Lives: the difference, once
Merging takes off what is worn in that slot, puts the merged piece on, and adds to the lives exactly what the most has grown by. It can't be negative, as the result holds at least what was worn there before. Since each class piece merges once per adventure, this can't heal repeatedly. Someone with nothing worn there gets the lives of both pieces back; that is accepted for 200 coins, twice the price of a life, and once.

### 200 coins
Lives cost 100 and a potion 150. A full set of four merges costs 800 coins, which is a real amount next to levels but reachable in one kingdom's fights. It is one constant, to be changed after the play-test. Materials stay free of it: hide, iron, steel, crystals, feathers and gems are counted exactly for what they make today.

### A second page, and asking once more
On a phone the window is full with four pieces and the weapon, so merging gets its own page, with two buttons in the title. The page shows one row for each piece that the player has, at most ten, and scrolls. Because merging is permanent, the button first changes to "For good?" for 3 seconds. Presses within 0.4 seconds count as one, so that a double click doesn't confirm. This is in the window only; the server merges on the one request that follows.

### Save version 7
`merged` is filled with `{}` for versions 5 and 6, so running adventures go on. Older servers and browsers can't read version 7.

## Risks / Trade-offs

- **Players become stronger.** Most: 2 more lives on the body, 25% speed, a shield beside the hood's attacks. Bosses stay as they are; the play-test on Hard decides whether the price or something else has to change.
- **Speed through walls.** At 235%, with a speed power-up and dash on top, a step could be longer than a thin wall. The existing test that runs against walls with every bonus is extended by merged boots and skill points.
- **A wrong permanent choice.** The page says what both give and asks again. There is no way back, as decided.
- **A dropped class piece takes the added benefit out of use** for its owner until they have it again. The inventory's description says that the merge is theirs.
- **Both sides of a group must be new.** An old browser would ignore `merged` and show wrong lives for a moment; as with earlier changes, restart the server and reload.
