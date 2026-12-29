# Spec Delta

## MODIFIED Requirements

### Requirement: Wave spawning
At the start of wave N, the previous wave's enemies SHALL be removed. Then 2 + 2×N enemies SHALL spawn (wave 1 has 4, wave 2 has 6), scaled for group runs as in "Waves scale with players"; from wave 3 some are shooters (see `shooter-enemies`). Each spawns at a random edge point at least 200 units from every player still in the run. Each close-combat enemy gets a random tier from 1 to the wave's highest unlocked tier U, tier k with weight U − k + 1.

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
- **THEN** about 40% of close-combat enemies are tier 1, 30% tier 2, 20% tier 3 and 10% tier 4

#### Scenario: Away from every player
- **WHEN** two players stand at opposite edges as a wave starts
- **THEN** no enemy appears within 200 units of either player, whenever the arena allows it

### Requirement: Enemies chase the player
Every close-combat enemy SHALL move straight toward the current position of the nearest player still in the run, at its wave's speed, changing direction continuously as players move. All tiers move at the same speed. Close-combat enemies are circles whose radius is set by their tier (12 units for tier 1). Enemies may overlap each other. Shooters move more slowly (see `shooter-enemies`).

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

### Requirement: Enemy tiers
Every close-combat enemy SHALL have a tier from 1 to 4. A tier-k enemy has a radius of 10 + 2×k units and takes k bullet hits to destroy. The colours are red (tier 1), yellow (2), green (3) and white (4). When an enemy's tier drops, its colour and radius change to the new tier's at once. Shooters have no tier.

#### Scenario: Yellow enemy
- **WHEN** a tier-2 enemy is in the arena
- **THEN** it is drawn yellow with a radius of 14 units

#### Scenario: Knocked down to red
- **WHEN** a tier-2 enemy drops to tier 1
- **THEN** it is drawn red with a radius of 12 units from that tick on

### Requirement: Tier unlocks
The highest tier that can spawn in wave N SHALL be min(4, 1 + floor((N − 1) / 2)). So waves 1–2 spawn only tier 1, waves 3–4 add tier 2, waves 5–6 add tier 3, and wave 7 onwards adds tier 4. This applies to close-combat enemies.

#### Scenario: Early waves are all red
- **WHEN** wave 2 starts
- **THEN** every enemy in the arena is tier 1

#### Scenario: Yellow unlocks at wave 3
- **WHEN** wave 3 starts
- **THEN** each close-combat enemy is tier 1 or tier 2, and none is tier 3 or 4

#### Scenario: Tier 4 is the last
- **WHEN** wave 12 starts
- **THEN** no enemy is above tier 4
