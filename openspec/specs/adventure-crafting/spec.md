# adventure-crafting Specification

## Purpose

Defines the materials that a group finds in an adventure, the craftsman who makes items of them, and what the crafted items do.

## Requirements

### Requirement: Materials
There SHALL be steel, crystal and feathers for the craftsman, hide and iron for crafters, and gems (see `adventure-class-armour`). A piece that any player picks up counts for everyone in the adventure, also for those who are dead or join later: each of them can use it once. Everyone sees what was found. Materials aren't carried: they aren't lost by dying, leaving or continuing, and they are gone when the adventure starts over. The bag shows how many of each a player has left.

#### Scenario: For everyone
- **WHEN** Ana picks up 2 steel while Ben is in the Grasslands
- **THEN** both have 2 steel

#### Scenario: Each uses their own
- **WHEN** Ana makes an item for 2 steel
- **THEN** she has 2 steel less, and Ben has as much as before

#### Scenario: Joining later
- **WHEN** Cleo joins after 6 pieces were found
- **THEN** she has those 6 pieces

#### Scenario: Dying
- **WHEN** a player with 3 crystals dies
- **THEN** nothing of it lies on the ground, and they still have 3 when they live again

#### Scenario: Starting over
- **WHEN** the adventure starts over
- **THEN** nobody has any material, and all lie at their places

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
The craftsman SHALL make: Master rounds for 2 steel and 1 crystal, a Power core for 1 steel and 2 crystals, Winged boots for 1 steel and 2 feathers, Snowshoes for 1 crystal and 1 feather, Plate armour for 2 steel and 1 feather, a Guardian helmet for 1 crystal and 1 feather, a Heat cloak for 1 steel, 1 crystal and 1 feather, and Obsidian boots for the same. Eight steel, seven crystals and seven feathers are exactly enough for all.

#### Scenario: Everything
- **WHEN** a player has 8 steel, 7 crystals and 7 feathers and makes all eight
- **THEN** they have all eight items and nothing left

### Requirement: Crafted damage
Master rounds SHALL be an upgrade that raises the level of the weapon they are put into by 6, and so count for laser bots, turned rings and everything else that grows with it. With a Power core in a weapon, every fourth attack with it does three times its damage, all its bullets or balls if it has several, and looks different. Waves stay as strong as before.

#### Scenario: Master rounds
- **WHEN** a Hunter with 4 damage power-ups and Master rounds in their Pistol hits a boss
- **THEN** it loses 11 health

#### Scenario: Power core
- **WHEN** there is also a Power core in it and they hit with 4 shots in a row
- **THEN** it loses 11, 11, 11 and 33 health, in the order of the count

#### Scenario: Against a shield
- **WHEN** the fourth shot hits an ice guard's shield
- **THEN** it is stopped as any other

### Requirement: Crafted speed
Winged boots SHALL make whoever wears them walk faster by 25% of the usual speed, on top of all movement speed buffs and beyond the most that those can give. Snowshoes give 10% in the same way, and deep snow doesn't slow their wearer. Only one pair can be worn, but class boots add up with a pair merged into them (see `adventure-merging`). Ice is as slippery as before. Shop and arena buffs add up with them.

#### Scenario: On top of buffs
- **WHEN** a player with 5 movement speed buffs makes the Winged boots
- **THEN** they walk at 175% of the usual speed

#### Scenario: In snow
- **WHEN** a player who wears Snowshoes walks from usual floor into deep snow
- **THEN** their speed doesn't change

#### Scenario: Through walls
- **WHEN** a player with every speed bonus runs against walls, blocks and closed gates for a minute
- **THEN** they are never inside one

#### Scenario: Merged into class boots
- **WHEN** a player with 5 movement speed buffs wears Mage's shoes of tier 3 with Winged boots merged into them
- **THEN** they walk at 210% of the usual speed

### Requirement: Crafted defence
Plate armour SHALL give its owner 2 more lives at once, and raise the number they can have by 2 while they wear it. A Guardian helmet gives the shield power to whoever wears it, and their shield is back after 15 instead of 30 seconds, whether or not they had that power already.

#### Scenario: Plate armour
- **WHEN** a player with 3 of 5 lives and nothing on their body makes the Plate armour
- **THEN** they have 5 of 7 lives

#### Scenario: Guardian core
- **WHEN** a player who wears a Guardian helmet is hit
- **THEN** they lose no life, and the shield is back 15 seconds later

### Requirement: Crafted items stay
Crafted items SHALL stay with who made them until the adventure ends: also when they die, are brought back or continue. Their owner can drop them (see `adventure-items`), but not make the same one again. They are in the bag, in a slot or in a weapon, with a description, and are gone when the adventure starts over.

#### Scenario: Dying
- **WHEN** a player with Winged boots dies and is brought back
- **THEN** they still have them, and nothing of it lay on the ground

#### Scenario: Dropped
- **WHEN** a player drops the Winged boots they made and goes to the craftsman, with enough material for new ones
- **THEN** he says that they have made them already

#### Scenario: In the bag
- **WHEN** they open the bag
- **THEN** Winged boots are there with what they do

### Requirement: Crafted protection from heat
A Heat cloak SHALL make whoever wears it heat up half as fast, in hot rooms and on lava. In Obsidian boots, lava heats a player no more than the room itself. Both stay like every crafted item, and do nothing in rooms that aren't hot.

#### Scenario: Heat cloak
- **WHEN** a player who wears a Heat cloak stands in a hot room on Easy for 50 seconds
- **THEN** their heat is 50

#### Scenario: Obsidian boots
- **WHEN** a player who wears Obsidian boots stands on lava for 10 seconds on Easy
- **THEN** their heat is 20
