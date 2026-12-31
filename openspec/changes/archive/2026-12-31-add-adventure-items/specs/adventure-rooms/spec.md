# Spec Delta

## ADDED Requirements

### Requirement: Items in a room
An object of class `item` SHALL have the property `kind`: `speed`, `attack-speed`, `key`, `dynamite`, `turret` or `letter`. A key needs a name, and a letter the property `text` with 1 to 1000 characters. A letter without a name is called "Letter". Names have at most 24 characters. Anything else is a mistake, reported with its room and position. A world has at most 200 items.

#### Scenario: A letter
- **WHEN** an `item` has the kind `letter`, the name "Torn note" and a `text` of three lines
- **THEN** the letter in the game has that title and those three lines

#### Scenario: Unknown kind
- **WHEN** an `item` has the kind "sword"
- **THEN** it is reported with its room, its position and the kinds that exist

#### Scenario: Letter without text
- **WHEN** a letter has no `text`
- **THEN** the mistake is reported

### Requirement: Doors and cracked walls in a room
Objects of class `door` and `cracked-wall` SHALL be rectangles under the same rules as walls. A door's property `key` is the name of the key that opens it, which may lie in any room. Several doors may need the same key, and several keys may have the same name.

#### Scenario: A door
- **WHEN** a `door` has `key` = "Cellar key" and a key with that name lies in another room
- **THEN** that key opens the door

#### Scenario: No such key
- **WHEN** a door needs the key "Celar key" and no key has that name
- **THEN** it is reported with its room, its position and the name

#### Scenario: Nothing to blow it up
- **WHEN** the world has a cracked wall but no dynamite
- **THEN** the mistake is reported

## MODIFIED Requirements

### Requirement: Objects in a room
Rooms SHALL be made of objects on object layers, told apart by their class: `wall`, `door` and `cracked-wall` (rectangles), `start`, `teleport`, `exit` and `item` (points, or shapes whose centre counts). Objects of another class or none, or a rotated or non-rectangular wall, are mistakes. Tile and image layers are allowed but not shown in the game. Objects on hidden layers count too.

#### Scenario: A wall
- **WHEN** a `wall` rectangle is drawn at (400, 200), 300 wide and 20 high
- **THEN** the game has a wall exactly there

#### Scenario: Misspelled class
- **WHEN** an object has the class "tleport"
- **THEN** it is reported with its room, its position and the classes that exist

### Requirement: Room to stand
Starts, teleports, exits and items SHALL be placed so that a character fits: at least 20 units from every wall, door, cracked wall and room edge for a teleport or an item, and 80 for the start and the exit. Two teleports, or a teleport and the start or exit, are at least 100 units apart, so nobody arrives on one and touches another.

#### Scenario: Teleport in a wall
- **WHEN** a teleport is placed inside a wall
- **THEN** it is reported with its room and name

### Requirement: The world can be completed
The check SHALL report every room, teleport, item and exit that a player can't reach from the start by walking, teleporting, opening doors with keys they can reach, and blowing up cracked walls with dynamite they can reach. It takes the character's size into account.

#### Scenario: Exit behind a wall
- **WHEN** the exit is walled off from every way in
- **THEN** it is reported that the exit can't be reached

#### Scenario: Forgotten room
- **WHEN** no teleport leads to the room "attic"
- **THEN** it is reported that "attic" can't be reached

#### Scenario: Gap too narrow
- **WHEN** the only way to the exit is a gap of 20 units between two walls
- **THEN** it is reported that the exit can't be reached

#### Scenario: Key behind its own door
- **WHEN** the only "Cellar key" lies behind the door that needs it
- **THEN** it is reported that the key can't be reached

#### Scenario: Two steps
- **WHEN** the exit is behind a door, its key is behind a cracked wall, and dynamite lies near the start
- **THEN** the check says the world is fine

### Requirement: Sample world and guide
The game SHALL come with a world of 3 connected rooms, each larger than one screen, that passes the check. It has at least one item of every kind, a locked door and a cracked wall. A guide in the `world` folder explains step by step how to make a room in Tiled, connect it, put items, doors and cracked walls in it, write a letter, and check it.

#### Scenario: Following the guide
- **WHEN** the user follows the guide to add a fourth room connected to the sample world
- **THEN** the check says the world is fine and has 4 rooms, and the new room can be visited in the game

#### Scenario: Writing a letter
- **WHEN** the user follows the guide to add a letter with their own text
- **THEN** they can pick it up and read that text in the game
