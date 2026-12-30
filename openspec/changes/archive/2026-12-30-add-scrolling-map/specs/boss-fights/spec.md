## MODIFIED Requirements

### Requirement: Boss waves
Every wave whose number is a multiple of 5 SHALL be a boss wave. At its start, after the usual enemies, one boss SHALL spawn like the usual enemies (see `enemy-waves`, "Wave spawning"): at least 200 units from every player still in the run, just off-screen on Divide. A boss is a circle with a radius of 40 units and 10 × the wave number health points (50 on wave 5, 100 on wave 10), scaled for group runs as in "Waves scale with players". Only one boss is ever in the arena.

#### Scenario: First boss
- **WHEN** wave 5 starts
- **THEN** the arena holds wave 5's 12 usual enemies and one boss with 50 health

#### Scenario: Boss health grows
- **WHEN** wave 10 starts
- **THEN** one boss with 100 health spawns

#### Scenario: Normal waves have no boss
- **WHEN** wave 4 or wave 6 starts
- **THEN** no boss spawns

#### Scenario: Not on top of the player
- **WHEN** the player stands next to the map's edge as wave 5 starts
- **THEN** the boss does not appear within 200 units of the player, nor on their screen
