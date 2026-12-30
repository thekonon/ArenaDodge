# shooter-enemies Specification

## Purpose

Defines the shooter: a slow enemy that fires slow glowing shots at the players. It covers how many shooters a wave brings, how tough they are, how they move and shoot, and how their shots look and hit.

## Requirements

### Requirement: Shooters in a wave
From wave 3, max(1, floor(T / 4)) of a wave's T enemies SHALL be shooters and the rest close-combat enemies; waves 1–2 have no shooters. Shooters spawn like other enemies (see `enemy-waves`, "Wave spawning"): at least 200 units from every player still in the run, just off-screen on Divide. A shooter takes min(4, 1 + floor((N − 3) / 4)) bullet hits in wave N: 1 in waves 3–6, 2 in 7–10, 3 in 11–14 and 4 from wave 15. Each hit scores like a hit on any enemy.

#### Scenario: Wave 3
- **WHEN** wave 3 starts in solo
- **THEN** 8 enemies are in the arena: 2 shooters and 6 close-combat enemies

#### Scenario: No shooters early
- **WHEN** wave 2 starts
- **THEN** no shooter is in the arena

#### Scenario: Tougher later
- **WHEN** a shooter of wave 7 is hit once
- **THEN** it stays in the arena, and a second hit destroys it

### Requirement: Shooter movement
A shooter SHALL move toward the nearest player still in the run at 60% of its wave's enemy speed: straight at that player, or around walls when one is in the way (see `arena-walls`). It is a circle with a radius of 14 units. Touching it is like touching any enemy: it puts an unshielded player out, and a shield absorbs it and removes the shooter.

#### Scenario: Slower than the others
- **WHEN** wave 3 is in progress, where close-combat enemies move at 120 units per second
- **THEN** shooters move at 72 units per second toward the nearest player

#### Scenario: Shooter around a wall
- **WHEN** a wall stands between a shooter and the nearest player
- **THEN** the shooter goes around the wall

### Requirement: Shooter shots
Each shooter SHALL fire one shot every 3 seconds of game time, the first between 1 and 3 seconds after it spawns, chosen at random. A shot starts at the shooter's centre and flies straight at 150 units per second toward where the nearest player still in the run is at that moment. Its body is a 16-unit segment trailing behind its head, 3 units thick, and it is removed when it leaves the arena. Bullets don't stop shots, and shots in flight stay when their shooter dies or a new wave starts.

#### Scenario: Steady fire
- **WHEN** a shooter has been alive for 7 seconds
- **THEN** it has fired 2 or 3 shots

#### Scenario: Aimed at the player
- **WHEN** a shooter fires while the only player is straight below it
- **THEN** the shot flies straight down at 150 units per second

#### Scenario: Dodgeable
- **WHEN** a shot is in flight
- **THEN** it is slower than a player without upgrades, who moves at 240 units per second

#### Scenario: Outlives its shooter
- **WHEN** a shooter is destroyed while its shot is in flight
- **THEN** the shot keeps flying until it leaves the arena or hits a player

### Requirement: Hit by a shooter shot
A shooter shot SHALL touch a player when the player's circle comes within 1.5 units of the shot's segment. Outside a safety window, it costs an unshielded player a life like any other hit, or puts them out of the run on their last life. A shield absorbs it like a boss shot: the shield is used up, the shot is removed and the safety window starts.

#### Scenario: Shot hits
- **WHEN** a shooter shot touches an unshielded player on their last life
- **THEN** that player is out of the run

#### Scenario: Shield takes the shot
- **WHEN** a shooter shot touches a shielded player
- **THEN** the shield is used up, the shot is removed and the player stays in the run

### Requirement: Shooter look
A shooter SHALL be drawn as a purple pixel-art sprite 28 units wide, unlike any close-combat tier, with one small white dot under it per hit it can still take when that is 2 or more. Each shot is drawn as a short glowing segment of light along its body: a bright pale-pink core inside a wider, fainter magenta glow, added to the colours under it so it lights up what it crosses.

#### Scenario: Telling shooters apart
- **WHEN** a shooter and a tier-1 enemy are in the arena
- **THEN** the shooter is drawn purple and the tier-1 enemy red

#### Scenario: Hits left
- **WHEN** a wave-11 shooter that has taken one hit is in the arena
- **THEN** it is drawn with 2 dots under it

#### Scenario: Glowing shot
- **WHEN** a shooter shot flies right
- **THEN** it is drawn as a horizontal segment of glowing light, its bright end in front
