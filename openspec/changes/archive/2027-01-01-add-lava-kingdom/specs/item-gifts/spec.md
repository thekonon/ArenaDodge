# Spec Delta

## MODIFIED Requirements

### Requirement: Giving everything at once
`give all <player>` in the server's window, and `adventure.give("all")` in a solo adventure's console, SHALL top the player up to: 5 `speed` and `attack-speed`, 2 `damage`, one of every other item, crafted item, key and letter, but no materials, 2 lives plus one per arena boss and 2 for the Plate armour as the most they can have, and 1000 coins. What they have beyond that stays. Everything works at once, as if found. Nothing on the ground, no door and no boss changes. No item has the id `all`.

#### Scenario: New player
- **WHEN** a solo player has just started the adventure and types `adventure.give("all")`
- **THEN** they carry all buffs, powers, weapons, keys and letters, a heart, dynamite and a turret, have 10 lives and 1000 coins, and the console names what they got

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
