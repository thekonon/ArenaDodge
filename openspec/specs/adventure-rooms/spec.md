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
Rooms SHALL be made of objects on object layers, told apart by their class: `wall`, `door`, `cracked-wall`, `gate`, `block`, `spot` and `ground` (rectangles), `start`, `teleport`, `exit`, `item`, `enemy`, `shop`, `craftsman`, `plate`, `target`, `lever`, `volcano` and `sign` (points, or shapes whose centre counts). Objects of another class or none, or a rotated or non-rectangular one of these, are mistakes. Tile and image layers are allowed but not shown in the game. Hidden layers count too.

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
Starts, teleports, exits and items SHALL be placed so that a character fits: at least 20 units from every wall, door, cracked wall and room edge for a teleport or an item, and 80 for the start and the exit. Two teleports, or a teleport and the start or exit, are at least 100 units apart, so nobody arrives on one and touches another.

#### Scenario: Teleport in a wall
- **WHEN** a teleport is placed inside a wall
- **THEN** it is reported with its room and name

### Requirement: The world can be completed
The check SHALL report every room, teleport, item, enemy, shop and exit that a player can't reach from the start by walking, teleporting, opening doors with keys they can reach, blowing up cracked walls with dynamite they can reach, and defeating enemies they can reach. An item that appears when a boss is defeated can only be reached if that boss can, and so can an exit in its arena. The check takes the character's size into account.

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
- **THEN** it says the world is fine and has 19 rooms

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
The game SHALL come with the world described in `adventure-kingdoms`: 37 connected rooms, each at least one screen, that pass the check. It has at least one item and enemy of every kind, 12 fight rooms, 7 shops, 3 craftsmen, every kind of puzzle, doors with a key and for a cleared room, a cracked wall, and every kind of ground. The three kingdom bosses have 1000 health each, the main boss and the Frost King 20000, the Volcano King 25000. A guide in the `world` folder explains how to make them.

#### Scenario: Following the guide
- **WHEN** the user follows the guide to add one more room connected to the sample world
- **THEN** the check says the world is fine and has 38 rooms, and the new room can be visited in the game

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
- **THEN** they had at least 300 coins at the shop of the first one, and at least 540 in all, enough for 5 character levels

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

#### Scenario: Making a hot room
- **WHEN** the user follows the guide to make a hot room with water, lava, a volcano and a golem, and a portal to it
- **THEN** all of them work that way in the game

### Requirement: Items in a room
An object of class `item` SHALL have the property `kind`: `speed`, `attack-speed`, `key`, `dynamite`, `turret`, `letter`, `heart`, `piercing`, `shield`, `heavy-rounds`, `laser-bot`, `blast-wave`, `ring-cannon`, `dash`, `ricochet`, `frost-rounds`, `steel`, `crystal`, `feather`, `hide`, `iron`, `gem`, or one of the next requirement. A key needs a name, a letter a `text` of 1 to 1000 characters. Names: at most 24 characters. Anything else is a mistake. At most 200 items.

#### Scenario: A letter
- **WHEN** an `item` has the kind `letter`, the name "Torn note" and a `text` of three lines
- **THEN** the letter in the game has that title and those three lines

#### Scenario: Unknown kind
- **WHEN** an `item` has the kind "axe"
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

#### Scenario: Letter without a name
- **WHEN** a letter has no name
- **THEN** it is called "Letter" in the game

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
An object of class `enemy` SHALL have the property `kind`: `chaser`, `shooter`, `sentry`, `bomber`, `runner`, `snowball`, `guard`, `mage`, `boss`, `laser-boss`, `wave-boss`, `charge-boss`, `main-boss`, `frost-king`, `hound`, `spitter`, `golem` or `volcano-king`. The whole number `hits` is how many hits it takes (see the guide). A room has at most one boss, and one with a wave or main boss needs a wall. Anything else is a mistake. A world has at most 700, and a room 60 that wait from the start.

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
- **THEN** allowed are 1 to 4 for enemies that aren't bosses (1 without it), 1 to 1000 for a hound (120), spitter (200) or golem (400), 1 to 500 for a `boss` (50), 1 to 5000 for a laser, wave or charge boss (1000), and 1 to 50000 for a main boss, the Frost King (20000 each) or the Volcano King (25000)

#### Scenario: Too many at once
- **WHEN** a room has 70 enemies that neither come in waves nor are called by a boss
- **THEN** it is reported that a room can have only 60 from the start

