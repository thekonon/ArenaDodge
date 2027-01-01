## ADDED Requirements

### Requirement: Puzzles in a room file
A `plate`, `target`, `block` or `spot` SHALL have the property `puzzle`, its name. Plates have `order`, from 1 without gaps; targets may have `seconds`, 2 to 20. Blocks and spots are 40 × 40 on the grid of 40, with at least as many blocks as spots, and none in a room with a boss or waves. A `gate` has a name and may have `open`; a `lever` has `gates`, names divided by commas. A puzzle has at least 2 plates, 1 target or 1 spot, may mix kinds, and needs a door. Anything else is a reported mistake.

#### Scenario: Missing number
- **WHEN** a puzzle has plates 1, 2 and 4
- **THEN** it is reported that plate 3 is missing

#### Scenario: No door
- **WHEN** a puzzle has three targets and no door with its name
- **THEN** the mistake is reported

#### Scenario: Unknown gate
- **WHEN** a lever has `gates` = "a, b", and the room has no gate `b`
- **THEN** it is reported with its place and the name

#### Scenario: Off the grid
- **WHEN** a block is drawn at (410, 200)
- **THEN** the mistake is reported

#### Scenario: Blocks in a fight
- **WHEN** a room has a block, and enemies that come in waves
- **THEN** the mistake is reported

#### Scenario: Mixed
- **WHEN** a puzzle has 2 blocks, 2 spots and 2 targets
- **THEN** its door opens when both spots are covered and then, or at that moment, both targets are lit

### Requirement: Puzzles that can be solved
The check SHALL report every plate, target, lever and material that players can't get to, or in the case of a target can't hit from a place they can get to; every block puzzle that one player can't solve, or that closes off a part of the room once solved; and every place between gates from which, with the levers in some setting, a player can't get back to a teleport. What lies behind a puzzle's door can be reached only if the puzzle can be solved. One too large to be tried out is reported.

#### Scenario: Block in a corner
- **WHEN** the only block of a puzzle lies in a corner
- **THEN** it is reported that the puzzle can't be solved

#### Scenario: Locked in
- **WHEN** a lever closes the only gate behind the player, and there is no lever inside
- **THEN** it is reported with the room and the gate

#### Scenario: Hidden target
- **WHEN** a target is walled in on all sides
- **THEN** it is reported that it can't be hit

#### Scenario: Key behind its puzzle
- **WHEN** a key lies in the vault of a puzzle whose plates are behind the door for that key
- **THEN** it is reported that neither can be reached

#### Scenario: Quick enough
- **WHEN** the sample world with all its puzzles is checked
- **THEN** the check takes less than 10 seconds

### Requirement: Craftsman in a room file
An object of class `craftsman` SHALL be a point that follows the rules for a shop, and keeps at least 120 units from one. A world with materials but no craftsman, or a craftsman but fewer materials than his cheapest item needs, is a mistake.

#### Scenario: In an arena
- **WHEN** a craftsman is in the room of a boss
- **THEN** the mistake is reported

#### Scenario: Steel for nothing
- **WHEN** a world has steel but no craftsman
- **THEN** the mistake is reported

## MODIFIED Requirements

### Requirement: Objects in a room
Rooms SHALL be made of objects on object layers, told apart by their class: `wall`, `door`, `cracked-wall`, `gate`, `block`, `spot` and `ground` (rectangles), `start`, `teleport`, `exit`, `item`, `enemy`, `shop`, `craftsman`, `plate`, `target`, `lever` and `sign` (points, or shapes whose centre counts). Objects of another class or none, or a rotated or non-rectangular one of these, are mistakes. Tile and image layers are allowed but not shown in the game. Objects on hidden layers count too.

#### Scenario: A wall
- **WHEN** a `wall` rectangle is drawn at (400, 200), 300 wide and 20 high
- **THEN** the game has a wall exactly there

#### Scenario: Misspelled class
- **WHEN** an object has the class "tleport"
- **THEN** it is reported with its room, its position and the classes that exist

### Requirement: Doors and cracked walls in a room
Objects of class `door` and `cracked-wall` SHALL be rectangles under the same rules as walls. A door's property `key` is the name of the key that opens it, which may lie in any room. Instead of `key` a door can have the property `opens` with the value `cleared`: it opens when the enemies in its room are defeated, or the property `puzzle`, the name of one in its room. A door with none or several of these is a mistake. Several doors may need the same key, and several keys may have the same name.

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

### Requirement: Enemies in a room
An object of class `enemy` SHALL have the property `kind`: `chaser`, `shooter`, `sentry`, `bomber`, `runner`, `snowball`, `guard`, `mage`, `boss`, `laser-boss`, `wave-boss`, `charge-boss`, `main-boss` or `frost-king`. The whole number `hits` is how many hits it takes (see the guide). A room has at most one boss, and one with a wave or main boss needs a wall. Anything else is a mistake, reported with its place. A world has at most 700, and a room 60 that wait from the start.

#### Scenario: A white chaser
- **WHEN** an `enemy` has the kind `chaser` and `hits` = 4
- **THEN** a white chaser waits there in the game

#### Scenario: Without hits
- **WHEN** a `boss` and, in another room, a `laser-boss` have no property `hits`
- **THEN** the boss has 50 health and the laser boss 1000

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

