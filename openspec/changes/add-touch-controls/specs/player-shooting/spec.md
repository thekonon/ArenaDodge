## MODIFIED Requirements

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
While a run is in progress and Space is held or the aim stick is pushed, the character SHALL fire a bullet in the aim direction every (10 − Attack Speed level) ticks: 6 per second with no upgrades. Rapid Fire halves that interval, rounded up. The first bullet fires on the tick firing starts, unless the interval has not passed since the previous bullet. Nothing fires outside a run or while neither is held.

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
