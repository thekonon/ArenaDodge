# Spec Delta

## ADDED Requirements

### Requirement: Ways to a boss on the map
The map SHALL show a teleport or portal that leads to an arena whose boss isn't defeated yet in orange with a "!", whether or not somebody has been there. Once the boss is defeated it is shown like the others.

#### Scenario: Not defeated
- **WHEN** a player has seen the portal to the Observatory, whose boss isn't defeated
- **THEN** it is on the map in orange with a "!"

#### Scenario: Defeated
- **WHEN** the laser boss is defeated
- **THEN** its portal is violet on the map, without "!"

## MODIFIED Requirements

### Requirement: The unexplored is missing
What is not explored SHALL NOT be on the map, neither its walls nor what is in it, and nothing says how large a room is beyond its explored parts. A room that nobody has entered is not shown, and neither is its name. A seen teleport that leads to such a room is marked as leading somewhere unknown, or to a boss.

#### Scenario: Half a room
- **WHEN** only the left half of a room is explored
- **THEN** the map shows nothing of its right half, where a wall crossing the middle ends as well

#### Scenario: Portal not yet used
- **WHEN** a player has seen the portal to the Laser Kingdom but nobody has gone through it
- **THEN** the portal is on the map with a "!", as a boss waits there, without a line or the name of the room behind it

#### Scenario: Teleport not yet used
- **WHEN** a player has seen the teleport from the starting area to the crossroads but nobody has gone through it
- **THEN** it is on the map with a "?"
