# Spec Delta

## ADDED Requirements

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
- **WHEN** Ben dies with a key in an explored part of a room
- **THEN** the key is on everyone's map where he died

#### Scenario: Guarded by a boss
- **WHEN** a player has explored an arena and its boss is alive
- **THEN** the map doesn't show the key that the boss guards, and shows it once the boss is defeated

#### Scenario: All 19 rooms
- **WHEN** everything is explored, nothing is taken, and the player zooms out all the way
- **THEN** the pictures are still visible, and players, room names and teleports can be made out

### Requirement: Names of items on the map
Pointing at an item's picture with the mouse, or tapping it, SHALL show its name next to it, a key or letter with its own name. Only the nearest picture within reach is named, with all items that lie at exactly the same place. It goes when the mouse moves away, when another place is tapped, when the item is taken or when the map closes. Dragging the map with a finger shows no name. The help line of the map says how to see names.

#### Scenario: Two keys
- **WHEN** a player points at one of two keys on the map with the mouse
- **THEN** they see which one it is, such as "Copper key"

#### Scenario: All in one place
- **WHEN** Ben died with the Laser key and dynamite, and Ana points at the place on her map
- **THEN** she sees both names

#### Scenario: On a phone
- **WHEN** a player taps a picture with a finger that doesn't hit it exactly
- **THEN** its name appears, and stays until they tap elsewhere

#### Scenario: Dragging
- **WHEN** a player puts a finger on a picture and drags the map
- **THEN** the map moves, and no name appears

#### Scenario: At the edge
- **WHEN** a player points at a picture at the edge of the map's window
- **THEN** the whole name can be read

## MODIFIED Requirements

### Requirement: What the map shows
The map SHALL show the explored parts of rooms, true to scale and in the colours of their themes: floor, walls, closed doors, cracked walls, teleports, shops, items on the ground, and the exit once it is there. An opened door or blown up wall is gone from it. Each room with an explored part has its name on it. Coins and enemies are not shown.

#### Scenario: Opened door
- **WHEN** a door that is on the map is opened
- **THEN** the map shows a way through there

#### Scenario: Exit
- **WHEN** the throne room is explored and its boss is not yet defeated
- **THEN** no exit is on the map

#### Scenario: Shop
- **WHEN** a player has seen the shop at the crossroads
- **THEN** it can be recognised on the map
