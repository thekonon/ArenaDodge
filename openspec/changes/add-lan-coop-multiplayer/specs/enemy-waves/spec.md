## MODIFIED Requirements

### Requirement: Wave spawning
At the start of wave N, the previous wave's enemies SHALL be removed. Then 2 + 2×N enemies SHALL spawn (wave 1 has 4, wave 2 has 6), scaled for group runs as in "Waves scale with players". Each spawns at a random edge point at least 200 units from every player still in the run. Each gets a random tier from 1 to the wave's highest unlocked tier U, tier k with weight U − k + 1: with U = 2 the odds are 2/3 and 1/3, and with U = 4 they are 40%, 30%, 20% and 10%.

#### Scenario: Enemy count in wave 3
- **WHEN** wave 3 starts
- **THEN** exactly 8 enemies are in the arena

#### Scenario: Previous wave is cleared
- **WHEN** wave 2 starts while 4 enemies from wave 1 are still in the arena
- **THEN** those 4 enemies are removed and only wave 2's 6 enemies remain

#### Scenario: No spawning on top of the player
- **WHEN** the player is standing next to an arena edge as a wave starts
- **THEN** no enemy appears within 200 units of the player

#### Scenario: Lower tiers are more common
- **WHEN** many wave-7 spawns are counted over a long run of seeds
- **THEN** about 40% are tier 1, 30% tier 2, 20% tier 3 and 10% tier 4

#### Scenario: Away from every player
- **WHEN** two players stand at opposite edges as a wave starts
- **THEN** no enemy appears within 200 units of either player, whenever the arena allows it

### Requirement: Enemies chase the player
Every enemy SHALL move straight toward the current position of the nearest player still in the run, at its wave's speed, changing direction continuously as players move. All tiers move at the same speed. Enemies are circles whose radius is set by their tier (12 units for tier 1). They may overlap each other.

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
