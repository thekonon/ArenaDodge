## MODIFIED Requirements

### Requirement: Giving everything at once
`give all <player>`, and `adventure.give("all")` in solo, SHALL top the player up to: 5 `speed` and `attack-speed`, 2 `damage`, one of every other item, crafted item, piece of gear, weapon of their class, key and letter, but no materials, the lives of their class plus one per arena boss and 2 for the Plate armour, which they then wear, and 1000 coins. What they have beyond that stays. Nothing else changes, and no item has the id `all`.

#### Scenario: New player
- **WHEN** a solo player has just started the adventure and types `adventure.give("all")`
- **THEN** they carry all buffs, powers, weapons, keys and letters, a heart, dynamite and a turret, have the lives for that and 1000 coins, and the console names what they got

#### Scenario: In a group
- **WHEN** the host types `give all big ben`
- **THEN** only Big Ben gets everything, and the window says what he got

#### Scenario: Twice
- **WHEN** the host types `give all Ana` twice in a row
- **THEN** the second time the window says that she already has everything, and nothing changes

#### Scenario: Some things missing
- **WHEN** Ana has 3 `speed`, 2 hearts, the Laser key and 1500 coins, and the host types `give all Ana`
- **THEN** she has 5 `speed`, still 2 hearts, one Laser key and 1500 coins, and everything else

#### Scenario: Lost lives
- **WHEN** Ana can have 10 lives but has 1 left, and is given everything
- **THEN** she still has 1 life

#### Scenario: Not possible
- **WHEN** the player is dead, in a Survival game, or the adventure is over
- **THEN** the answer says so as it does for a single item, and nothing changes

#### Scenario: Several of one name
- **WHEN** an Ana plays in "Team" and another in "Friends", and the host types `give all Ana`
- **THEN** nobody gets anything, and the window lists `give all Ana in Team` and `give all Ana in Friends`

#### Scenario: Help
- **WHEN** the host types `help` or `give`
- **THEN** `give all <player>` is named

### Requirement: Giving crafted items and materials
The eight crafted items SHALL have the ids `master-rounds`, `power-core`, `winged-boots`, `snowshoes`, `plate-armour`, `guardian-helmet`, `heat-cloak` and `obsidian-boots`, and can be given like any other item; a second one does nothing. `steel`, `crystal` and `feather` each give one piece to everyone in that adventure. They are in the list of items.

#### Scenario: A crafted item
- **WHEN** the host types `give winged-boots Ana`
- **THEN** she has them, and no material is used

#### Scenario: Material
- **WHEN** the host types `give steel Ana`, and Ben is in her group
- **THEN** both have 1 steel more, and the window says that it is for the whole group

#### Scenario: A second one
- **WHEN** Ana has Winged boots and is given another pair
- **THEN** the answer says that she already has them, and nothing changes

## ADDED Requirements

### Requirement: Giving weapons and gear
Weapons SHALL have the ids `shotgun`, `sniper-rifle`, `storm-staff`, `fire-staff`, `sword`, `spear` and `google-blaster`, and the leather set `leather-boots`, `leather-cap`, `shoulder-pads` and `leather-vest`. They are in the list of items and can be given like any other item. A weapon of another class and a second one of a kind are refused with the reason.

#### Scenario: The blaster
- **WHEN** a solo player types `adventure.give("google-blaster")`
- **THEN** they have it in their inventory

#### Scenario: Other class
- **WHEN** Ana is a Mage and the host types `give sword Ana`
- **THEN** the window says that only Warriors can use it, and nothing changes
