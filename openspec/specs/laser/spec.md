# laser Specification

## Purpose

The Laser: a rare pickup a player carries and fires with key 2 or a touch button to clear the whole arena at once and hurt the boss, and how it shows on screen.

## Requirements

### Requirement: Carrying a laser
Each player SHALL hold 0 or 1 laser. Collecting a Laser pickup gives the player a laser; one collected while already holding one is lost. Every run starts with none, so a laser not fired by the end of a run is lost. In a group each member's laser is their own.

#### Scenario: Collecting a laser
- **WHEN** a player holding no laser collects a Laser pickup
- **THEN** they hold 1 laser

#### Scenario: Only one
- **WHEN** a group member already holding a laser collects a Laser pickup
- **THEN** the pickup disappears and they still hold 1 laser

#### Scenario: New run starts without
- **WHEN** a run ends while the player holds a laser, and the next run starts
- **THEN** the player holds no laser

### Requirement: Firing the laser
During a run, a press of 2 SHALL fire the laser at once if the player is still in the run and holds one; the player then holds none. Holding 2 down fires at most once. In the shop, key 2 still does what it does there and fires nothing.

#### Scenario: Fire
- **WHEN** a player holding a laser presses 2 during a run
- **THEN** the laser fires on that tick and they hold no laser

#### Scenario: Nothing to fire
- **WHEN** a player holding no laser presses 2 during a run
- **THEN** nothing happens

#### Scenario: Key 2 in the shop
- **WHEN** a player holding a laser presses 2 in the shop
- **THEN** the shop's key-2 action happens and the laser is still held

### Requirement: Laser clears the arena
Firing the laser SHALL, on the same tick, remove every enemy and every shooter in the arena, wherever they are and whatever walls stand in between, each scoring as if it had been shot down. Every boss shot and shooter shot SHALL vanish. Players are never hurt. The run's other state (wave timer, pickups, grenades in flight) is unchanged.

#### Scenario: Full arena
- **WHEN** a player fires the laser with 12 enemies of mixed tiers and 3 shooters in the arena
- **THEN** none are left, and the score rises exactly as if each had been shot down

#### Scenario: Behind a wall
- **WHEN** an enemy stands behind a wall from the player who fires
- **THEN** it is removed too

#### Scenario: Shots
- **WHEN** boss shots and shooter shots are in flight as the laser fires
- **THEN** they all vanish

#### Scenario: Other players
- **WHEN** a group member fires the laser
- **THEN** every member is unharmed and still in the run

### Requirement: Laser against the boss
Firing the laser SHALL take 30 health from the boss, or all it has left if that is less. If that empties its health, the boss is defeated exactly as by a bullet: its bonus is scored and the wave shortens as for any defeated boss.

#### Scenario: Boss hurt
- **WHEN** the laser fires while the boss has 100 health
- **THEN** the boss has 70 health

#### Scenario: Boss finished
- **WHEN** the laser fires while the boss has 25 health
- **THEN** the boss is defeated and its bonus is scored

### Requirement: Laser on screen
While a player holds a laser, the HUD SHALL show "Laser". When a laser fires, a bright beam SHALL be drawn from the firing player to each enemy, shooter and the boss it hit, fading out within a third of a second, together with a short bright flash; everyone in a group sees it. On touch screens a Laser button is shown during a run while the player holds a laser; tapping it fires, like pressing 2. The start screen's keyboard controls line includes "Laser: 2".

#### Scenario: HUD
- **WHEN** a player collects a Laser pickup during a run
- **THEN** the HUD shows "Laser"

#### Scenario: Beams
- **WHEN** a player fires the laser with 5 enemies in the arena
- **THEN** 5 beams are drawn from that player, gone within a third of a second

#### Scenario: Touch button
- **WHEN** a touch player holding a laser taps the Laser button during a run
- **THEN** the laser fires and the button disappears

#### Scenario: Nothing to fire
- **WHEN** a touch player holds no laser
- **THEN** no Laser button is shown
