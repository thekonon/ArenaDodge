# Spec Delta

## ADDED Requirements

### Requirement: Crafted protection from heat
A Heat cloak SHALL make its owner heat up half as fast, in hot rooms and on lava. With Obsidian boots, lava heats its owner no more than the room itself. Both stay like every crafted item, and do nothing in rooms that aren't hot.

#### Scenario: Heat cloak
- **WHEN** a player with a Heat cloak stands in a hot room on Easy for 50 seconds
- **THEN** their heat is 50

#### Scenario: Obsidian boots
- **WHEN** a player with Obsidian boots stands on lava for 10 seconds on Easy
- **THEN** their heat is 20

## MODIFIED Requirements

### Requirement: The craftsman
A craftsman SHALL stand in a room as a shop does, and is opened and closed in the same way, with E or the touch Craft button. His window shows the eight items, what each does and needs, and what the player has. Keys 1 to 8 or a tap make one, if the player has enough and hasn't made it yet. He says what is missing otherwise. Nothing is paid in coins. In groups it works at once, and several can be there at the same time.

#### Scenario: Making one
- **WHEN** a player with 2 steel and 1 crystal makes the Master rounds
- **THEN** they have them at once, and no steel or crystal left

#### Scenario: Not enough
- **WHEN** a player with 1 steel wants the Master rounds
- **THEN** nothing is made, and they see that 1 steel and 1 crystal are missing

#### Scenario: Twice
- **WHEN** a player wants to make the same item again
- **THEN** it is marked as made, and nothing is used

#### Scenario: With nothing found
- **WHEN** a player without materials opens the window
- **THEN** they see all eight items and that vaults in the kingdoms and the fortress hold what they need

#### Scenario: Phone
- **WHEN** the window is open on a phone of 844 × 390
- **THEN** all eight items can be read and tapped, and the window can be closed

### Requirement: Recipes
The craftsman SHALL make: Master rounds for 2 steel and 1 crystal, a Power core for 1 steel and 2 crystals, Winged boots for 1 steel and 2 feathers, Snowshoes for 1 crystal and 1 feather, Plate armour for 2 steel and 1 feather, a Guardian core for 1 crystal and 1 feather, a Heat cloak for 1 steel, 1 crystal and 1 feather, and Obsidian boots for the same. Eight steel, seven crystals and seven feathers are exactly enough for all.

#### Scenario: Everything
- **WHEN** a player has 8 steel, 7 crystals and 7 feathers and makes all eight
- **THEN** they have all eight items and nothing left