### Requirement: Room for enemies
An enemy SHALL be placed at least 20 units, and a boss at least 50, from every wall, door, cracked wall and room edge, and at least 200 from every teleport and the start, so that nobody arrives next to one.

#### Scenario: Next to a teleport
- **WHEN** a chaser is placed 120 units from a teleport
- **THEN** it is reported with its room, its position and the teleport's name

#### Scenario: Boss at a wall
- **WHEN** a boss is placed 30 units from a wall
- **THEN** the mistake is reported

### Requirement: Things that appear during a boss fight
An enemy that isn't a boss, with the property `appears` = `boss-half` SHALL be called by its room's boss, ground with it appears then (see `adventure-ground`) and may cover other ground, and an item with `appears` = `boss-defeated` lies there once that boss is defeated, as described in `adventure-bosses`. Without the property they are there from the start. Any other value, a boss with this property, or a room without a boss is a mistake, reported with its room and position.

#### Scenario: Called chaser
- **WHEN** a room has a boss and a chaser with `appears` = `boss-half`
- **THEN** the chaser isn't there until the boss has half its health

#### Scenario: Mixed up
- **WHEN** a key has `appears` = `boss-half`
- **THEN** it is reported with the value that an item can have

#### Scenario: No boss
- **WHEN** a key has `appears` = `boss-defeated` in a room without a boss
- **THEN** the mistake is reported

#### Scenario: Ground
- **WHEN** `thin-ice` with `appears` = `boss-half` lies over snow in a room with a boss
- **THEN** the check says the world is fine

### Requirement: Arenas in a room file
A room with an arena's boss (`laser-boss`, `wave-boss`, `charge-boss`, `main-boss`, `frost-king` or `volcano-king`) SHALL have at least one teleport that leads to another room, and not the start. It may have the exit, which then appears when the boss is defeated. For the check, players can leave it only if they can reach its boss. Anything else is a mistake, reported with its room.

#### Scenario: No way out
- **WHEN** the teleports in a laser boss's room only receive players
- **THEN** it is reported that players couldn't leave after the fight

#### Scenario: Exit in an arena
- **WHEN** a main boss's room has the exit, and players can reach the boss and the exit
- **THEN** the check says the world is fine

#### Scenario: Boss behind a door
- **WHEN** a laser boss stands behind a door in its room, and the key can only be reached by leaving that room
- **THEN** it is reported that the key and the boss can't be reached

### Requirement: Waves in a room file
An enemy that isn't a boss SHALL be able to have the whole-number property `wave`, from 1 to 5: the wave it comes with. A room where an enemy has it is a fight room. All its enemies need it, its waves are numbered from 1 without gaps, and it has no boss, no shop, neither the start nor the exit, and at least one teleport that leads to another room. For the check, players can leave it only if they can reach all its enemies. Anything else is a mistake, reported with its room.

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

### Requirement: Signs in a room file
An object of class `sign` SHALL have the property `text`, 1 to 200 characters. Drawn as a rectangle, its text is as wide as that; as a point, 300 units. The property `size` = `large` makes it a heading, and `color` gives it a colour. In the text, `{move}`, `{aim}`, `{shoot}`, `{bag}`, `{map}`, `{shop}`, `{menu}`, `{dynamite}`, `{turret}`, `{blast}`, `{dash}`, `{skill}` and `{read}` stand for the player's controls. No or longer text, other words in braces or a place outside the room is a mistake.

#### Scenario: A sign
- **WHEN** a room has a `sign` with `text` = "Move: {move}"
- **THEN** a player with a keyboard reads "Move: WASD or arrows" there

#### Scenario: Misspelled control
- **WHEN** a sign has the text "Press {bagg}"
- **THEN** it is reported with the names that exist

#### Scenario: Next to a wall
- **WHEN** a sign is 5 units from a wall, and a teleport lies on it
- **THEN** the check says the world is fine

#### Scenario: The map's key
- **WHEN** a sign has the text "Map: {map}"
- **THEN** a player with a keyboard reads "Map: M", and one on a phone "Map: Map button"

#### Scenario: The blast wave's key
- **WHEN** a sign has the text "Blast wave: {blast}"
- **THEN** a player with a keyboard reads "Blast wave: 2", and one on a phone "Blast wave: Blast button"

#### Scenario: The dash's key
- **WHEN** a sign has the text "Dash: {dash}"
- **THEN** a player with a keyboard reads "Dash: Q", and one on a phone "Dash: Dash button"

#### Scenario: The skill's key
- **WHEN** a sign has the text "Skill: {skill}"
- **THEN** a player with a keyboard reads "Skill: F", and one on a phone "Skill: Skill button"

