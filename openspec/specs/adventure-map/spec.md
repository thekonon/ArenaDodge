# adventure-map Specification

## Purpose

Defines the map of an adventure: how exploring fills it, what it shows and leaves out, how a group shares it, and how players open, move and zoom it.

## Requirements

### Requirement: Opening the map
M or the touch Map button SHALL open the map during an adventure, and M or Esc close it. While it is open, a solo adventure stands still. In a group only the player's own character stands still, and the others play on. P closes it and opens the menu. It doesn't open over the menu, the inventory or a shop's window. A dead player can open it too.

#### Scenario: Solo stands still
- **WHEN** a solo player has the map open for 10 seconds
- **THEN** the time has not gone up, and no enemy has moved

#### Scenario: Group plays on
- **WHEN** Ana opens the map in a group
- **THEN** her character stands still, and Ben's mark moves on her map as he walks

#### Scenario: Closing
- **WHEN** the map is open and the player presses M or Esc
- **THEN** it closes, and the adventure goes on

#### Scenario: Inventory open
- **WHEN** a player presses M while their inventory is open
- **THEN** the inventory stays, and no map opens

#### Scenario: Survival
- **WHEN** a player presses M in Survival's shop after a run
- **THEN** the "Choose map" popup opens as before

### Requirement: Exploring
A part of a room SHALL be explored once it has been in the view of a living player, to within 80 units. It then stays explored until the adventure starts again. What a player sees in one room never explores a part of another.

#### Scenario: Entering a large room
- **WHEN** a player enters a room of 2 × 2 screens for the first time and stands in its top-left corner
- **THEN** about a quarter of the room is explored, at its top left

#### Scenario: Walking on
- **WHEN** they then walk to the right edge and back
- **THEN** the upper half of the room is explored, and stays so

#### Scenario: Small room
- **WHEN** a player enters a room of exactly one screen
- **THEN** all of it is explored at once

#### Scenario: Playing again
- **WHEN** an adventure is lost or completed and started again
- **THEN** only what is in view at the start point is explored

### Requirement: What the map shows
The map SHALL show the explored parts of rooms, true to scale and in the colours of their themes: floor, walls, closed doors, cracked walls, teleports, portals, volcanoes, shops, items on the ground, and the exit once it is there. An opened door or blown up wall is gone from it. Each room with an explored part has its name on it. Coins and enemies are not shown.

#### Scenario: Opened door
- **WHEN** a door that is on the map is opened
- **THEN** the map shows a way through there

#### Scenario: Exit
- **WHEN** the throne room is explored and its boss is not yet defeated
- **THEN** no exit is on the map

#### Scenario: Shop
- **WHEN** a player has seen the shop at the crossroads
- **THEN** it can be recognised on the map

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

### Requirement: Where rooms are on the map
Each room SHALL have a fixed place on the map that doesn't change while exploring: further right the more teleports it is from the start, and never over another room. A line joins two connected teleports once both are explored. Portals count for neither: no line leads from them, and they bring no room closer.

#### Scenario: Back and forth
- **WHEN** a player goes through a teleport from the start room to the crossroads
- **THEN** the crossroads appear to the right of the start room, with a line between the two teleports

#### Scenario: Another world
- **WHEN** the designer adds a room to the world
- **THEN** it has a place on the map without the designer doing anything for it

#### Scenario: Portal yard
- **WHEN** a player has reached the Throne Room and looks at the map
- **THEN** it is as far right as it would be without the portal, and no line leads there from the starting area

### Requirement: Players on the map
The map SHALL show where you and your teammates are, each in their colour, with your own mark standing out. A dead player's mark shows that they are dead. In a group, each teammate's mark has their name.

#### Scenario: Finding Ben
- **WHEN** Ben is in the Grasslands and Ana opens the map at the crossroads
- **THEN** she sees his mark with his name in that room

#### Scenario: Dead teammate
- **WHEN** Ben has died
- **THEN** the map shows where his body is, and that he is dead

### Requirement: A group shares its map
In a group, what any member explores SHALL be on everyone's map, and stay there when that member leaves. A player who joins later has it too. The server decides what is explored.

#### Scenario: Splitting up
- **WHEN** Ana explores the Laser Kingdom while Ben explores the Blast Kingdom
- **THEN** both have both on their maps

#### Scenario: Late friend
- **WHEN** Cy joins after Ana and Ben have explored 5 rooms, and opens the map
- **THEN** all 5 are on it

#### Scenario: Everyone left
- **WHEN** the last player leaves and Ben joins 2 minutes later
- **THEN** the map starts anew with the adventure

### Requirement: Moving and zooming the map
The map SHALL open with your own position in its middle, large enough to recognise the room you are in. Dragging with the mouse or a finger moves it, and the mouse wheel or its + and − buttons zoom, between all that is explored fitting in the window and a single room filling it. It can't be moved so far that nothing explored is left in view.

#### Scenario: Everything at once
- **WHEN** all 19 rooms are explored and the player zooms out all the way
- **THEN** all rooms are in the window

#### Scenario: On a phone
- **WHEN** a player taps Map on a phone, drags with one finger and taps +
- **THEN** the map moves and gets larger, and the room names can be read

#### Scenario: Opened again
- **WHEN** a player moves the map, closes it and opens it again
- **THEN** it shows their own position in the middle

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

### Requirement: Ways to a boss on the map
The map SHALL show a teleport or portal that leads to an arena whose boss isn't defeated yet in orange with a "!", whether or not somebody has been there. Once the boss is defeated it is shown like the others.

#### Scenario: Not defeated
- **WHEN** a player has seen the portal to the Observatory, whose boss isn't defeated
- **THEN** it is on the map in orange with a "!"

#### Scenario: Defeated
- **WHEN** the laser boss is defeated
- **THEN** its portal is violet on the map, without "!"
