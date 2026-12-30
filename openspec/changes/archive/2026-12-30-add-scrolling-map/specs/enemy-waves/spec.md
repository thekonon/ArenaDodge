## MODIFIED Requirements

### Requirement: Wave spawning
At the start of wave N, the previous wave's enemies SHALL be removed. Then 2 + 2×N enemies SHALL spawn, scaled for group runs as in "Waves scale with players"; from wave 3 some are shooters (see `shooter-enemies`). Each spawns at least 200 units from every player still in the run, placed by the map (see `game-maps`). Each close-combat enemy gets a random tier from 1 to the wave's highest unlocked tier U, tier k with weight U − k + 1.

#### Scenario: Enemy count in wave 3
- **WHEN** wave 3 starts
- **THEN** exactly 8 enemies are in the arena

#### Scenario: Previous wave is cleared
- **WHEN** wave 2 starts while 4 enemies from wave 1 are still in the arena
- **THEN** those 4 enemies are removed and only wave 2's 6 enemies remain

#### Scenario: No spawning on top of the player
- **WHEN** the player is standing next to the map's edge as a wave starts
- **THEN** no enemy appears within 200 units of the player, nor on their screen

#### Scenario: Lower tiers are more common
- **WHEN** many wave-7 spawns are counted over a long run of seeds
- **THEN** about 40% of close-combat enemies are tier 1, 30% tier 2, 20% tier 3 and 10% tier 4

#### Scenario: Away from every player
- **WHEN** two players stand at opposite edges as a wave starts
- **THEN** no enemy appears within 200 units of either player, whenever the arena allows it
