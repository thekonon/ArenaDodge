# Spec Delta

## MODIFIED Requirements

### Requirement: Arena boss
An arena's boss SHALL wake as soon as a living player is in its room, wherever they are. On Medium and Hard it regains 5 health every second while it is awake, up to its full health. A laser boss, wave boss or charging beast regains only 1 every second if none of these three was defeated when the fight began. On Easy no boss regains any (see `adventure-difficulty`).

#### Scenario: Entering
- **WHEN** a player arrives in the arena behind a wall, 800 units from the boss
- **THEN** the boss wakes, and its first attack comes 2 seconds later

#### Scenario: Healing
- **WHEN** on Medium or Hard the second of the three, with 4000 health, has 3900 left, and nothing hits it for 10 seconds
- **THEN** it has 3950 health

#### Scenario: First boss
- **WHEN** on Medium or Hard the first of the three, with 1000 health, has 900 left, and nothing hits it for 10 seconds
- **THEN** it has 910 health

#### Scenario: Two first bosses at once
- **WHEN** on Medium Ana defeats the laser boss while Ben is fighting the wave boss with 1000 health
- **THEN** Ben's boss still regains 1 health every second, and 5 only if the fight starts over

#### Scenario: Main boss
- **WHEN** on Medium or Hard nothing hits the main boss, the Frost King or the Volcano King for 10 seconds
- **THEN** it has regained 50 health, whichever bosses are defeated

#### Scenario: Full health
- **WHEN** on Medium or Hard the first boss has 998 of 1000 health and isn't hit
- **THEN** it has 1000 health after 2 seconds, and never more

#### Scenario: Easy
- **WHEN** on Easy a boss has 900 of 1000 health, and nothing hits it for 10 seconds
- **THEN** it has 900 health
