# Proposal

## Why

The adventure ends at the Frost King, and by then players are so strong that every normal enemy falls to one bullet. A last world needs enemies that stand up to that, and something new to think about besides shooting. Getting around also takes long in a world of 32 rooms, and players learn only right before the main boss that they can craft.

## What Changes

- **Volcano kingdom:** 4 levels and an arena behind the Frost King, in the colours of lava.
- **Heat:** in hot rooms players warm up all the time, and much faster on lava. At full heat they lose a life, which cools them down. Pools of water cool them too, so the way through a room goes from pool to pool.
- **Volcanoes** in the rooms hurl burning rocks at players nearby. The rocks are marked first, and leave lava for a while.
- **Three much stronger enemies,** which take dozens to hundreds of damage instead of 1 to 4 hits: **fire hounds** in fast packs, **fire spitters** with fans of fireballs, and **magma golems** that leave a pool of lava.
- **Volcano King,** the new last boss. He raises volcanoes under players that spit fire, tears open burning fissures, lets rocks rain and charges. With half his health left, his arena gets hotter, its edges turn to lava, and hounds and golems come.
- **BREAKING: the exit moves** from the Ice Throne to his arena. Every adventure goes through the volcano kingdom now.
- **Portals:** the starting area grows by a portal yard with a portal to each of the 6 boss levels and back. Each opens for the whole group once somebody has been in that level.
- **Craftsman at the beginning:** he stands in the yard, so players see from the start what can be made, and can come back to him by portal. Another one is in the volcano kingdom.
- **Two more things to craft:** a **Heat cloak** (players heat up half as fast) and **Obsidian boots** (lava heats no more than the air).
- **Puzzles and materials early:** levels 1, 2 and 3 of each of the three kingdoms get a vault with one piece of material behind an easy puzzle. There is one piece of each material more than all 8 recipes need.
- **For people who draw rooms:** hot rooms, lava, water, volcanoes, portals, the new enemies and boss, and the theme `lava`.

**Decided without asking,** as the user wished (recommended options):
- Portals open when a boss level has been reached, not from the start, so that nobody skips the game.
- "The first 3 levels" are levels 1 to 3 of every kingdom, since players choose which one they visit first.
- Overheating costs one life, or the shield, and never more at once.

**Out of scope:**
- changes to today's enemies and bosses, and to the other kingdoms besides the 9 vaults
- heat in rooms that exist today
- portals to levels without a boss, and portals in the map window
- new weapons, new goods in shops, and more enemies for bigger groups
- Survival

**Saved adventures** from before can't be continued, as with every change of the rooms.

## Capabilities

### New Capabilities

- `adventure-heat`: how players heat up and cool down, lava, water and volcanoes.

### Modified Capabilities

- `adventure-kingdoms`: the volcano kingdom, the portal yard with the craftsman, early vaults, and the exit behind the Volcano King.
- `adventure-enemies`: fire hound, fire spitter and magma golem.
- `adventure-bosses`: the Volcano King.
- `adventure-crafting`: two more recipes.
- `adventure-rooms`: new kinds, properties and limits in room files, and 37 rooms in the sample world.
- `adventure-mode`: portals, and the colours of lava.
- `adventure-map`: portals on the map.
- `adventure-shop`: coins of the new enemies.
- `item-gifts`: everything at once is 10 lives with a sixth arena boss.

## Impact

- **Game rules:** new files for heat, the new enemies and the boss in `src/adventure/`; `room.ts`, `world.ts`, `enemies.ts`, `lives.ts`, `arena.ts`, `recipes.ts`, `carried.ts`, `waiting.ts`, `mapLayout.ts` and others.
- **Group play:** updates carry heat and burning circles. Server and browsers have to be from the same version.
- **Screen:** sprites and effects, a heat bar, a crafting window with 8 items.
- **World:** 5 new rooms, a bigger `start`, puzzles in 9 rooms, a portal in 6 arenas, and `world/README.md`.
- **Dependencies:** none added.
