## ADDED Requirements

### Requirement: Turret button
In touch mode, a Turret button SHALL be shown during a run (not paused) while you hold a turret, labelled with how many. A tap places one at once, 120 units ahead of your character along your aim, or at the nearest point on that line where a turret can stand. Nothing is placed if none fits.

#### Scenario: Tap to place
- **WHEN** a player holding 2 turrets taps the Turret button with open floor ahead
- **THEN** a turret stands 120 units ahead and the button shows 1

### Requirement: Placing a wall on touch
In touch mode, the wall placement view SHALL show Rotate and Cancel buttons: Rotate turns the ghost, Cancel refunds and closes the view. The ghost follows the finger, and lifting the finger where the ghost is green places the wall.

#### Scenario: Placing with a finger
- **WHEN** a player drags the ghost to open floor and lifts their finger
- **THEN** the wall stands there

#### Scenario: Cancel button
- **WHEN** a player taps Cancel during wall placement
- **THEN** no wall is placed and the 200 coins are refunded