### Requirement: Theme and practice room
A room SHALL be able to have the map property `theme`: `laser`, `blast`, `grass`, `frost`, `fort` or `lava`, and the map property `practice`, true or false. A practice room needs at least one enemy, none with `wave`, and has no boss. Anything else is a mistake, reported with its room.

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

### Requirement: Ground in a room file
An object of class `ground` SHALL have the property `kind`: `snow`, `ice`, `thin-ice`, `lava` or `water`. It lies inside the room, and no two that are there from the start overlap; they may touch. Width and height of `thin-ice` are multiples of 80, and it is at least 20 units from every teleport and 80 from the start, the exit and a shop. Walls, signs, items and enemies may be on it. For the check, all ground can be walked on. Anything else is a mistake, reported with its room and position.

#### Scenario: Snow
- **WHEN** a `ground` rectangle with `kind` = `snow` is drawn at (400, 200), 300 wide and 200 high
- **THEN** there is deep snow exactly there

#### Scenario: Plates
- **WHEN** `thin-ice` is 240 wide and 160 high
- **THEN** it has 6 plates

#### Scenario: Wrong size
- **WHEN** `thin-ice` is 250 wide
- **THEN** it is reported with its room, its position and that 80 is the size of a plate

#### Scenario: Overlap
- **WHEN** snow and ice overlap by 10 units
- **THEN** it is reported with both positions

#### Scenario: Unknown kind
- **WHEN** a `ground` has the kind "mud"
- **THEN** it is reported with the kinds that exist

#### Scenario: Teleport on breaking ice
- **WHEN** a teleport lies on `thin-ice`
- **THEN** the mistake is reported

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
An object of class `craftsman` SHALL be a point that follows the rules for a shop, and keeps at least 120 units from one. A world with materials but no craftsman, or a craftsman but fewer materials than his cheapest item needs, is a mistake. With the property `role` = `hunter`, `mage` or `warrior` it is the crafter of that class. The same holds for hide and iron and crafters. Two of them keep 120 units from each other.

#### Scenario: A crafter
- **WHEN** a `craftsman` has the `role` `mage`
- **THEN** the Mages' crafter stands there in the game

#### Scenario: Unknown role
- **WHEN** a `craftsman` has the `role` "smith"
- **THEN** it is reported with the roles that exist

#### Scenario: In an arena
- **WHEN** a craftsman is in the room of a boss
- **THEN** the mistake is reported

#### Scenario: Steel for nothing
- **WHEN** a world has steel but no craftsman
- **THEN** the mistake is reported

### Requirement: Hot rooms, portals and volcanoes in a room file
A room SHALL be hot if its map property `hot` is true. An object of class `volcano` is a point at least 80 units from walls, edges, teleports, shops, craftsmen, the start and the exit, and only in a hot room. A teleport whose property `opens` is `visited` is a portal; it needs a `to` in another room. For the check, a portal is no way to a room: each has to be reached without one. Anything else is a mistake.

#### Scenario: Cold volcano
- **WHEN** a volcano is in a room that isn't hot
- **THEN** the mistake is reported

#### Scenario: Only a portal
- **WHEN** the only way into a room is a portal
- **THEN** it is reported that no way leads into it

#### Scenario: Other value
- **WHEN** a teleport has `opens` = "cleared"
- **THEN** it is reported that only "visited" is possible

### Requirement: A fair hot room
The check SHALL report a hot room without any water, and a teleport, shop, craftsman, start or exit that lies on lava. Lava and water follow the rules for snow: they lie inside the room, and may touch but not overlap. Lava in a room that isn't hot is a mistake too.

#### Scenario: No water
- **WHEN** a hot room has lava but no water
- **THEN** it is reported that players could not cool down

#### Scenario: Arriving on lava
- **WHEN** a teleport lies on lava
- **THEN** the mistake is reported

### Requirement: Weapons and gear in a room file
An `item` SHALL also have the kinds `shotgun`, `sniper-rifle`, `storm-staff`, `fire-staff`, `sword`, `spear`, `google-blaster`, `leather-boots`, `leather-cap`, `shoulder-pads` and `leather-vest`. The sample world has each of them at least once, and the guide explains them. The first weapon of a class and what the craftsman makes can't lie in a room.

#### Scenario: A spear
- **WHEN** an `item` has the kind `spear`
- **THEN** a Spear lies there in the game, which Warriors can take

#### Scenario: A first weapon
- **WHEN** an `item` has the kind `pistol`
- **THEN** it is reported as an unknown kind
