# Spec Delta

## MODIFIED Requirements

### Requirement: Arena boss
An arena's boss SHALL wake as soon as a living player is in its room, wherever they are. On Medium and Hard it regains 5 health every second while it is awake, up to its full health; on Easy it regains none (see `adventure-difficulty`).

#### Scenario: Entering
- **WHEN** a player arrives in the arena behind a wall, 800 units from the boss
- **THEN** the boss wakes, and its first attack comes 2 seconds later

#### Scenario: Healing
- **WHEN** on Medium or Hard a boss with 1000 health has 900 left, and nothing hits it for 10 seconds
- **THEN** it has 950 health

#### Scenario: Full health
- **WHEN** on Medium or Hard it has 998 of 1000 health and isn't hit
- **THEN** it has 1000 health after 1 second, and never more

#### Scenario: Easy
- **WHEN** on Easy a boss has 900 of 1000 health, and nothing hits it for 10 seconds
- **THEN** it has 900 health
