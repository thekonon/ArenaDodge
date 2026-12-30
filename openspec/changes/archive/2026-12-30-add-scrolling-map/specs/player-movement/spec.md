## MODIFIED Requirements

### Requirement: Character stays inside the arena
The character, a circle of radius 14 units, SHALL stay fully inside the arena, which is the current map: 2880 by 1920 units on Divide (see `game-maps`). Movement into a wall is stopped at the wall, and movement along the wall continues.

#### Scenario: Pushing against the left wall
- **WHEN** the character is touching the left wall and the player holds A
- **THEN** the character's x position stays at 14 units (its radius)

#### Scenario: Sliding along a wall
- **WHEN** the character is touching the top wall and the player holds W and D
- **THEN** the character stays at the top wall and keeps moving right

### Requirement: Character starts in the centre
At the start of every run, the character SHALL be placed at the map's start point, (960, 1440) on Divide.

#### Scenario: New run
- **WHEN** a run starts
- **THEN** the character is at the map's start point, (960, 1440) on Divide
