# adventure-gear Specification

## Purpose

Defines the places on a player's body where weapons and gear are worn in an adventure, and the simple gear that lies in its first levels.

## Requirements

### Requirement: Five slots
Every player SHALL have five slots: head, shoulders, body, boots and weapon. Each holds one thing, or two merged ones (see `adventure-merging`). Guardian helmet and leather cap go on the head, Heat cloak and shoulder pads on the shoulders, Plate armour and leather vest on the body, all boots and Snowshoes on the feet, and class armour (see `adventure-class-armour`) on the part it is made for. Gear works only while it is worn. The weapon slot is never empty.

#### Scenario: Two pairs of boots
- **WHEN** a player who wears Winged boots puts on Obsidian boots
- **THEN** they walk no faster any more, lava heats them no more than the air, and the Winged boots are in the inventory

#### Scenario: Taken off
- **WHEN** a player takes off their Guardian helmet and has no shield power
- **THEN** they have no shield

#### Scenario: Merged
- **WHEN** a Hunter wears Hunter's boots with Obsidian boots merged into them
- **THEN** both work, and the boots slot is full

### Requirement: Putting gear on
Found gear SHALL be put on at once when its slot is empty, and lie in the inventory otherwise. What a player makes at a craftsman or crafter is put on at once in any case. In the inventory gear has a button "Put on", and worn gear "Take off". Gear stays with its owner until the adventure ends, also after death, unless they drop it (see `adventure-items`).

#### Scenario: Empty slot
- **WHEN** a player without boots walks over leather boots
- **THEN** they wear them

#### Scenario: Full slot
- **WHEN** a player who wears Winged boots walks over leather boots
- **THEN** they still wear the Winged boots, and the leather ones are in the inventory

#### Scenario: Made
- **WHEN** a player who wears leather boots makes Winged boots
- **THEN** they wear the Winged boots

### Requirement: Leather set
Four simple pieces SHALL lie in the sample world: leather boots in the starting area, which make their owner walk 10% faster; a leather cap in Guard Room, with which they attack 10% more often; shoulder pads in Furnace, which add 1 level to whatever weapon they hold; and a leather vest in Hedge Ring, with 1 more life. Each player can take one of each: it still lies there for the others.

#### Scenario: Boots
- **WHEN** a player wears leather boots and has no buffs
- **THEN** they walk at 264 units per second

#### Scenario: Cap with buffs
- **WHEN** a player with 5 attack speed buffs wears the leather cap
- **THEN** they attack 2.1 times as often as without both

#### Scenario: Pads
- **WHEN** a Warrior with shoulder pads and a Knife without upgrades hits a boss
- **THEN** it loses 16 health

#### Scenario: Teammate
- **WHEN** Ana has taken the leather vest
- **THEN** it still lies there for Ben, and looks faded to Ana

### Requirement: Lives of armour
Plate armour and the leather vest SHALL give 2 lives and 1 life, and class armour those of its tier, to a player who puts them on by making or finding them, and raise the most that player can have while worn. Taking armour off lowers the most again, and lives beyond it are gone; putting it on again gives back none.

#### Scenario: Off and on
- **WHEN** a player with 5 of 5 lives takes off a leather vest and puts it on again
- **THEN** they have 4 of 5 lives

#### Scenario: Two pieces
- **WHEN** a Warrior with 5 of 5 lives wears a helm and mail of tier 1 that they have just made
- **THEN** they have 8 of 8 lives

#### Scenario: Hurt
- **WHEN** a player with 2 of 5 lives takes off a leather vest and puts it on again
- **THEN** they have 2 of 5 lives

### Requirement: Slots in the inventory
The inventory's Wearable tab SHALL show the five slots with their names beside the gear and weapons, each with what is in it or empty. What is worn or held isn't among the items. Choosing a slot shows what the thing in it does and its buttons; for a weapon also its level, what it deals per hit, and a button to take its upgrades out.

#### Scenario: At the start
- **WHEN** a Mage opens the inventory right after the start
- **THEN** the weapon slot shows the Magic wand, and the other four are empty

#### Scenario: On a phone
- **WHEN** a touch player taps a slot and then "Take off"
- **THEN** the gear is among the items, and the inventory is still open
