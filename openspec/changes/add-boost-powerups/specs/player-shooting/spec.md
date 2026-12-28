# Spec Delta

## MODIFIED Requirements

### Requirement: Holding Space fires
While a run is in progress and Space is held, the character SHALL fire a bullet in the aim direction every 10 ticks (6 per second), or every 5 ticks (12 per second) while Rapid Fire is active. The first bullet fires on the tick Space is first seen held, unless the current fire interval has not yet passed since the previous bullet. No bullets are fired outside a run or while Space is not held.

#### Scenario: Fire rate
- **WHEN** the player holds Space for 1 second of game time
- **THEN** exactly 6 bullets are fired

#### Scenario: Fire rate with Rapid Fire
- **WHEN** the player holds Space for 1 second of game time while Rapid Fire is active
- **THEN** exactly 12 bullets are fired

#### Scenario: Immediate first shot
- **WHEN** the player presses Space after not firing for over 10 ticks
- **THEN** a bullet is fired on that tick

#### Scenario: Tapping can't beat the fire rate
- **WHEN** the player releases and presses Space again 3 ticks after a shot
- **THEN** no new bullet is fired until 10 ticks after the previous one

#### Scenario: Enter does not fire
- **WHEN** the player holds Enter during a run
- **THEN** no bullets are fired
