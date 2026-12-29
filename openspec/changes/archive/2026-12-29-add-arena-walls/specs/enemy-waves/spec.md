# Spec Delta

## MODIFIED Requirements

### Requirement: Enemies chase the player
Every close-combat enemy SHALL move toward the current position of the nearest player still in the run, at its wave's speed, changing direction continuously as players move: straight at that player, or around walls when one is in the way (see `arena-walls`). All tiers move at the same speed. Close-combat enemies are circles whose radius is set by their tier (12 units for tier 1). Enemies may overlap each other. Shooters move more slowly (see `shooter-enemies`).

#### Scenario: Enemy closes in
- **WHEN** an enemy is 300 units to the right of a player who is standing still
- **THEN** the enemy moves left, directly toward the player

#### Scenario: Strong enemies are not slower
- **WHEN** a tier-1 and a tier-4 enemy are chasing the player in the same wave
- **THEN** both move at that wave's speed

#### Scenario: Nearest player
- **WHEN** an enemy is 100 units from one player and 300 units from another
- **THEN** it moves toward the nearer player

#### Scenario: Ignores players who are out
- **WHEN** the nearest player is out of the run
- **THEN** the enemy chases the nearest player still in the run

#### Scenario: Wall in the way
- **WHEN** a wall stands between an enemy and the nearest player
- **THEN** the enemy goes around the wall instead of straight at the player
