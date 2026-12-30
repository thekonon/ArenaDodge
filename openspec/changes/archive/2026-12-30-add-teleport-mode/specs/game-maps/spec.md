## MODIFIED Requirements

### Requirement: Runs are played on a map
Every run SHALL be played on a map, which sets the arena's size, its fixed walls, where players start, whether random wave walls appear, and how enemies and pickups are placed. Everything stays inside the map, and fixed walls block movement, shots and enemies exactly like other walls (see `arena-walls`). A run starts on the map chosen for the game and stays there, unless a group plays in teleport mode (see `teleport-mode`). In a group every member is on the same map.

#### Scenario: Divide for every run
- **WHEN** a solo or group run starts and nobody chose another map
- **THEN** it is played on the Divide map

#### Scenario: The chosen map
- **WHEN** a player selects Ruins in the lobby and chooses Play solo
- **THEN** the run is played on Ruins

#### Scenario: Fixed walls hold
- **WHEN** a player pushes into one of the map's walls
- **THEN** they stop at it and can slide along it, as at any wall
