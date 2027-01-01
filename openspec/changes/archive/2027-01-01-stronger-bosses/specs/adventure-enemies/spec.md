## MODIFIED Requirements

### Requirement: Enemies stay in their room
An enemy SHALL never leave its room, use a teleport or open a door, and walls and closed doors stop it. While it can't get to any player or turret by walking at most 1500 units, or 4000 in an arena on Medium and Hard, it stands still. Enemy shots end at walls, closed doors and the room's edges, and never reach another room.

#### Scenario: Through a teleport
- **WHEN** a chased player goes through a teleport
- **THEN** no enemy follows them

#### Scenario: Shot at the edge
- **WHEN** a shooter's shot reaches the edge of the room
- **THEN** it is gone and never appears in another room

#### Scenario: Far corner of an arena
- **WHEN** a player on Medium stands in a corner of an arena, with a way of 2000 units to its boss and a chaser
- **THEN** both come closer, and on Easy both stand still
