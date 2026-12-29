# grenades Specification

## Purpose

Defines grenades: a power-up the player carries and throws when they choose, with key 1 or a touch button, whose blast clears the enemies and enemy shots near where it lands.

## Requirements

### Requirement: Carrying grenades
Each player SHALL hold 0 to 3 grenades. Collecting a Grenade pickup adds one, up to 3. Every run starts with 0, so grenades left at the end of a run are lost. In a group each member's grenades are their own.

#### Scenario: Collecting adds one
- **WHEN** a player holding 1 grenade collects a Grenade pickup
- **THEN** they hold 2 grenades

#### Scenario: New run starts empty
- **WHEN** a run ends while the player holds 2 grenades, and the next run starts
- **THEN** the player holds 0 grenades

### Requirement: Throwing a grenade
During a run, each press of 1 SHALL throw one grenade if the player is still in the run and holds at least one: the count drops by one and the grenade flies straight for 0.5 seconds of game time, then explodes where it lands. With a mouse it lands at the cursor, at most 300 units from where it was thrown; on touch screens, 200 units out along the aim direction. It never lands outside the arena. In the shop, key 1 still buys Movement Speed.

#### Scenario: Throw at the cursor
- **WHEN** a player holding 1 grenade presses 1 with the cursor 200 units to their right
- **THEN** they hold 0 grenades, and 0.5 seconds later the grenade explodes 200 units to the right of where it was thrown

#### Scenario: Out of range
- **WHEN** the cursor is 500 units from the player when they throw
- **THEN** the grenade explodes 300 units away, toward the cursor

#### Scenario: No grenades
- **WHEN** a player holding no grenades presses 1
- **THEN** nothing is thrown

#### Scenario: Holding the key
- **WHEN** a player holding 3 grenades holds 1 down for 2 seconds
- **THEN** exactly one grenade is thrown

#### Scenario: Key 1 in the shop
- **WHEN** a player holding 1 grenade presses 1 in the shop with enough coins
- **THEN** Movement Speed is bought and no grenade is thrown

#### Scenario: Thrower caught
- **WHEN** a group member throws a grenade and is caught before it lands
- **THEN** the grenade still explodes when it lands

### Requirement: Grenade blast
When a grenade explodes, each enemy and shooter whose position is within 120 units of the landing point, with no wall on the straight line between, SHALL be removed whatever its tier or health, scoring as if shot down (one hit per tier or remaining health), and each boss shot and shooter shot so reached vanishes. Players are not hurt by the blast.

#### Scenario: Strong enemy killed outright
- **WHEN** a grenade explodes 50 units from a tier-3 enemy
- **THEN** the enemy is removed and the score goes up as for 3 hits

#### Scenario: Out of reach
- **WHEN** a grenade explodes 200 units from an enemy
- **THEN** that enemy is unharmed

#### Scenario: Shots cleared
- **WHEN** a grenade explodes 60 units from a shooter shot in flight
- **THEN** that shot vanishes

#### Scenario: Players are safe
- **WHEN** a grenade explodes 10 units from a player
- **THEN** the player is unharmed

#### Scenario: Sheltered by a wall
- **WHEN** a grenade explodes 80 units from an enemy, with a wall between them
- **THEN** that enemy is unharmed

### Requirement: Blast against the boss
A boss whose edge is within 120 units of a grenade's landing point, with no wall on the straight line from the landing point to its centre, SHALL lose 10 health, scoring like 10 hits, but a grenade never takes the boss's last health point, so a grenade alone never kills a boss.

#### Scenario: Boss hurt
- **WHEN** a grenade explodes next to a boss with 50 health
- **THEN** the boss has 40 health and the score goes up as for 10 hits

#### Scenario: Boss not killed
- **WHEN** a grenade explodes next to a boss with 6 health
- **THEN** the boss has 1 health and is still alive, and the score goes up as for 5 hits

#### Scenario: Boss behind a wall
- **WHEN** a grenade explodes near the boss with a wall between them
- **THEN** the boss's health is unchanged

### Requirement: Grenades on screen
While a player holds any grenades, the HUD SHALL show how many, such as "Grenades 2". A grenade in flight is drawn as a small sprite, and a blast as a quickly expanding ring the size of its 120-unit reach. On touch screens a Grenade button, showing the count, is shown during a run while the player holds any grenades; tapping it throws one, like pressing 1. The start screen's keyboard controls line includes "Grenade: 1".

#### Scenario: HUD count
- **WHEN** a player collects their first Grenade pickup during a run
- **THEN** the HUD shows "Grenades 1"

#### Scenario: Touch button
- **WHEN** a touch player holding 2 grenades taps the Grenade button during a run
- **THEN** a grenade is thrown along their aim direction, and the button shows 1

#### Scenario: Nothing to throw
- **WHEN** a touch player holds no grenades
- **THEN** no Grenade button is shown
