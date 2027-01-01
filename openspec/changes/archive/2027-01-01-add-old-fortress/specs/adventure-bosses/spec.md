## MODIFIED Requirements

### Requirement: New enemies in an arena
Every 10 seconds after it woke, an arena's boss SHALL bring 10 new enemies: 8 chasers and 2 shooters that take 1 hit each. A mark shows each place for 1 second, then the enemy stands there, awake. The places are spread over the arena, can be reached by players, and are at least 200 units from every living player when they are marked, as far as the arena allows. Fewer come when more than 150 enemies would be alive or marked in the rooms where living players are.

#### Scenario: The first ten
- **WHEN** the boss has been awake for 10 seconds
- **THEN** 10 marks appear, and 1 second later 10 enemies

#### Scenario: Only the boss is shot
- **WHEN** the players defeat none of the new enemies for 30 seconds
- **THEN** 30 of them have come

#### Scenario: World full
- **WHEN** 146 enemies are alive in the rooms with players when the next 10 are due
- **THEN** 4 come

### Requirement: A crowd at half health
When an arena's boss on Medium or Hard has half its health or less for the first time in a fight, it SHALL bring 20 enemies at once on Medium and 30 on Hard, the main boss 30 and 40. They are chasers (at least half), runners, shooters, bombers and sentries that take 1 hit each. They come on top of called enemies and of the 10 every 10 seconds, and in everything else are like those 10. Fewer come only when more than 200 would be alive or marked in the rooms where living players are.

#### Scenario: Medium
- **WHEN** a laser boss on Medium falls to 500 of 1000 health
- **THEN** 20 marks appear besides those of its called enemies, and 1 second later 20 enemies that attack at once

#### Scenario: Once per fight
- **WHEN** the boss heals to more than half its health and falls below it again
- **THEN** no second crowd comes

#### Scenario: The fight starts over
- **WHEN** everyone in the arena dies after the crowd has come, and a teammate begins the fight again
- **THEN** the old crowd is gone, and a new one comes at half health

#### Scenario: Not next to anyone
- **WHEN** the crowd is marked while two players are in the arena
- **THEN** no mark is closer than 200 units to either of them, as far as the arena allows
