## MODIFIED Requirements

### Requirement: Cover from a blast wave
A blast wave SHALL NOT hurt a player when a wall or a closed door crosses the straight line from the place where the ring began to the centre of their character, or when that part of the ring has been deflected (see `adventure-weapons`). The ring is drawn only where it would hurt, so the safe areas behind walls and deflecting players can be seen.

#### Scenario: Behind a wall
- **WHEN** a player stands behind a wall, seen from where the ring began, until it has passed
- **THEN** they lose no life, and the ring isn't drawn over them

#### Scenario: The boss moves on
- **WHEN** the boss has walked 100 units since the ring began
- **THEN** a player is safe behind a wall seen from where the ring began, not from where the boss is now

#### Scenario: Leaving cover too early
- **WHEN** the player steps out from behind the wall while the ring is just passing
- **THEN** they lose a life

#### Scenario: Deflected
- **WHEN** a player stands in the gap of a ring that a teammate has deflected, with no wall near them
- **THEN** they lose no life, and the ring isn't drawn over them
