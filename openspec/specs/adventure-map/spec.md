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
The map SHALL show the explored parts of rooms, true to scale and in the colours of their themes: floor, walls, closed doors, cracked walls, teleports, shops, and the exit once it is there. An opened door or blown up wall is gone from it. Each room with an explored part has its name on it. Items and enemies are not shown.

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
What is not explored SHALL NOT be on the map, neither its walls nor what is in it, and nothing says how large a room is beyond its explored parts. A room that nobody has entered is not shown, and neither is its name. A seen teleport that leads to such a room is marked as leading somewhere unknown.

#### Scenario: Half a room
- **WHEN** only the left half of a room is explored
- **THEN** the map shows nothing of its right half, where a wall crossing the middle ends as well

#### Scenario: Portal not yet used
- **WHEN** a player has seen the portal to the Laser Kingdom but nobody has gone through it
- **THEN** the portal is on the map with a "?", without a line or the name of the room behind it

### Requirement: Where rooms are on the map
Each room SHALL have a fixed place on the map that doesn't change while exploring: further right the more teleports it is from the start, and never over another room. A line joins two connected teleports once both are explored.

#### Scenario: Back and forth
- **WHEN** a player goes through a teleport from the start room to the crossroads
- **THEN** the crossroads appear to the right of the start room, with a line between the two teleports

#### Scenario: Another world
- **WHEN** the designer adds a room to the world
- **THEN** it has a place on the map without the designer doing anything for it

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
