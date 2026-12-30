# boss-fights Specification

## Purpose

Defines the bosses that appear every 5 waves: when they spawn, how they move, their health, the shots they fire at the player, how the player's bullets damage them, and the bonus for killing one.

## Requirements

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

### Requirement: Boss movement
While alive, the boss SHALL move toward the current position of the nearest player still in the run at 45 units per second, changing direction continuously as players move: straight at that player, or around walls when one is in the way (see `arena-walls`). Its speed is the same on every boss wave, whatever the speed of that wave's enemies. The boss may overlap enemies.

#### Scenario: Slow chase
- **WHEN** the boss is 300 units to the right of a player standing still
- **THEN** the boss moves left toward the player and is 255 units away 1 second later

#### Scenario: Boss around a wall
- **WHEN** on wave 5, a wall stands between the boss and the nearest player
- **THEN** the boss goes around the wall and still reaches the player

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

### Requirement: Shooting the boss
When a bullet's path touches the boss, the boss SHALL lose as many health points as the bullet has damage, up to its health left, and the bullet spends that much damage. If an enemy and the boss are both on the path, the nearer is hit first. A normal or cannon bullet takes 1 health and a piercing bullet 2. At 0 health the boss is removed. Each health point taken counts as one hit and scores 25.

#### Scenario: Normal bullet
- **WHEN** a normal bullet hits a boss with 50 health
- **THEN** the boss has 49 health, the bullet is removed and the score goes up by 25

#### Scenario: Piercing bullet
- **WHEN** a piercing bullet hits a boss with 50 health
- **THEN** the boss has 48 health and the bullet is removed

#### Scenario: Last point with a piercing bullet
- **WHEN** a piercing bullet hits a boss with 1 health and a red enemy is behind the boss on its path
- **THEN** the boss is removed and the bullet flies on and removes the red enemy

#### Scenario: Enemy in the way
- **WHEN** a normal bullet's path touches a red enemy in front of the boss
- **THEN** the red enemy is removed and the boss keeps its health

### Requirement: Boss kill bonus
When a bullet kills the boss, the score SHALL go up by 50 × the wave number, on top of the points for its hits: 250 on wave 5, so a wave-5 boss is worth 1,500 in all. A boss still alive when the run ends gives no bonus.

#### Scenario: Wave 5 boss
- **WHEN** the player takes all 50 health of the wave-5 boss with normal bullets
- **THEN** the score goes up by 1,500 (1,250 for hits plus 250 bonus)

#### Scenario: Dying before the kill
- **WHEN** the run ends while the boss has 10 health left
- **THEN** no boss bonus is added
