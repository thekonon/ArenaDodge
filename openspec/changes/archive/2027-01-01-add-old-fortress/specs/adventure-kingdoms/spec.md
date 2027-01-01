## ADDED Requirements

### Requirement: The Old Fortress
Behind the portal to the main boss SHALL lie the Old Fortress: 6 levels one after another in its own colours, each 2880 × 1920. Levels 2 and 5 are fight rooms with 3 and 4 waves. It has no enemies of its own: sentries, bombers and runners come together with chasers and shooters, 24 to 32 in levels 1, 3, 4 and 6, 36 to 44 in the fight rooms. Each level can be passed without solving a puzzle.

#### Scenario: The whole way
- **WHEN** a player on Easy or Medium goes from the crossroads to the Throne Room by the shortest way
- **THEN** they pass all 6 levels and the Workshop, and win 2 fights

#### Scenario: Ignoring the puzzles
- **WHEN** a player solves no puzzle at all
- **THEN** they still reach the main boss

#### Scenario: On Hard
- **WHEN** a player on Hard walks through the fight rooms
- **THEN** their teleports are open, as in every fight room there

### Requirement: Vaults of the fortress
The fortress SHALL have 8 vaults with 2 pieces of material each, together 6 steel, 5 crystals and 5 feathers. Level 1 has one behind floor plates, level 2 one behind targets, level 3 one behind blocks and one behind plates, level 4 one behind levers, level 5 one behind targets, and level 6 one behind levers and one that needs blocks and targets. Players can see what lies in a vault from outside. Each puzzle has a hint in its own room or the one before.

#### Scenario: Every vault
- **WHEN** a player alone solves all puzzles
- **THEN** they have 6 steel, 5 crystals and 5 feathers

#### Scenario: One thing at a time
- **WHEN** a player meets a kind of puzzle for the first time
- **THEN** it is an easy one, and a sign next to it says how that kind works

#### Scenario: The order of plates
- **WHEN** a player who doesn't know the order reads the hint for the plates of level 3
- **THEN** they know the order without trying

#### Scenario: After a fight
- **WHEN** the last wave of level 2 is defeated
- **THEN** players can solve its puzzle in peace

### Requirement: The Workshop
Between level 6 and the Throne Room SHALL be the Workshop, a room without enemies, with the craftsman, a shop, a heart in the room before it, and a sign that says what he needs. Reaching level 4 and reaching the Workshop are checkpoints. After the main boss is defeated, players can go back there and craft.

#### Scenario: Dying at the main boss
- **WHEN** everyone dies in the Throne Room after coming through the fortress
- **THEN** they continue in the Workshop

#### Scenario: Dying in level 6
- **WHEN** everyone dies in level 6 after coming through level 4
- **THEN** they continue at the beginning of level 4

#### Scenario: Later
- **WHEN** a player defeats the main boss without all materials, goes back for a vault and then to the craftsman
- **THEN** he makes the item

### Requirement: A fair fortress
A player alone SHALL be able to get through the fortress with what they have after two kingdoms. The crafted items make the two great bosses easier, but no fight with them trivial. Hearts for dead teammates lie in levels 3 and 6.

#### Scenario: Solo
- **WHEN** a test player that hits with half its shots plays the 6 levels 10 times on Easy, after two kingdoms
- **THEN** it gets to the Workshop at least 5 times without starting over

#### Scenario: With everything crafted
- **WHEN** it then fights the main boss and the Frost King 10 times each on every difficulty with all six items
- **THEN** no fight takes less than 30 seconds

## MODIFIED Requirements

### Requirement: The way to the main boss
The portal to the main boss SHALL work from the start of the adventure, without any key, and lead to the first level of the Old Fortress. A sign in front of it says that the main boss is behind the fortress and far stronger than the others, that nobody gets out of his arena until he is defeated, and that the three weapons and what the fortress hides help.

#### Scenario: At once
- **WHEN** a player goes to that portal without having visited a kingdom
- **THEN** it takes them into the fortress, and behind it they can fight the main boss, whose arena closes as every arena does

#### Scenario: Two weapons
- **WHEN** a player has defeated two kingdom bosses and defeats the main boss
- **THEN** the way into the frozen kingdom opens, and the adventure can be completed without the third kingdom
