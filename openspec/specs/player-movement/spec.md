# player-movement Specification

## Purpose

Defines how the player steers their character around the arena with the keyboard, and how the character is kept inside the arena bounds.

## Requirements

### Requirement: Keyboard movement
While a run is in progress, the player character SHALL move in the direction of the held movement keys at a constant speed of 240 arena units per second, plus 24 for each Movement Speed upgrade level, multiplied by 1.5 while Speed Boost is active and by the rank bonus (see `score-ranks`). W/Up moves up, S/Down down, A/Left left and D/Right right. Opposing keys held together cancel out on that axis.

#### Scenario: Moving right
- **WHEN** the player holds D for 1 second of game time with no upgrades
- **THEN** the character's x position increases by 240 units and its y position is unchanged

#### Scenario: Moving right with Speed Boost
- **WHEN** the player holds D for 1 second of game time while Speed Boost is active, with no upgrades
- **THEN** the character's x position increases by 360 units

#### Scenario: Moving right with upgrades
- **WHEN** the player holds D for 1 second of game time with Movement Speed at level 5
- **THEN** the character's x position increases by 360 units

#### Scenario: Upgrades and Speed Boost together
- **WHEN** the player holds D for 1 second of game time with Movement Speed at level 5 while Speed Boost is active
- **THEN** the character's x position increases by 540 units

#### Scenario: Arrow keys behave like WASD
- **WHEN** the player holds the Up arrow key
- **THEN** the character moves up exactly as if W were held

#### Scenario: Opposing keys cancel
- **WHEN** the player holds A and D together
- **THEN** the character does not move horizontally

#### Scenario: No keys held
- **WHEN** no movement key is held
- **THEN** the character stays where it is

#### Scenario: Rank and upgrades together
- **WHEN** a rank-5 player holds D for 1 second of game time with Movement Speed at level 5
- **THEN** the character's x position increases by 414 units

### Requirement: Diagonal speed is normalized
When moving diagonally, the character SHALL move at the same overall speed as in a straight line, not faster.

#### Scenario: Moving up-right
- **WHEN** the player holds W and D for 1 second of game time
- **THEN** the character travels 240 units in total, about 169.7 units on each axis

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
