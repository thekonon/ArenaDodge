# Proposal

## Why

The shop sells six small levels, and after a few rooms a player has bought them all and coins are worth little. Players should be able to build their own character over the whole adventure, have something of their class to use in a fight besides the weapon, and prepare for a boss.

## What Changes

- **The shop no longer sells attack speed, movement speed and damage.** It sells, in this order: a character level, a health potion, a mana potion, 1 lost life, and in groups a heart.
- **Character levels:** from 1 to 16, bought with coins (50, then 25 more each time). Each gives a skill point, spent in the bag (B) on attack speed, movement speed, more mana or 1 more life, at most 5 points each.
- **Mana and one new skill per class**, on key F or a touch button: a volley of bullets for Hunters, a ring of fire for Mages, a whirl for Warriors. Dash and the boss weapons stay as they are.
- **Potions** are carried and drunk any time, with keys 4 and 5: health gives 1 lost life back, mana refills all mana.
- **Lost lives are bought one at a time**, 100 coins each, instead of all at once.
- **Upgrade gems are used at the crafter of your class** in the yard of the starting area, no longer in the bag. That holds for armour and for the weapon in hand.
- **BREAKING:** adventures saved before this change can't be continued, as players have new values.

Decided by the user: levels cost coins, points go into the four things above, one new skill per class, potions are carried.
Assumed: all prices and numbers, the three skills themselves, the keys, and that the weapon in hand is improved at the crafter too.

## Capabilities

### New Capabilities

- `adventure-levels`: character levels, skill points and what they improve
- `adventure-skills`: mana, the skill of each class, and potions

### Modified Capabilities

- `adventure-shop`: what is sold, and lives one at a time
- `adventure-class-armour`: gems are used at the crafters
- `adventure-items`, `adventure-enemies`, `adventure-checkpoints`, `adventure-save`: what starts fresh, can be dropped, gives lives and is kept
- `adventure-rooms`, `adventure-kingdoms`: a sign's word for the skill's key, and the texts of the starting area
- `item-gifts`: potions, and the level that comes with everything

## Out of scope

- Survival and its shop.
- Experience from defeated enemies, more than one skill per class, and taking points back.
- Mana for Dash, the blast wave or attacks.
- Potions lying in rooms or left by enemies.
- The coins that enemies leave, and what arena bosses leave: damage, attack speed and movement speed are still found there.
- New rooms, and crafters in other places than the yard.

## Impact

- `src/adventure/`: `shop.ts`, `gear.ts`, `crafting.ts`, `carried.ts`, `armour.ts`, `weapons.ts`, `lives.ts`, `gifts.ts`, `itemText.ts`, `save.ts`, and new files for levels and skills
- `src/ui/`: shop, craftsman's window, inventory; `src/render/`: mana bar, skills, pictures of the potions; keys and touch buttons
- Messages between browser and server, `world/start.tmj`, `world/README.md`
