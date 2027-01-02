# Spec Delta

## MODIFIED Requirements

### Requirement: Items on the map
The map SHALL show each item that lies on the ground in an explored part of a room, at its place and with the picture of its kind. That is what lies there now, whoever saw the place and however long ago: an item that is taken is gone from every map, and one that is left behind, returns or appears there is added. One that a boss guards isn't shown before it is defeated.

#### Scenario: Left for later
- **WHEN** a player sees a heart in a room, leaves it, and opens the map three rooms further on
- **THEN** the heart is on the map at its place

#### Scenario: Not seen yet
- **WHEN** a player has explored only the left half of a room, and a turret lies in its right half
- **THEN** the map doesn't show the turret

#### Scenario: Taken by a teammate
- **WHEN** Ben picks up the heart while Ana has the map open
- **THEN** it disappears from her map

#### Scenario: Left behind
- **WHEN** Ben dies with a key and a heart in an explored part of a room
- **THEN** the heart is on everyone's map where he died, and the key isn't

#### Scenario: Guarded by a boss
- **WHEN** a player has explored an arena and its boss is alive
- **THEN** the map doesn't show the key that the boss guards, and shows it once the boss is defeated

#### Scenario: All 19 rooms
- **WHEN** everything is explored, nothing is taken, and the player zooms out all the way
- **THEN** the pictures are still visible, and players, room names and teleports can be made out
