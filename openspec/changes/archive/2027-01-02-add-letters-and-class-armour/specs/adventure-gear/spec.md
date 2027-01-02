# Spec Delta

## MODIFIED Requirements

### Requirement: Five slots
Every player SHALL have five slots: head, shoulders, body, boots and weapon. Each holds one thing. The Guardian helmet and leather cap go on the head, the Heat cloak and shoulder pads on the shoulders, Plate armour and the leather vest on the body, and leather, Winged and Obsidian boots and Snowshoes on the feet; each piece of class armour (see `adventure-class-armour`) on the part it is made for. Gear works only while it is worn. The weapon slot is never empty.

#### Scenario: Two pairs of boots
- **WHEN** a player who wears Winged boots puts on Obsidian boots
- **THEN** they walk no faster any more, lava heats them no more than the air, and the Winged boots are in the inventory

#### Scenario: Taken off
- **WHEN** a player takes off their Guardian helmet and has no shield power
- **THEN** they have no shield

### Requirement: Putting gear on
Found gear SHALL be put on at once when its slot is empty, and lie in the inventory otherwise. What a player makes at a craftsman or crafter is put on at once in any case. In the inventory gear has a button "Put on", and worn gear "Take off". Gear stays with its owner until the adventure ends, also after death, and can't be dropped.

#### Scenario: Empty slot
- **WHEN** a player without boots walks over leather boots
- **THEN** they wear them

#### Scenario: Full slot
- **WHEN** a player who wears Winged boots walks over leather boots
- **THEN** they still wear the Winged boots, and the leather ones are in the inventory

#### Scenario: Made
- **WHEN** a player who wears leather boots makes Winged boots
- **THEN** they wear the Winged boots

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
