# Spec Delta

## MODIFIED Requirements

### Requirement: Item ids
Every item of an adventure SHALL have an id of lower-case words joined by `-`. Those that are all alike have `speed`, `attack-speed`, `damage`, `piercing`, `heavy-rounds`, `shield`, `life`, `heart`, `dynamite`, `turret`, `laser-bot`, `blast-wave`, `ring-cannon`, `health-potion` and `mana-potion`. Keys and letters have one made from their name, such as `laser-key`. Ids are never the same: a later letter of the same name gets `-2`. Several keys of one name open the same doors and share one id.

#### Scenario: A key
- **WHEN** the world has a key named "Laser key"
- **THEN** its id is `laser-key`

#### Scenario: Same names
- **WHEN** the world has two letters named "Torn note"
- **THEN** their ids are `torn-note` and `torn-note-2`

#### Scenario: Named like a kind
- **WHEN** the world has a key named "Turret"
- **THEN** its id is `turret-2`, and `turret` still means the turret

### Requirement: Giving everything at once
`give all <player>`, and `adventure.give("all")` in solo, SHALL top the player up to: 5 `speed` and `attack-speed`, 2 `damage`, level 16 with its skill points to spend, one of every other item, crafted item, piece of gear, weapon of their class, key and letter, but no materials, the lives of their class plus one per arena boss and 2 for the Plate armour, which they then wear, and 1000 coins. What they have beyond that stays. Nothing else changes, and no item has the id `all`.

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
