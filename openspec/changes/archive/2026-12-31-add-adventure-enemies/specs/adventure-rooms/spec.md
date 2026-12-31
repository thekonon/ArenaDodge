# Spec Delta

## ADDED Requirements

### Requirement: Enemies in a room
An object of class `enemy` SHALL have the property `kind`: `chaser`, `shooter` or `boss`. The whole-number property `hits` says how many hits it takes: 1 to 4 for a chaser or shooter, 1 without it; 1 to 500 for a boss, 50 without it. Anything else is a mistake, reported with its room and position. A world has at most 150 enemies and at most one boss.

#### Scenario: A white chaser
- **WHEN** an `enemy` has the kind `chaser` and `hits` = 4
- **THEN** a white chaser waits there in the game

#### Scenario: Without hits
- **WHEN** a `boss` has no property `hits`
- **THEN** it has 50 health

#### Scenario: Too many hits
- **WHEN** a shooter has `hits` = 9
- **THEN** it is reported with its room, its position and the numbers that are allowed

#### Scenario: Two bosses
- **WHEN** two rooms each have a boss
- **THEN** the mistake is reported and names both rooms

### Requirement: Room for enemies
An enemy SHALL be placed at least 20 units, and a boss at least 50, from every wall, door, cracked wall and room edge, and at least 200 from every teleport and the start, so that nobody arrives next to one.

#### Scenario: Next to a teleport
- **WHEN** a chaser is placed 120 units from a teleport
- **THEN** it is reported with its room, its position and the teleport's name

#### Scenario: Boss at a wall
- **WHEN** a boss is placed 30 units from a wall
- **THEN** the mistake is reported

## MODIFIED Requirements

### Requirement: Objects in a room
Rooms SHALL be made of objects on object layers, told apart by their class: `wall`, `door` and `cracked-wall` (rectangles), `start`, `teleport`, `exit`, `item` and `enemy` (points, or shapes whose centre counts). Objects of another class or none, or a rotated or non-rectangular wall, are mistakes. Tile and image layers are allowed but not shown in the game. Objects on hidden layers count too.

#### Scenario: A wall
- **WHEN** a `wall` rectangle is drawn at (400, 200), 300 wide and 20 high
- **THEN** the game has a wall exactly there

#### Scenario: Misspelled class
- **WHEN** an object has the class "tleport"
- **THEN** it is reported with its room, its position and the classes that exist

### Requirement: The world can be completed
The check SHALL report every room, teleport, item, enemy and exit that a player can't reach from the start by walking, teleporting, opening doors with keys they can reach, blowing up cracked walls with dynamite they can reach, and defeating enemies they can reach. It takes the character's size into account.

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

#### Scenario: Enemy behind the door it opens
- **WHEN** a door opens when its room is cleared, and one of the room's enemies can only be reached through that door
- **THEN** it is reported that this enemy can't be reached

#### Scenario: Cleared room
- **WHEN** the exit is behind a door that opens when its room is cleared, and all enemies there can be reached
- **THEN** the check says the world is fine

### Requirement: Items in a room
An object of class `item` SHALL have the property `kind`: `speed`, `attack-speed`, `key`, `dynamite`, `turret`, `letter` or `heart`. A key needs a name, and a letter the property `text` with 1 to 1000 characters. A letter without a name is called "Letter". Names have at most 24 characters. Anything else is a mistake, reported with its room and position. A world has at most 200 items.

#### Scenario: A letter
- **WHEN** an `item` has the kind `letter`, the name "Torn note" and a `text` of three lines
- **THEN** the letter in the game has that title and those three lines

#### Scenario: Unknown kind
- **WHEN** an `item` has the kind "sword"
- **THEN** it is reported with its room, its position and the kinds that exist

#### Scenario: Letter without text
- **WHEN** a letter has no `text`
- **THEN** the mistake is reported

#### Scenario: A heart
- **WHEN** an `item` has the kind `heart`
- **THEN** a heart lies there in the game

### Requirement: Doors and cracked walls in a room
Objects of class `door` and `cracked-wall` SHALL be rectangles under the same rules as walls. A door's property `key` is the name of the key that opens it, which may lie in any room. Instead of `key` a door can have the property `opens` with the value `cleared`: it opens when the enemies in its room are defeated. A door with both or neither is a mistake. Several doors may need the same key, and several keys may have the same name.

#### Scenario: A door
- **WHEN** a `door` has `key` = "Cellar key" and a key with that name lies in another room
- **THEN** that key opens the door

#### Scenario: No such key
- **WHEN** a door needs the key "Celar key" and no key has that name
- **THEN** it is reported with its room, its position and the name

#### Scenario: Nothing to blow it up
- **WHEN** the world has a cracked wall but no dynamite
- **THEN** the mistake is reported

#### Scenario: Nobody to defeat
- **WHEN** a door has `opens` = `cleared`, and its room has no enemies
- **THEN** it is reported with its room and position

#### Scenario: Both ways to open
- **WHEN** a door has both `key` and `opens`
- **THEN** the mistake is reported

### Requirement: Sample world and guide
The game SHALL come with a world of 3 connected rooms, each larger than one screen, that passes the check. It has at least one item of every kind, one enemy of every kind, a door with a key, a door for a cleared room and a cracked wall. A guide in the `world` folder explains step by step how to make a room in Tiled, connect it, put items, enemies, doors and cracked walls in it, write a letter, and check it.

#### Scenario: Following the guide
- **WHEN** the user follows the guide to add a fourth room connected to the sample world
- **THEN** the check says the world is fine and has 4 rooms, and the new room can be visited in the game

#### Scenario: Writing a letter
- **WHEN** the user follows the guide to add a letter with their own text
- **THEN** they can pick it up and read that text in the game

#### Scenario: Adding an enemy
- **WHEN** the user follows the guide to add a shooter that takes 2 hits
- **THEN** it waits at that place in the game, and 2 hits defeat it
