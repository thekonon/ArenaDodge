## MODIFIED Requirements

### Requirement: Items in a room
An object of class `item` SHALL have the property `kind`: `speed`, `attack-speed`, `key`, `dynamite`, `turret`, `letter`, `heart`, `piercing`, `shield`, `heavy-rounds`, `laser-bot`, `blast-wave`, `ring-cannon`, `dash`, `ricochet`, `frost-rounds`, `steel`, `crystal`, `feather`, or one of the next requirement. A key needs a name, and a letter the property `text` with 1 to 1000 characters. Names have at most 24 characters. Anything else is a reported mistake. At most 200 items.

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

## ADDED Requirements

### Requirement: Weapons and gear in a room file
An `item` SHALL also have the kinds `shotgun`, `sniper-rifle`, `storm-staff`, `fire-staff`, `sword`, `spear`, `google-blaster`, `leather-boots`, `leather-cap`, `shoulder-pads` and `leather-vest`. The sample world has each of them at least once, and the guide explains them. The first weapon of a class and what the craftsman makes can't lie in a room.

#### Scenario: A spear
- **WHEN** an `item` has the kind `spear`
- **THEN** a Spear lies there in the game, which Warriors can take

#### Scenario: A first weapon
- **WHEN** an `item` has the kind `pistol`
- **THEN** it is reported as an unknown kind
