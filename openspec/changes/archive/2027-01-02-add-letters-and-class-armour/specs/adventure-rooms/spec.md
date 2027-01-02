# Spec Delta

## MODIFIED Requirements

### Requirement: Items in a room
An object of class `item` SHALL have the property `kind`: `speed`, `attack-speed`, `key`, `dynamite`, `turret`, `letter`, `heart`, `piercing`, `shield`, `heavy-rounds`, `laser-bot`, `blast-wave`, `ring-cannon`, `dash`, `ricochet`, `frost-rounds`, `steel`, `crystal`, `feather`, `hide`, `iron`, `gem`, or one of the next requirement. A key needs a name, a letter a `text` of 1 to 1000 characters. Names: at most 24 characters. Anything else is a mistake. At most 200 items.

#### Scenario: A letter
- **WHEN** an `item` has the kind `letter`, the name "Torn note" and a `text` of three lines
- **THEN** the letter in the game has that title and those three lines

#### Scenario: Unknown kind
- **WHEN** an `item` has the kind "axe"
- **THEN** it is reported with its room, its position and the kinds that exist

#### Scenario: Letter without text
- **WHEN** a letter has no `text`
- **THEN** the mistake is reported

#### Scenario: A heart
- **WHEN** an `item` has the kind `heart`
- **THEN** a heart lies there in the game

#### Scenario: A weapon
- **WHEN** an `item` has the kind `laser-bot`
- **THEN** a laser bot lies there in the game, with or without a boss in the room

#### Scenario: Letter without a name
- **WHEN** a letter has no name
- **THEN** it is called "Letter" in the game

### Requirement: Craftsman in a room file
An object of class `craftsman` SHALL be a point that follows the rules for a shop, and keeps at least 120 units from one. A world with materials but no craftsman, or a craftsman but fewer materials than his cheapest item needs, is a mistake. With the property `role` = `hunter`, `mage` or `warrior` it is the crafter of that class. The same holds for hide and iron and crafters. Two of them keep 120 units from each other.

#### Scenario: A crafter
- **WHEN** a `craftsman` has the `role` `mage`
- **THEN** the Mages' crafter stands there in the game

#### Scenario: Unknown role
- **WHEN** a `craftsman` has the `role` "smith"
- **THEN** it is reported with the roles that exist

#### Scenario: In an arena
- **WHEN** a craftsman is in the room of a boss
- **THEN** the mistake is reported

#### Scenario: Steel for nothing
- **WHEN** a world has steel but no craftsman
- **THEN** the mistake is reported

### Requirement: Signs in a room file
An object of class `sign` SHALL have the property `text`, 1 to 200 characters. Drawn as a rectangle, its text is as wide as that; as a point, 300 units. The property `size` = `large` makes it a heading, and `color` gives it a colour. In the text, `{move}`, `{aim}`, `{shoot}`, `{bag}`, `{map}`, `{shop}`, `{menu}`, `{dynamite}`, `{turret}`, `{blast}`, `{dash}` and `{read}` stand for the player's controls. No text, a longer one, other words in braces, or a place outside the room is a mistake.

#### Scenario: A sign
- **WHEN** a room has a `sign` with `text` = "Move: {move}"
- **THEN** a player with a keyboard reads "Move: WASD or arrows" there

#### Scenario: Misspelled control
- **WHEN** a sign has the text "Press {bagg}"
- **THEN** it is reported with the names that exist

#### Scenario: Next to a wall
- **WHEN** a sign is 5 units from a wall, and a teleport lies on it
- **THEN** the check says the world is fine

#### Scenario: The map's key
- **WHEN** a sign has the text "Map: {map}"
- **THEN** a player with a keyboard reads "Map: M", and one on a phone "Map: Map button"

#### Scenario: The blast wave's key
- **WHEN** a sign has the text "Blast wave: {blast}"
- **THEN** a player with a keyboard reads "Blast wave: 2", and one on a phone "Blast wave: Blast button"

#### Scenario: The dash's key
- **WHEN** a sign has the text "Dash: {dash}"
- **THEN** a player with a keyboard reads "Dash: Q", and one on a phone "Dash: Dash button"
