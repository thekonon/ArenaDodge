# adventure-rooms Specification

## Purpose

Defines how the rooms of the adventure world are drawn in the Tiled map editor, what a room file may contain, and how mistakes in the world are found and reported.

## Requirements

### Requirement: One Tiled file per room
Every `.tmj` file in the `world` folder SHALL be one room, saved by Tiled as a normal orthogonal map of a fixed size. The file name without its ending is the room's id: lowercase letters, digits and dashes. The room's size is the map's size in tiles times the tile size, one tile pixel being one unit. It is at least one screen (960 × 640) and at most 10 × 10 screens.

#### Scenario: Adding a room
- **WHEN** the user saves a map of 48 × 32 tiles of 40 × 40 pixels as `world/cellar.tmj` and the game is built
- **THEN** the world has a room "cellar" of 1920 × 1280 units

#### Scenario: Too small
- **WHEN** a room is 800 × 600 units
- **THEN** it is reported as a mistake

### Requirement: Room name
A room SHALL be called by its map property `title` (1 to 20 characters) on the screen, or by its id when it has none.

#### Scenario: Title
- **WHEN** `cellar.tmj` has the property `title` with the value "The Cellar"
- **THEN** players in it see "The Cellar"

#### Scenario: No title
- **WHEN** it has no `title`
- **THEN** players in it see "cellar"

### Requirement: Objects in a room
Rooms SHALL be made of objects on object layers, told apart by their class: `wall` (a rectangle), `start`, `teleport` and `exit` (points, or shapes whose centre counts). Objects of another class or none, or a rotated or non-rectangular wall, are mistakes. Tile and image layers are allowed but not shown in the game. Objects on hidden layers count too.

#### Scenario: A wall
- **WHEN** a `wall` rectangle is drawn at (400, 200), 300 wide and 20 high
- **THEN** the game has a wall exactly there

#### Scenario: Misspelled class
- **WHEN** an object has the class "tleport"
- **THEN** it is reported with its room, its position and the classes that exist

### Requirement: Connecting teleports
A teleport SHALL have a name that is unique in its room. Its property `to` names its destination as `room/teleport`, such as `cellar/T1`. A teleport without `to` only receives players. A teleport may lead to one in the same room. For a way there and back, each of the two teleports names the other.

#### Scenario: Both ways
- **WHEN** T1 in `hall` has `to` = `cellar/T1`, and T1 in `cellar` has `to` = `hall/T1`
- **THEN** players can go through in both directions

#### Scenario: One way
- **WHEN** only T1 in `hall` has a `to`
- **THEN** players can go from `hall` to `cellar`, and T1 in `cellar` does nothing

#### Scenario: Leads nowhere
- **WHEN** a teleport's `to` names a room or teleport that doesn't exist
- **THEN** it is reported with its room, its name and what it tried to reach

### Requirement: One start and one exit
The whole world SHALL have exactly one `start` and exactly one `exit`, in any rooms.

#### Scenario: Two exits
- **WHEN** two rooms each have an `exit`
- **THEN** the mistake is reported and names both rooms

#### Scenario: No start
- **WHEN** no room has a `start`
- **THEN** the mistake is reported

### Requirement: Room to stand
Starts, teleports and exits SHALL be placed so that a character fits: at least 20 units from every wall and room edge for a teleport, and 80 for the start and the exit. Two teleports, or a teleport and the start or exit, are at least 100 units apart, so nobody arrives on one and touches another.

#### Scenario: Teleport in a wall
- **WHEN** a teleport is placed inside a wall
- **THEN** it is reported with its room and name

### Requirement: The world can be completed
The check SHALL report every room, teleport and exit that a player can't reach by walking and teleporting from the start, taking the character's size into account.

#### Scenario: Exit behind a wall
- **WHEN** the exit is walled off from every way in
- **THEN** it is reported that the exit can't be reached

#### Scenario: Forgotten room
- **WHEN** no teleport leads to the room "attic"
- **THEN** it is reported that "attic" can't be reached

#### Scenario: Gap too narrow
- **WHEN** the only way to the exit is a gap of 20 units between two walls
- **THEN** it is reported that the exit can't be reached

### Requirement: Checking the world
`npm run check:world` SHALL check the whole world within a few seconds, and either say that it is fine, with its number of rooms, or list every mistake in one go, each with its room and in plain words. It fails when there are mistakes, and so does the normal test run.

#### Scenario: Several mistakes
- **WHEN** one room file can't be read and another has a teleport that leads nowhere
- **THEN** both are listed

#### Scenario: All fine
- **WHEN** the sample world is checked
- **THEN** it says the world is fine and has 3 rooms

### Requirement: A broken world does not break the game
When the world has mistakes, the game SHALL still start and Survival works as usual. Choosing Adventure in the lobby shows that the world has mistakes and lists the first ones, and no adventure can be started, created or joined.

#### Scenario: Broken world
- **WHEN** the game runs with a world that has no exit, and the player selects Adventure
- **THEN** the lobby shows the mistake, Play solo and Create group are disabled, and after selecting Survival they work

### Requirement: Seeing changes while designing
While `npm run dev` runs, saving a room in Tiled SHALL reload the page with the changed world. The built game contains the world as it was when it was built.

#### Scenario: Moving a wall
- **WHEN** the user moves a wall in Tiled and saves while `npm run dev` runs
- **THEN** the page reloads, and a new solo adventure has the wall in its new place

### Requirement: Sample world and guide
The game SHALL come with a world of 3 connected rooms, each larger than one screen, that passes the check. A guide in the `world` folder explains step by step how to make a room in Tiled, connect it and check it.

#### Scenario: Following the guide
- **WHEN** the user follows the guide to add a fourth room connected to the sample world
- **THEN** the check says the world is fine and has 4 rooms, and the new room can be visited in the game
