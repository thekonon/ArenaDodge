## ADDED Requirements

### Requirement: Dash
A player who has Dash SHALL dash with key Q or the Dash button: 200 units within 0.2 seconds, in the direction they steer, or aim if they don't. Meanwhile nothing can hurt them, and they pass through enemies and shots. Walls, closed doors and holes stop them. Snow doesn't slow it, and on ice they stand still afterwards if they don't steer. They can do it every 4 seconds, and see when it is ready.

#### Scenario: Through a crowd
- **WHEN** a player with 3 chasers in front of them dashes through
- **THEN** they are 200 units further, and have lost no life

#### Scenario: Into a wall
- **WHEN** a wall is 80 units away
- **THEN** they stop at the wall

#### Scenario: Too early
- **WHEN** they press Q again 2 seconds later
- **THEN** nothing happens

#### Scenario: Without it
- **WHEN** a player without Dash presses Q
- **THEN** nothing happens, and there is no button

### Requirement: Dash for everyone
Dash SHALL stay where it lies when a player takes it, so that each player can take it once. It works until the adventure ends, also after dying and being brought back.

#### Scenario: Two players
- **WHEN** Ana takes Dash and Ben walks over the same place later
- **THEN** both have it

#### Scenario: A second time
- **WHEN** Ana walks over it again
- **THEN** nothing changes

#### Scenario: Joined late
- **WHEN** Cleo joins after the main boss is defeated and walks to the Throne Room
- **THEN** she can take it

### Requirement: Ricochet
The bullets of a player with Ricochet, also those of their cannons and the ring cannon, SHALL bounce off the first wall, closed door or edge of the room they meet, at the angle they came, and fly on with the damage they have left. At the second one they are gone. An ice guard's shield stops them.

#### Scenario: Round the shield
- **WHEN** a bullet flies past an ice guard, bounces off the wall behind it and hits its back
- **THEN** the guard is hurt

#### Scenario: Second wall
- **WHEN** the bullet then meets another wall
- **THEN** it is gone

#### Scenario: Corner
- **WHEN** a bullet flies straight into a corner
- **THEN** it comes back out of it, and is never inside a wall

### Requirement: Frost rounds
Whoever is hit by a bullet of a player with Frost rounds and survives SHALL walk at 60% of their speed for 2 seconds, and an arena's boss at 80%. More hits begin the 2 seconds anew and don't add up. Attacks, charges and shots stay as fast as they are. Enemies that are slowed look frosty.

#### Scenario: Runner
- **WHEN** a runner with 3 health is hit once
- **THEN** it runs at 126 units per second for 2 seconds

#### Scenario: Charge
- **WHEN** the charging beast is hit during a charge
- **THEN** the charge is as fast as before

### Requirement: Ricochet and Frost rounds as powers
Ricochet and Frost rounds SHALL go to the first player who walks over them, and work for them until the adventure ends, as piercing does: they stay with a dead player, and are gone with one who leaves. A player who has one leaves a second one on the ground. All three new ones are in the inventory with what they do, on the map while they lie there, and in the list of things that can be given by command.

#### Scenario: First one there
- **WHEN** Ana takes Ricochet before Ben
- **THEN** only her bullets bounce

#### Scenario: Given
- **WHEN** the host types `give ricochet ben`
- **THEN** Ben's bullets bounce
