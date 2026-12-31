# Spec Delta

## ADDED Requirements

### Requirement: Waves in a room file
A chaser or shooter SHALL be able to have the whole-number property `wave`, from 1 to 5: the wave it comes with. A room where an enemy has it is a fight room. All its enemies need it, its waves are numbered from 1 without gaps, and it has no boss, no shop, neither the start nor the exit, and at least one teleport that leads to another room. For the check, players can leave it only if they can reach all its enemies. Anything else is a mistake, reported with its room.

#### Scenario: Two waves
- **WHEN** a room has 6 enemies with `wave` = 1 and 8 with `wave` = 2
- **THEN** it is a fight room with 2 waves in the game

#### Scenario: Forgotten
- **WHEN** one of a fight room's enemies has no `wave`
- **THEN** it is reported with its room and position

#### Scenario: A gap
- **WHEN** a room has enemies of waves 1 and 3 only
- **THEN** it is reported that wave 2 has no enemies

#### Scenario: Boss in a fight room
- **WHEN** a room has a boss and a chaser with `wave` = 1
- **THEN** the mistake is reported

#### Scenario: Enemy nobody can reach
- **WHEN** an enemy of a wave stands behind a door whose key can only be reached by leaving that room
- **THEN** it is reported that the key and the enemy can't be reached

### Requirement: Shops in a room file
An object of class `shop` SHALL be a point where a shop stands. It is at least 80 units from every wall, door, cracked wall and room edge, 100 from every teleport, the start and the exit, and 200 from every enemy. It is not in an arena or a fight room, and players have to be able to reach it. Anything else is a mistake, reported with its room and position. A world can have several shops, or none.

#### Scenario: A shop
- **WHEN** a room has a `shop` in a free place
- **THEN** players find a shop there in the game

#### Scenario: Next to a boss
- **WHEN** a shop is in the room of a laser boss
- **THEN** the mistake is reported

#### Scenario: Walled in
- **WHEN** nobody can get to a shop from the start
- **THEN** it is reported that the shop can't be reached

### Requirement: Heavy rounds in a room file
An `item` SHALL be able to have the kind `heavy-rounds`, but only with `appears` = `boss-defeated`, so that only bosses give them.

#### Scenario: Left by a boss
- **WHEN** a room with a boss has an item of the kind `heavy-rounds` with `appears` = `boss-defeated`
- **THEN** they lie there once the boss is defeated

#### Scenario: Lying around
- **WHEN** an item of the kind `heavy-rounds` has no `appears`
- **THEN** it is reported that only bosses can leave them

## MODIFIED Requirements

### Requirement: Objects in a room
Rooms SHALL be made of objects on object layers, told apart by their class: `wall`, `door` and `cracked-wall` (rectangles), `start`, `teleport`, `exit`, `item`, `enemy` and `shop` (points, or shapes whose centre counts). Objects of another class or none, or a rotated or non-rectangular wall, are mistakes. Tile and image layers are allowed but not shown in the game. Objects on hidden layers count too.

#### Scenario: A wall
- **WHEN** a `wall` rectangle is drawn at (400, 200), 300 wide and 20 high
- **THEN** the game has a wall exactly there

#### Scenario: Misspelled class
- **WHEN** an object has the class "tleport"
- **THEN** it is reported with its room, its position and the classes that exist

### Requirement: The world can be completed
The check SHALL report every room, teleport, item, enemy, shop and exit that a player can't reach from the start by walking, teleporting, opening doors with keys they can reach, blowing up cracked walls with dynamite they can reach, and defeating enemies they can reach. An item that appears when a boss is defeated can only be reached if that boss can. The check takes the character's size into account.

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
- **THEN** it says the world is fine and has 9 rooms

### Requirement: Items in a room
An object of class `item` SHALL have the property `kind`: `speed`, `attack-speed`, `key`, `dynamite`, `turret`, `letter`, `heart`, `piercing`, `shield` or `heavy-rounds`. A key needs a name, and a letter the property `text` with 1 to 1000 characters. A letter without a name is called "Letter". Names have at most 24 characters. Anything else is a mistake, reported with its room and position. A world has at most 200 items.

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

### Requirement: Sample world and guide
The game SHALL come with a world of 9 connected rooms, each larger than one screen, that passes the check. It has at least one item and enemy of every kind, 3 fight rooms, 2 shops, a door with a key, one for a cleared room, and a cracked wall. The laser and wave boss, with 1000 health each, have arenas of their own, in any order. Both must be defeated to reach the exit. A guide in the `world` folder explains step by step how to make, connect and check a room in Tiled, with all of these.

#### Scenario: Following the guide
- **WHEN** the user follows the guide to add a tenth room connected to the sample world
- **THEN** the check says the world is fine and has 10 rooms, and the new room can be visited in the game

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
- **THEN** all of them work that way in the game, and players can't leave before the boss is defeated

#### Scenario: The way to the bosses
- **WHEN** a player goes from the start to either boss arena by the shortest way
- **THEN** they have to win 2 fight rooms, and pass both shops

#### Scenario: Enough coins
- **WHEN** a solo player takes the coins of all enemies on the way to the arenas, without touching any
- **THEN** they have at least 100 coins at the first shop, and at the second one at least 540 together with what they have spent, enough for all levels

#### Scenario: Building a fight room
- **WHEN** the user follows the guide to add a room with two waves of enemies and a shop next to its way out in another room
- **THEN** both waves come in the game, the teleports open after the second, and things can be bought in the shop
