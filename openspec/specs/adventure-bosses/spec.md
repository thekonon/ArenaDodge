# adventure-bosses Specification

## Purpose

Defines the two special bosses of an adventure, the laser boss and the wave boss: how their attacks work and are announced, the enemies they call, and what players get for defeating them.

## Requirements

### Requirement: Laser boss
A laser boss SHALL move, touch and take hits like the boss, but attack only with lasers. Two seconds after it wakes, and every 4 seconds from then on, it stops and marks three strips for 1 second. Then it fires lasers along them for half a second. Each strip is 60 units wide and begins at the boss. The middle one points at the player or turret nearest to it when the marking begins; the other two are turned 30 degrees to each side.

#### Scenario: Standing in a strip
- **WHEN** a player with 2 lives stands in a marked strip and doesn't move
- **THEN** they lose exactly one life when the lasers are fired

#### Scenario: Stepping out
- **WHEN** the player walks out of the marked strip, so that no part of their character is in one
- **THEN** the lasers do nothing to them

#### Scenario: Turret in a strip
- **WHEN** a turret with 20 health stands in a strip when the lasers are fired
- **THEN** it has 15 health left

### Requirement: Laser warning
The marked strips SHALL cover exactly the area that the lasers then hit, and stay where they are even if the players or the boss's target move. A strip and its laser end at the first wall, closed door or room edge. Marked strips and fired lasers differ in more than their colour.

#### Scenario: Running around the boss
- **WHEN** the middle strip is marked toward Ana and she runs a quarter circle around the boss
- **THEN** the lasers are fired where the strips were marked

#### Scenario: Behind a pillar
- **WHEN** a strip points at a player who stands behind a pillar wider than the strip
- **THEN** the strip ends at the pillar, and the player isn't hit

### Requirement: Wave boss
A wave boss SHALL move, touch and take hits like the boss, but attack only with blast waves. Two seconds after it wakes, and every 5 seconds from then on, it stops and visibly charges for 1 second. Then a ring spreads from it in all directions at 160 units per second until it has passed every corner of the room. It costs a player it touches a life. A turret it touches loses 5 health. Other enemies aren't affected.

#### Scenario: In the open
- **WHEN** the ring reaches a player with 2 lives, and there is no wall between them and the place where it began
- **THEN** they have 1 life left

#### Scenario: Walking through it
- **WHEN** a player walks toward the boss through the ring
- **THEN** they lose a life

#### Scenario: Running away
- **WHEN** a player leaves through a teleport before the ring reaches them
- **THEN** nothing happens to them

### Requirement: Cover from a blast wave
A blast wave SHALL NOT hurt a player when a wall or a closed door crosses the straight line from the place where the ring began to the centre of their character. The ring is drawn only where it would hurt, so the safe areas behind walls can be seen.

#### Scenario: Behind a wall
- **WHEN** a player stands behind a wall, seen from where the ring began, until it has passed
- **THEN** they lose no life, and the ring isn't drawn over them

#### Scenario: The boss moves on
- **WHEN** the boss has walked 100 units since the ring began
- **THEN** a player is safe behind a wall seen from where the ring began, not from where the boss is now

#### Scenario: Leaving cover too early
- **WHEN** the player steps out from behind the wall while the ring is just passing
- **THEN** they lose a life

### Requirement: End of an attack
When a laser or wave boss is defeated, or no living player is left in its room, its strips, lasers and rings SHALL be gone at once and hurt nobody. When it wakes again, its first attack comes 2 seconds later.

#### Scenario: Last hit during a wave
- **WHEN** a player defeats the wave boss while a ring is spreading toward them
- **THEN** the ring disappears and they lose no life

#### Scenario: Coming back
- **WHEN** the only player leaves the room while strips are marked, and returns a minute later
- **THEN** there are no strips, and the boss waits at its place

### Requirement: Called enemies
A room's designer SHALL be able to place chasers and shooters that aren't there at first. When their room's boss, of any kind, has half its health or less for the first time, or is defeated, a mark shows each of their places for 1 second. Then they stand there, awake. This happens once in an adventure. Until they appear they can't be hit or touched. A door that opens when the room is cleared stays closed until they are defeated too.

#### Scenario: Half its health
- **WHEN** a boss with 60 health and two called chasers has been hit 30 times
- **THEN** two marks appear, and 1 second later a chaser runs from each of them at the players

#### Scenario: Only once
- **WHEN** the players defeat the called enemies, leave the room and return
- **THEN** they aren't called again

#### Scenario: Defeated at once
- **WHEN** a boss goes from more than half its health to 0 with a single hit
- **THEN** the called enemies still appear

### Requirement: A life for everyone
When a laser or wave boss is defeated, every living player of the adventure SHALL get 1 extra life at once, in whatever room they are, and see that they did. Lives above 2 are kept until they are lost. Dead players get none. The other kind of boss gives none.

#### Scenario: Two rooms
- **WHEN** Ana, with 1 life, defeats the laser boss while Ben, with 2 lives, is in the hall
- **THEN** Ana has 2 lives and Ben has 3

#### Scenario: Dead teammate
- **WHEN** Ben is dead when the boss is defeated, and is brought back later
- **THEN** he has 2 lives

### Requirement: What a boss leaves behind
Items can be set to appear when their room's boss is defeated. Until then they SHALL NOT be shown, described or picked up, and from then on they lie at their places like any other item.

#### Scenario: The key
- **WHEN** the last hit defeats a boss that guards a key
- **THEN** the key lies at its place for everyone, and the first player there takes it

#### Scenario: Too early
- **WHEN** a player stands at the key's place while the boss is alive
- **THEN** they see nothing there and get nothing; if they still stand there when the boss is defeated, they get the key
