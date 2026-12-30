# arena-walls Specification

## Purpose

Random wall segments that stand in the arena for every third wave from wave 2: how they are laid out, and how players, enemies, shots, grenades and pickups meet them.

## Requirements

### Requirement: Wall waves
On maps that have random wave walls, waves 2, 5, 8, 11 and every third wave after them SHALL have walls; Divide has none, only its fixed walls (see `game-maps`). A new random layout appears when such a wave starts and disappears when the next wave starts; other waves have no walls. A run always starts without walls. In a group every member sees the same walls.

#### Scenario: Walls on wave 2
- **WHEN** wave 2 starts
- **THEN** walls appear in the arena

#### Scenario: Gone on the next wave
- **WHEN** wave 3 starts after a wave with walls
- **THEN** the arena has no walls

#### Scenario: Fresh layout
- **WHEN** wave 5 starts
- **THEN** it has walls, laid out anew rather than copied from wave 2

#### Scenario: No walls on other waves
- **WHEN** waves 1, 3, 4, 6 or 7 are in progress
- **THEN** the arena has no walls

#### Scenario: Not on Divide
- **WHEN** wave 2 starts on Divide
- **THEN** no random walls appear; the map's fixed walls stay

### Requirement: Wall layout
A wall wave SHALL have 4 to 6 walls, fewer only when there is no room. Each is a straight horizontal or vertical bar 120 to 260 units long and 20 units thick. Every wall stays at least 100 units from the arena edges and from every other wall, and at least 40 units clear of every player, enemy, shooter, boss and pickup present when it appears. So every open spot in the arena can be reached, even by the boss.

#### Scenario: Shape and spacing
- **WHEN** any wall wave starts
- **THEN** each wall is a horizontal or vertical bar 20 units thick and 120 to 260 units long, at least 100 units from the edges and from the other walls

#### Scenario: Never on a player
- **WHEN** walls appear while a player stands in the middle of the arena
- **THEN** no wall is within 40 units of that player's edge

#### Scenario: Everything reachable
- **WHEN** any wall layout is in place
- **THEN** every open spot of the arena can be reached from every other by a circle as big as the boss

### Requirement: Walls block movement
Players, enemies, shooters and the boss SHALL never overlap a wall. A player who pushes into a wall stops at it and keeps any movement along it, sliding as at the arena edge.

#### Scenario: Player stopped
- **WHEN** a player holds D while standing just left of a vertical wall
- **THEN** the player stops against the wall and does not pass it

#### Scenario: Sliding
- **WHEN** a player holds D and S against a vertical wall
- **THEN** the player moves down along the wall

### Requirement: Walls stop shots
A bullet (normal, piercing or from a cannon), a boss shot or a shooter shot that reaches a wall SHALL disappear there. A bullet hits only what it reaches before the wall.

#### Scenario: Bullet stopped
- **WHEN** a player fires at an enemy standing behind a wall
- **THEN** the bullet disappears at the wall and the enemy is unharmed

#### Scenario: Enemy shots stopped
- **WHEN** a shooter shot flies into a wall
- **THEN** it disappears there and can't reach the player behind the wall

### Requirement: Enemies go around walls
An enemy, shooter or boss that has a clear straight line to its target player SHALL move straight at it. Otherwise it SHALL follow the shortest way around the walls, so walls slow it down but never trap it.

#### Scenario: Around a wall
- **WHEN** a wall stands straight between an enemy and the only player
- **THEN** the enemy moves around the end of the wall and reaches the player

#### Scenario: Clear line
- **WHEN** no wall stands between an enemy and its target player
- **THEN** the enemy moves straight toward that player

### Requirement: Grenades and walls
A grenade SHALL fly over walls. If its landing point is inside a wall, it lands instead at the nearest point outside that wall on the thrower's side. The blast reaches only what has a clear straight line from the landing point (see `grenades`).

#### Scenario: Thrown over a wall
- **WHEN** a player throws a grenade at an open spot behind a wall
- **THEN** the grenade lands and explodes at that spot

#### Scenario: Target in a wall
- **WHEN** the cursor is over a wall when the player throws
- **THEN** the grenade lands just outside the wall, on the player's side

### Requirement: Pickups clear of walls
A pickup SHALL never appear inside or touching a wall.

#### Scenario: Pickup on a wall wave
- **WHEN** a pickup appears during a wave with walls
- **THEN** it doesn't overlap any wall

### Requirement: Walls on screen
Walls SHALL be drawn as pixel-art blocks tiled from a wall tile in the sprite sheet, under the players, enemies and shots, so it is always clear where they stand.

#### Scenario: Walls drawn
- **WHEN** a wave with walls is in progress
- **THEN** each wall is drawn as a solid tiled block exactly covering its area
