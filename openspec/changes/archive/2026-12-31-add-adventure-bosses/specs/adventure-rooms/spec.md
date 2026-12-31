# Spec Delta

## ADDED Requirements

### Requirement: Things that appear during a boss fight
A chaser or shooter with the property `appears` = `boss-half` SHALL be called by its room's boss, and an item with `appears` = `boss-defeated` lies there once that boss is defeated, as described in `adventure-bosses`. Without the property they are there from the start. Any other value, a boss with this property, or a room without a boss is a mistake, reported with its room and position.

#### Scenario: Called chaser
- **WHEN** a room has a boss and a chaser with `appears` = `boss-half`
- **THEN** the chaser isn't there until the boss has half its health

#### Scenario: Mixed up
- **WHEN** a key has `appears` = `boss-half`
- **THEN** it is reported with the value that an item can have

#### Scenario: No boss
- **WHEN** a key has `appears` = `boss-defeated` in a room without a boss
- **THEN** the mistake is reported

## MODIFIED Requirements

### Requirement: Enemies in a room
An object of class `enemy` SHALL have the property `kind`: `chaser`, `shooter`, `boss`, `laser-boss` or `wave-boss`. The whole-number property `hits` says how many hits it takes: 1 to 4 for a chaser or shooter, 1 without it; 1 to 500 for a boss of any kind, 50 without it. A room has at most one boss of any kind, and one with a wave boss needs at least one wall. Anything else is a mistake, reported with its room and position. A world has at most 150 enemies.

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
- **WHEN** one room has a boss and a laser boss
- **THEN** the mistake is reported and names the room and both positions

#### Scenario: A boss in every room
- **WHEN** three rooms each have a boss
- **THEN** the check says the world is fine

#### Scenario: Nowhere to hide
- **WHEN** a room without any wall has a wave boss
- **THEN** it is reported that players need walls to hide behind

### Requirement: Items in a room
An object of class `item` SHALL have the property `kind`: `speed`, `attack-speed`, `key`, `dynamite`, `turret`, `letter`, `heart`, `piercing` or `shield`. A key needs a name, and a letter the property `text` with 1 to 1000 characters. A letter without a name is called "Letter". Names have at most 24 characters. Anything else is a mistake, reported with its room and position. A world has at most 200 items.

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

### Requirement: The world can be completed
The check SHALL report every room, teleport, item, enemy and exit that a player can't reach from the start by walking, teleporting, opening doors with keys they can reach, blowing up cracked walls with dynamite they can reach, and defeating enemies they can reach. An item that appears when a boss is defeated can only be reached if that boss can. The check takes the character's size into account.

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

#### Scenario: Key of a boss nobody can reach
- **WHEN** a key appears when its room's boss is defeated, and that boss stands behind the door that needs this key
- **THEN** it is reported that the key can't be reached

### Requirement: Checking the world
`npm run check:world` SHALL check the whole world within a few seconds, and either say that it is fine, with its number of rooms, or list every mistake in one go, each with its room and in plain words. It fails when there are mistakes, and so does the normal test run.

#### Scenario: Several mistakes
- **WHEN** one room file can't be read and another has a teleport that leads nowhere
- **THEN** both are listed

#### Scenario: All fine
- **WHEN** the sample world is checked
- **THEN** it says the world is fine and has 5 rooms

### Requirement: Sample world and guide
The game SHALL come with a world of 5 connected rooms, each larger than one screen, that passes the check. It has at least one item and one enemy of every kind, a door with a key, a door for a cleared room and a cracked wall. The laser boss and the wave boss each have a room of their own, can be fought in any order, and both must be defeated to reach the exit. A guide in the `world` folder explains step by step how to make, connect and check a room in Tiled, with all of these in it.

#### Scenario: Following the guide
- **WHEN** the user follows the guide to add a sixth room connected to the sample world
- **THEN** the check says the world is fine and has 6 rooms, and the new room can be visited in the game

#### Scenario: Writing a letter
- **WHEN** the user follows the guide to add a letter with their own text
- **THEN** they can pick it up and read that text in the game

#### Scenario: Adding an enemy
- **WHEN** the user follows the guide to add a shooter that takes 2 hits
- **THEN** it waits at that place in the game, and 2 hits defeat it

#### Scenario: One boss left out
- **WHEN** players have defeated the laser boss but not the wave boss
- **THEN** a locked door that needs the wave boss's key is between them and the exit

#### Scenario: Building a boss room
- **WHEN** the user follows the guide to add a wave boss, a wall, a chaser that it calls and a key that it leaves
- **THEN** all of them work that way in the game