#### Scenario: Numbers of hits
- **WHEN** enemies have the lowest, the highest and no `hits`
- **THEN** allowed are 1 to 4 for enemies that aren't bosses (1 without it), 1 to 500 for a `boss` (50), 1 to 5000 for a laser, wave or charge boss (1000), and 1 to 50000 for a main boss (20000) or the Frost King (20000)

#### Scenario: Too many at once
- **WHEN** a room has 70 enemies that neither come in waves nor are called by a boss
- **THEN** it is reported that a room can have only 60 from the start

### Requirement: Items in a room
An object of class `item` SHALL have the property `kind`: `speed`, `attack-speed`, `key`, `dynamite`, `turret`, `letter`, `heart`, `piercing`, `shield`, `heavy-rounds`, `laser-bot`, `blast-wave`, `ring-cannon`, `dash`, `ricochet`, `frost-rounds`, `steel`, `crystal` or `feather`. A key needs a name, and a letter the property `text` with 1 to 1000 characters. Without a name it is called "Letter". Names have at most 24 characters. Anything else is a reported mistake. A world has at most 200 items.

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

#### Scenario: A weapon
- **WHEN** an `item` has the kind `laser-bot`
- **THEN** a laser bot lies there in the game, with or without a boss in the room

### Requirement: Theme and practice room
A room SHALL be able to have the map property `theme`: `laser`, `blast`, `grass`, `frost` or `fort`, and the map property `practice`, true or false. A practice room needs at least one enemy, none with `wave`, and has no boss. Anything else is a mistake, reported with its room.

#### Scenario: Unknown theme
- **WHEN** a room has `theme` = "ice"
- **THEN** it is reported with the themes that exist

#### Scenario: Boss in a practice room
- **WHEN** a room with `practice` = true has a wave boss
- **THEN** the mistake is reported

### Requirement: Checkpoint in a room file
A teleport SHALL be able to have the property `checkpoint`, true or false. In an arena, where the one with true leads to is where players continue after its boss; without any, it is the first one in the file that leads out. In any other room it is the checkpoint itself, reached by arriving on it. Two in one room, one in an arena that leads nowhere else, or one in a practice or fight room is a mistake, reported with its room and name.

#### Scenario: Marked
- **WHEN** an arena's T2 leads to `crossroads/T2` and has `checkpoint` = true
- **THEN** players who continue after that boss are at T2 in the crossroads

#### Scenario: Not marked
- **WHEN** an arena's only teleport that leads out goes to `hall/T3`
- **THEN** they continue at T3 in `hall`

#### Scenario: Two of them
- **WHEN** both teleports of an arena have `checkpoint` = true
- **THEN** the mistake is reported with the room and both names

#### Scenario: No arena
- **WHEN** a teleport in a room without an arena's boss has `checkpoint` = true
- **THEN** it is a checkpoint once a player arrives on it

#### Scenario: In a fight room
- **WHEN** a teleport in a fight room has `checkpoint` = true
- **THEN** the mistake is reported

### Requirement: Sample world and guide
The game SHALL come with the world described in `adventure-kingdoms`: 32 connected rooms, each at least one screen, that pass the check. It has at least one item and enemy of every kind, 10 fight rooms, 6 shops, a craftsman, every kind of puzzle, doors with a key and for a cleared room, a cracked wall, and every kind of ground. The three kingdom bosses have 1000 health each, the main boss and the Frost King 20000. A guide in the `world` folder explains how to make them in Tiled.

#### Scenario: Following the guide
- **WHEN** the user follows the guide to add one more room connected to the sample world
- **THEN** the check says the world is fine and has 33 rooms, and the new room can be visited in the game

#### Scenario: Writing a letter
- **WHEN** the user follows the guide to add a letter with their own text
- **THEN** they can pick it up and read that text in the game

#### Scenario: Adding an enemy
- **WHEN** the user follows the guide to add a shooter that takes 2 hits
- **THEN** it waits at that place in the game, and 2 hits defeat it

#### Scenario: One boss left out
- **WHEN** players have defeated two of the three kingdom bosses
- **THEN** the cell with the third one's weapon is locked, and the portal to the main boss works

#### Scenario: Building a boss room
- **WHEN** the user follows the guide to add a wave boss, a wall, a chaser that it calls and a key that it leaves
- **THEN** all of them work that way in the game, and players can't leave before the boss is defeated

#### Scenario: The way to the bosses
- **WHEN** a player goes from the start to any kingdom's arena by the shortest way
- **THEN** they have to win 2 fight rooms, and pass a shop at the crossroads and one in the kingdom's third level

#### Scenario: Enough coins
- **WHEN** a solo player takes the coins of all enemies on the way through two kingdoms, bosses included, without touching any
- **THEN** they had at least 300 coins at the shop of the first one, and at least 540 in all, enough for all levels

#### Scenario: Building a fight room
- **WHEN** the user follows the guide to add a room with two waves of enemies and a shop next to its way out in another room
- **THEN** both waves come in the game, the teleports open after the second, and things can be bought in the shop

#### Scenario: Making a sign and a theme
- **WHEN** the user follows the guide to give a room the theme `grass` and a sign with their own text
- **THEN** the room is greenish in the game, and the sign shows that text

#### Scenario: Laying ground
- **WHEN** the user follows the guide to add deep snow, sliding ice and breaking ice to a room
- **THEN** all three work there in the game

#### Scenario: Building puzzles
- **WHEN** the user follows the guide to add one puzzle of each kind with a door or gates, and a piece of steel
- **THEN** all of them can be solved in the game, and the steel can be used at the craftsman
