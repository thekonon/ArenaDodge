# player-shooting Specification

## Purpose

Defines how the player aims with the mouse, fires bullets by holding Space, and destroys enemies with those bullets.

## Requirements

### Requirement: Aiming with the mouse
While a run is in progress, the aim direction SHALL point from the character's centre toward the last known position of the mouse cursor over the game, in arena coordinates. Until the cursor has been over the game, the aim points right. If the cursor is exactly on the character's centre, the previous aim direction is kept.

#### Scenario: Aim follows the cursor
- **WHEN** the character is at (480, 320) and the cursor is at (480, 100)
- **THEN** the aim direction points straight up

#### Scenario: Cursor leaves the game area
- **WHEN** the cursor moves off the game area
- **THEN** the aim keeps pointing toward the cursor's last position over the game

#### Scenario: No mouse movement yet
- **WHEN** a run starts and the cursor has never been over the game
- **THEN** the aim points right

### Requirement: Holding Space fires
While a run is in progress and Space is held, the character SHALL fire a bullet in the aim direction every (10 − Attack Speed level) ticks, so every 10 ticks (6 per second) with no upgrades. While Rapid Fire is active that interval is halved, rounded up. The first bullet fires on the tick Space is first seen held, unless the current fire interval has not yet passed since the previous bullet. No bullets are fired outside a run or while Space is not held.

#### Scenario: Fire rate
- **WHEN** the player holds Space for 1 second of game time with no upgrades
- **THEN** exactly 6 bullets are fired

#### Scenario: Fire rate with Rapid Fire
- **WHEN** the player holds Space for 1 second of game time while Rapid Fire is active, with no upgrades
- **THEN** exactly 12 bullets are fired

#### Scenario: Fire rate with upgrades
- **WHEN** the player holds Space for 1 second of game time with Attack Speed at level 5
- **THEN** exactly 12 bullets are fired

#### Scenario: Upgrades and Rapid Fire together
- **WHEN** the player holds Space for 1 second of game time with Attack Speed at level 5 while Rapid Fire is active
- **THEN** the interval is 3 ticks and exactly 20 bullets are fired

#### Scenario: Immediate first shot
- **WHEN** the player presses Space after not firing for over 10 ticks
- **THEN** a bullet is fired on that tick

#### Scenario: Tapping can't beat the fire rate
- **WHEN** the player releases and presses Space again 3 ticks after a shot, with no upgrades
- **THEN** no new bullet is fired until 10 ticks after the previous one

#### Scenario: Enter does not fire
- **WHEN** the player holds Enter during a run
- **THEN** no bullets are fired

### Requirement: Bullet movement
A bullet SHALL start at the character's centre and travel in a straight line at 600 arena units per second, in the aim direction at the moment it was fired. Bullets are circles of radius 4 units. A bullet SHALL be removed once it is fully outside the arena.

#### Scenario: Bullet travels straight
- **WHEN** a bullet is fired to the right from (480, 320)
- **THEN** after 0.5 seconds of game time it is at (780, 320)

#### Scenario: Later aim does not steer earlier bullets
- **WHEN** the player moves the cursor after a bullet has been fired
- **THEN** that bullet keeps its original direction

#### Scenario: Bullet leaves the arena
- **WHEN** a bullet passes beyond the arena edge by more than its radius
- **THEN** it is removed

### Requirement: Bullets destroy enemies
When a bullet touches an enemy (their circles overlap, using the enemy's tier radius), the bullet SHALL be removed and the enemy SHALL take one hit. A tier-1 enemy that takes a hit is removed. An enemy above tier 1 that takes a hit drops one tier and keeps chasing. A bullet SHALL hit at most one enemy. Bullets do not affect the player or power-up pickups.

#### Scenario: Bullet hits an enemy
- **WHEN** a bullet overlaps a tier-1 enemy
- **THEN** the bullet and that enemy are removed from the arena

#### Scenario: Bullet knocks a yellow enemy down
- **WHEN** a bullet overlaps a tier-2 enemy
- **THEN** the bullet is removed and the enemy stays in the arena as a tier-1 enemy

#### Scenario: White enemy takes four hits
- **WHEN** four bullets hit the same tier-4 enemy one after another
- **THEN** it becomes tier 3, then tier 2, then tier 1, and the fourth hit removes it

#### Scenario: One bullet, one enemy
- **WHEN** a bullet overlaps two enemies on the same tick
- **THEN** only one of them takes a hit and the bullet is removed

#### Scenario: Bullets pass over pickups
- **WHEN** a bullet passes over a Shield pickup
- **THEN** the pickup stays where it is and is not collected
