# enemy-waves Specification

## Purpose

Defines how enemies arrive in timed waves, how they chase the player, and how each wave gets harder than the one before.

## Requirements

### Requirement: Timed waves
A run SHALL be split into waves that each last 15 seconds of game time. Wave 1 starts as soon as the run starts. When a wave's 15 seconds end, the next wave starts at once and the wave number goes up by one. If every enemy of the current wave is gone (shot, or removed by a shield) and no boss is alive while more than 3 seconds remain, the time left SHALL drop to exactly 3 seconds. If 3 seconds or less remain, the wave's time is not changed.

#### Scenario: First wave
- **WHEN** a run starts
- **THEN** wave 1 begins immediately

#### Scenario: Advancing to the next wave
- **WHEN** 15 seconds of game time pass in wave 2
- **THEN** wave 3 begins

#### Scenario: Clearing a wave early
- **WHEN** the player destroys the last enemy of wave 2 after 5 seconds of the wave
- **THEN** the HUD shows 3 seconds until the next wave in the warning colour, and wave 3 begins 3 seconds later, 8 seconds into wave 2

#### Scenario: Cleared with little time left
- **WHEN** the last enemy of a wave is destroyed with 2 seconds of the wave remaining
- **THEN** the next wave still begins 2 seconds later

#### Scenario: Shield removes the last enemy
- **WHEN** a shield absorbs the last enemy of a wave with 10 seconds remaining
- **THEN** the time left drops to 3 seconds

#### Scenario: Wave bonus still paid
- **WHEN** a wave is cleared early and the next wave begins
- **THEN** the score goes up by the usual 100 for the wave

#### Scenario: Enemies gone but the boss is alive
- **WHEN** the last usual enemy of wave 5 is destroyed while the boss is still alive
- **THEN** the time left is not changed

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

### Requirement: Difficulty scaling
Enemy speed in wave N SHALL be 90 + 15×(N−1) units per second, capped at 210. That keeps every enemy slower than the player's 240.

#### Scenario: Wave 1 speed
- **WHEN** wave 1 is in progress
- **THEN** enemies move at 90 units per second

#### Scenario: Speed cap
- **WHEN** wave 20 is in progress
- **THEN** enemies move at 210 units per second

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

### Requirement: Boss waves wait for the boss
In a boss wave, the wave timer SHALL stop while the boss is alive, so the wave never ends on time while the boss lives. When the boss dies, the time left SHALL be set to exactly 3 seconds, whatever enemies remain, and the next wave starts after those 3 seconds. Enemies still alive then are removed as at the start of any wave.

#### Scenario: Boss survives past 15 seconds
- **WHEN** 40 seconds have passed in wave 5 and the boss is still alive
- **THEN** wave 5 is still in progress

#### Scenario: Boss killed
- **WHEN** the boss of wave 5 is killed while 4 usual enemies are still alive
- **THEN** wave 6 begins 3 seconds later and those 4 enemies are removed
