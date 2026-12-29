# player-shooting Specification

## Purpose

Defines how the player aims with the mouse, fires bullets by holding Space, and destroys enemies with those bullets.

## Requirements

### Requirement: Aiming with the mouse
While a run is in progress, the aim direction SHALL point from the character's centre toward the last known position of the mouse cursor over the game, in arena coordinates, or along the aim stick while it is pushed (see `touch-controls`). Until either has been used, the aim points right. If the cursor is exactly on the character's centre, the previous aim direction is kept.

#### Scenario: Aim follows the cursor
- **WHEN** the character is at (480, 320) and the cursor is at (480, 100)
- **THEN** the aim direction points straight up

#### Scenario: Cursor leaves the game area
- **WHEN** the cursor moves off the game area
- **THEN** the aim keeps pointing toward the cursor's last position over the game

#### Scenario: No mouse movement yet
- **WHEN** a run starts and the cursor has never been over the game
- **THEN** the aim points right

#### Scenario: Aim stick
- **WHEN** the aim stick is pushed down and to the left
- **THEN** the aim points down and to the left, whatever the cursor's last position

### Requirement: Holding Space fires
While a run is in progress and Space is held, the aim stick is pushed or auto-fire has a target, the character SHALL fire a bullet in the aim direction every (10 − Attack Speed level) ticks: 6 per second with no upgrades. Rapid Fire halves that interval, rounded up, and the rank bonus shortens it (`score-ranks`). The first bullet fires on the tick firing starts, unless the interval has not passed since the previous bullet. Nothing fires outside a run or while none of these applies.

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

#### Scenario: Firing with the aim stick
- **WHEN** the aim stick is pushed for 1 second of game time with no upgrades
- **THEN** exactly 6 bullets are fired

#### Scenario: Auto-fire with Rapid Fire
- **WHEN** auto-fire has a target for 1 second of game time while Rapid Fire is active, with no upgrades
- **THEN** exactly 12 bullets are fired

#### Scenario: Rank and Attack Speed together
- **WHEN** a rank-10 player holds Space for 1 second of game time with Attack Speed at level 5
- **THEN** exactly 16 bullets are fired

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
When a bullet touches an enemy (their circles overlap, using the enemy's tier radius), the enemy SHALL take as many hits as the bullet has damage, up to its tier. Each hit drops it one tier, and an enemy that would drop below tier 1 is removed. A normal bullet deals 1 damage and is then removed, so it hits at most one enemy. A piercing bullet follows the "Piercing bullets" requirement. Bullets do not affect the player or power-up pickups.

#### Scenario: Bullet hits an enemy
- **WHEN** a normal bullet overlaps a tier-1 enemy
- **THEN** the bullet and that enemy are removed from the arena

#### Scenario: Bullet knocks a yellow enemy down
- **WHEN** a normal bullet overlaps a tier-2 enemy
- **THEN** the bullet is removed and the enemy stays in the arena as a tier-1 enemy

#### Scenario: White enemy takes four hits
- **WHEN** four normal bullets hit the same tier-4 enemy one after another
- **THEN** it becomes tier 3, then tier 2, then tier 1, and the fourth hit removes it

#### Scenario: One bullet, one enemy
- **WHEN** a normal bullet overlaps two enemies on the same tick
- **THEN** only one of them takes a hit and the bullet is removed

#### Scenario: Bullets pass over pickups
- **WHEN** a bullet passes over a Shield pickup
- **THEN** the pickup stays where it is and is not collected

### Requirement: Piercing bullets
A piercing bullet SHALL carry 2 damage, and a normal bullet 1. When a bullet hits an enemy, it removes as many tiers as it has damage, up to the enemy's tier, and loses that much damage. A bullet with no damage left is removed. A bullet with damage left keeps flying and can hit one other enemy, including later on the same tick. Piercing bullets SHALL be drawn larger than normal bullets and in a different colour.

#### Scenario: Piercing a yellow enemy
- **WHEN** a piercing bullet hits a tier-2 enemy
- **THEN** the enemy is removed and the bullet is removed

#### Scenario: Piercing a green enemy
- **WHEN** a piercing bullet hits a tier-3 enemy
- **THEN** the enemy becomes tier 1 and the bullet is removed

#### Scenario: Popping two red enemies
- **WHEN** a piercing bullet flies through two tier-1 enemies one behind the other
- **THEN** both enemies are removed and then the bullet is removed

#### Scenario: Red then yellow
- **WHEN** a piercing bullet hits a tier-1 enemy and then a tier-2 enemy
- **THEN** the red enemy is removed, the yellow enemy becomes tier 1, and the bullet is removed

### Requirement: Cannons fire
While Space is held, every Nth main-gun shot of a run SHALL also fire one normal bullet from each owned cannon, all at the same moment, each along the aim turned clockwise by that cannon's angle. N is 5 at Cannon Speed level 0, then 4, 3, 2 and 1 at levels 1 to 4. Cannon bullets move and hit like normal bullets, and are never piercing. During a run, each owned cannon SHALL have a faint aim line showing its direction.

#### Scenario: Behind the player
- **WHEN** cannon 1 is at 180°, Cannon Speed is at level 0, the player aims right, and the 5th main-gun shot of the run is fired
- **THEN** a second bullet is fired to the left at the same moment

#### Scenario: Several cannons fire together
- **WHEN** 3 cannons are owned at 90°, 180° and 270°, Cannon Speed is at level 0, and the 5th main-gun shot is fired
- **THEN** 3 cannon bullets are fired at the same moment, to the right of, behind and to the left of the aim

#### Scenario: One side shot per five main shots
- **WHEN** 2 cannons are owned, Cannon Speed is at level 0, and the player fires 10 main-gun shots in a run
- **THEN** exactly 4 cannon bullets are fired

#### Scenario: Faster cannons
- **WHEN** 1 cannon is owned, Cannon Speed is at level 2, and the player fires 6 main-gun shots in a run
- **THEN** the cannon fires with shots 3 and 6

#### Scenario: Cannons on every shot
- **WHEN** 2 cannons are owned, Cannon Speed is at level 4, and the player fires 3 main-gun shots
- **THEN** exactly 6 cannon bullets are fired, 2 with each shot

#### Scenario: Not owned
- **WHEN** no cannon is owned
- **THEN** only main-gun bullets are fired
