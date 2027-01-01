# Proposal

## Why

Every player of an adventure has the same gun, and everything found makes it stronger without a choice. Three classes with weapons of their own, places on the body for gear, and damage upgrades that players put into the weapon they like give every adventure its own character, and groups a reason to play different roles.

## What Changes

- **Classes:** in the lobby, players of an adventure choose **Hunter** (bullets), **Mage** (magic balls with bigger damage) or **Warrior** (stabs with huge damage, only close up, and 2 more lives). It is remembered in the browser. Every member of a group chooses their own.
- **Ten weapons:** three per class, and one for everyone.
  - Hunter: Pistol (today's gun, unchanged), Shotgun, Sniper rifle
  - Mage: Magic wand, Storm staff, Fire staff
  - Warrior: Knife, Sword, Spear
  - Everyone: the **Google blaster**. Its big green balls deal 500 damage, and where one hits, a blast wave deals 100 to every enemy around.
- **Five slots:** head, shoulders, body, boots and weapon. The inventory shows them, and gear only works while it is worn: one thing per slot.
- **Gear:** a simple leather set of four pieces lies in the first levels. What the craftsman makes to wear goes into the slots too.
- **BREAKING: damage upgrades** (damage, piercing power, heavy rounds, Master rounds, Power core) no longer work just by being carried. Players put them into the weapon in their hands, with **U**, the Upgrade button or in the inventory, and can take them out again for another weapon.
- **BREAKING:** of Winged boots, Snowshoes and Obsidian boots only one pair works at a time. The Guardian core becomes the **Guardian helmet**.
- **Where weapons lie:** the second weapon of each class in level 3 of every kingdom, the third in the Workshop, and the Google blaster with the Frost King. Everyone can take their own.
- **Commands:** the new things have ids for `give`, and `give all` gives those of the player's class.
- Keys 7 and 8 now work at the craftsman.

**Decided without asking,** as the user wished (recommended options):
- The Google blaster is a last reward that all classes can use. Its waves hurt only enemies, not players.
- Upgrades stay in the weapon they were put into and come out for free, so nobody can waste them.
- A warrior's stabs also knock shots out of the air, and reach puzzle targets that must be shot.
- The class can't be changed during an adventure.

**Out of scope:**
- Survival: classes, slots and weapons are only for adventures
- changing class during an adventure, levels or skills of classes
- passing weapons or gear on to teammates (each player can take their own)
- new enemies, bosses, rooms and recipes, and gear in shops

**Saved adventures** from before can't be continued, as with every change of the rooms.

## Capabilities

### New Capabilities

- `adventure-classes`: the three classes, their weapons, the Google blaster, and putting upgrades into a weapon.
- `adventure-gear`: the five slots, wearing gear, and the leather set.

### Modified Capabilities

- `adventure-items`: damage items are upgrades for a weapon; the inventory shows the slots.
- `adventure-crafting`: crafted upgrades and gear use the weapon and the slots.
- `adventure-shop`: a bought damage level is an upgrade.
- `adventure-mode`: what an attack is depends on the weapon.
- `adventure-rooms`: new item kinds, and what the sample world has of them.
- `adventure-checkpoints`: a warrior's extra life when continuing.
- `item-gifts`: ids of weapons and gear.
- `adventure-enemies`: a warrior's extra life when brought back.
- `multiplayer-lobby`: choosing a class.

## Impact

- Game logic: `src/adventure/` (new `arms.ts` and `gear.ts`; `carried`, `weapons`, `crafting`, `gifts`, `lives`, `save`), `src/game/shooting.ts`, `types.ts`, `members.ts`
- Lobby, messages and server: the class goes with a player's hello; saves get version 3
- Drawing: weapons in the players' hands, balls, stabs, green waves, 14 new item pictures
- Rooms: 8 room files get items; `world/README.md`
