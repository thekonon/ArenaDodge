# turrets Specification

## Purpose

Turrets are consumables bought in the shop and placed during a run: a placed turret draws enemies to itself and shoots at them slowly until it is destroyed.

## Requirements

### Requirement: Holding turrets
A player SHALL hold between 0 and 2 turrets. Held turrets are kept between runs until placed: in solo they are saved with the rest of the progress, and in a group each member holds their own for as long as they stay in the group. The HUD shows "Turrets N" while N is at least 1.

#### Scenario: Kept for the next run
- **WHEN** a solo player holds 2 turrets when a run ends, then starts the next run
- **THEN** they still hold 2 turrets

#### Scenario: Saved
- **WHEN** a solo player holding 1 turret reloads the page
- **THEN** they still hold 1 turret

### Requirement: Placing a turret with the keyboard
During a run (not paused), pressing 3 while holding a turret SHALL show a placement ghost at the mouse cursor, and a mouse click SHALL place the turret there and use one held turret. Pressing 3 again or Esc cancels without using one. The run goes on while placing.

#### Scenario: Click to place
- **WHEN** a player holding 1 turret presses 3 and clicks on open floor
- **THEN** a turret stands at the clicked point and they hold 0

#### Scenario: Cancel
- **WHEN** a player presses 3 and then Esc
- **THEN** no turret is placed and they still hold it

#### Scenario: Nothing to place
- **WHEN** a player holding no turret presses 3
- **THEN** no ghost is shown

### Requirement: Where a turret can stand
A turret SHALL be placed only inside the map with its whole radius (16 units), clear of every wall and other turret. The ghost is drawn red where a turret can't stand, and a click there places nothing.

#### Scenario: Not in a wall
- **WHEN** a player clicks with the ghost over a wall
- **THEN** no turret is placed and they still hold it

### Requirement: Turrets attract enemies
Close-combat enemies, shooters and the boss SHALL treat every standing turret like a player when choosing what to chase and aim at: each goes for the nearest player still in the run or turret, walking round walls as usual. Spawning still keeps away from players only.

#### Scenario: Drawn away
- **WHEN** a turret stands 150 units from an enemy and the only player is 600 units away
- **THEN** the enemy walks toward the turret

#### Scenario: Shot at
- **WHEN** a shooter's nearest target is a turret
- **THEN** it aims its shots at the turret

### Requirement: Turrets shoot
A standing turret SHALL fire one bullet a second at the nearest enemy, shooter or boss within 350 units of it to which it has a clear line past the walls. Its bullets act like a player's normal bullet (1 damage, stopped by walls), and their hits add to the score like a player's.

#### Scenario: Slow fire
- **WHEN** an enemy stays 200 units from a turret for 3 seconds
- **THEN** the turret fires at it about once a second

#### Scenario: Out of range
- **WHEN** the nearest enemy is 500 units from the turret
- **THEN** the turret does not fire

### Requirement: Turrets take damage
A turret SHALL have 20 HP. A close-combat enemy that touches it is destroyed and takes 1 HP off it. While the boss touches it, it loses 1 HP every 0.5 seconds. Each shooter or boss shot that hits it is removed and takes 1 HP. At 0 HP the turret is destroyed. Players' bullets and grenades never damage it. A damaged turret shows its HP.

#### Scenario: Worn down
- **WHEN** 20 enemies walk into a turret
- **THEN** each is destroyed, and the turret is gone after the 20th

#### Scenario: Not by players
- **WHEN** a player shoots through a turret and throws a grenade onto it
- **THEN** it keeps its HP

### Requirement: Turrets last until destroyed
A placed turret SHALL stay through wave changes until it is destroyed, the group teleports (see `teleport-mode`) or the run ends. When a new run starts, no turret is standing.

#### Scenario: Next wave
- **WHEN** a wave ends with a turret standing at 12 HP
- **THEN** it stands in the next wave with 12 HP

#### Scenario: New run
- **WHEN** a new run starts
- **THEN** no turrets are standing, and held turrets are unchanged

#### Scenario: Left behind
- **WHEN** a group teleports to another map
- **THEN** no turrets are standing there, and held turrets are unchanged
