## MODIFIED Requirements

### Requirement: Skipping fights on Hard
On Hard the teleports of fight rooms and the doors that open when a room is cleared SHALL be open from the start, and look so. Enemies and waves come as on the other difficulties. Arenas stay closed until their boss is defeated, with any such door in them, and doors with a key need their key.

#### Scenario: Running through
- **WHEN** a player on Hard arrives in a fight room and walks onto the teleport at its other end during the first wave
- **THEN** it takes them to the next room

#### Scenario: Monster door
- **WHEN** a player on Hard enters a room with a door that opens when the room is cleared, and all enemies are alive
- **THEN** the door is already open

#### Scenario: Boss arena
- **WHEN** a player on Hard is in an arena whose boss is alive
- **THEN** its teleports are closed, and they see that the boss has to be defeated first

#### Scenario: The main boss
- **WHEN** a player on Hard has skipped every fight room but defeated no boss
- **THEN** the portal to the main boss works, and the three weapon cells are locked
