# Spec Delta

## MODIFIED Requirements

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
