# Proposal

## Why

In a group, whoever walks over something first keeps it. Buffs and powers can never change hands, and everything else only when its owner dies or leaves. So a sixth speed buff is wasted on one player while a teammate has none, and a key or a heart can't be given to the one who needs it.

## What Changes

- **Drop items:** in a group's adventure, a chosen item in the inventory has a Drop button. One piece of it lies on the ground where the player stands, for a teammate to pick up.
- **Buffs and powers too:** speed, attack speed, damage, piercing, shield, heavy rounds, ricochet and frost rounds can be dropped, like keys, dynamite, turrets, letters, hearts and the three boss weapons. They stop working for the one who drops them, and work for whoever takes them.
- **Drop coins:** a button in the inventory puts 50 coins on the ground, or all that are left.
- **Not picked up again at once:** players take back what they dropped only after they have gone away from it.
- The inventory stays open after dropping, so that several things can be dropped one after the other.

**Out of scope:**
- crafted items, Dash and materials: every player can get these, and crafted items stay with who made them
- lives, and solo adventures, where there is nobody to drop anything for
- giving something straight into a teammate's inventory, trading, or reserving a dropped item for one player
- throwing items, or dropping the whole inventory at once
- a key for dropping; it works with a click or a tap in the inventory
- changes to what falls to the ground when a player dies or leaves
- Survival

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adventure-items`: dropping items on purpose, the button for it, and when players pick up again what they dropped.
- `adventure-shop`: dropping coins, and when players pick them up again.

## Impact

- **Game rules:** `src/adventure/items.ts`, `shop.ts` and `carried.ts`; the types of inputs, items and coins on the ground in `src/game/types.ts`.
- **Group play:** a new field in the inputs, checked by the server, in `src/net/messages.ts` and `inputs.ts`. Server and browsers have to be from the same version.
- **Screen:** `src/ui/inventory.ts`, its styles in `index.html`, and `src/main.ts`.
- **Balance:** a group can put its damage power-ups and buffs on one player. That is wanted, and the limit of 5 speed and attack speed buffs still holds.
- **Dependencies:** none added.
