## ADDED Requirements

### Requirement: Checkpoint in a room file
A teleport in an arena that leads to another room SHALL be able to have the property `checkpoint`, true or false. Where the one with true leads to is where players continue after that arena's boss. Without any, it is the first teleport in the file that leads out. Two in one room, one that leads nowhere else, or one outside of an arena is a mistake, reported with its room and name.

#### Scenario: Marked
- **WHEN** an arena's T2 leads to `crossroads/T2` and has `checkpoint` = true
- **THEN** players who continue after that boss are at T2 in the crossroads

#### Scenario: Not marked
- **WHEN** an arena's only teleport that leads out goes to `hall/T3`
- **THEN** they continue at T3 in `hall`

#### Scenario: Two of them
- **WHEN** both teleports of an arena have `checkpoint` = true
- **THEN** the mistake is reported with the room and both names

#### Scenario: No arena
- **WHEN** a teleport in a room without an arena's boss has `checkpoint` = true
- **THEN** the mistake is reported
