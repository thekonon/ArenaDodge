## MODIFIED Requirements

### Requirement: Boss waves
Every wave whose number is a multiple of 5 SHALL be a boss wave. At its start, after the usual enemies, one boss SHALL spawn at a random edge point at least 200 units from every player still in the run. A boss is a circle with a radius of 40 units and 10 × the wave number health points (50 on wave 5, 100 on wave 10), scaled for group runs as in "Waves scale with players". Only one boss is ever in the arena.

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
- **WHEN** the player stands next to an arena edge as wave 5 starts
- **THEN** the boss does not appear within 200 units of the player

### Requirement: Boss movement
While alive, the boss SHALL move straight toward the current position of the nearest player still in the run at 45 units per second, changing direction continuously as players move. Its speed is the same on every boss wave, whatever the speed of that wave's enemies. The boss may overlap enemies.

#### Scenario: Slow chase
- **WHEN** the boss is 300 units to the right of a player standing still
- **THEN** the boss moves left toward the player and is 255 units away 1 second later

### Requirement: Boss shots
While the boss is alive it SHALL fire 3 boss shots from its centre every 2 seconds of game time, the first volley 2 seconds after it spawns. Each shot flies at 200 units per second toward the nearest player still in the run, turned by its own random angle from −20° to +20°. A shot is a circle with a radius of 5 that flies straight until it leaves the arena. Bullets and enemies don't affect shots, and shots in flight stay when the boss dies.

#### Scenario: First volley
- **WHEN** 2 seconds have passed since the boss spawned
- **THEN** exactly 3 boss shots have been fired

#### Scenario: Shots fly near the player
- **WHEN** the boss fires while the player is directly to its right
- **THEN** each of the 3 shots flies within 20° of straight right

#### Scenario: Steady rhythm
- **WHEN** the boss has been alive for 6 seconds
- **THEN** it has fired 3 volleys, 9 shots in all

#### Scenario: Shot leaves the arena
- **WHEN** a boss shot crosses the arena edge
- **THEN** it is removed

#### Scenario: Shots outlive the boss
- **WHEN** the boss is killed while 3 of its shots are in flight
- **THEN** those shots keep flying until they leave the arena

#### Scenario: Aims at the nearest player
- **WHEN** the boss fires with one player 150 units to its left and another 400 units to its right
- **THEN** all 3 shots fly within 20° of straight left
