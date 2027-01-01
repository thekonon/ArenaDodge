## MODIFIED Requirements

### Requirement: Enemies in a room
An object of class `enemy` SHALL have the property `kind`: `chaser`, `shooter`, `sentry`, `bomber`, `runner`, `snowball`, `guard`, `mage`, `boss`, `laser-boss`, `wave-boss`, `charge-boss`, `main-boss` or `frost-king`. The whole number `hits` is how many hits it takes (see the guide). A room has at most one boss, and one with a wave or main boss needs a wall. Anything else is a mistake, reported with its place. A world has at most 400 enemies, of which 150 are there from the start.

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
- **WHEN** a world has 160 enemies that neither come in waves nor are called by a boss
- **THEN** it is reported that only 150 can be there from the start

### Requirement: Arenas in a room file
A room with an arena's boss (`laser-boss`, `wave-boss`, `charge-boss`, `main-boss` or `frost-king`) SHALL have at least one teleport that leads to another room, and not the start. It may have the exit, which then appears when the boss is defeated. For the check, players can leave it only if they can reach its boss. Anything else is a mistake, reported with its room.

#### Scenario: No way out
- **WHEN** the teleports in a laser boss's room only receive players
- **THEN** it is reported that players couldn't leave after the fight

#### Scenario: Exit in an arena
- **WHEN** a main boss's room has the exit, and players can reach the boss and the exit
- **THEN** the check says the world is fine

#### Scenario: Boss behind a door
- **WHEN** a laser boss stands behind a door in its room, and the key can only be reached by leaving that room
- **THEN** it is reported that the key and the boss can't be reached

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

### Requirement: Ground in a room file
An object of class `ground` SHALL have the property `kind`: `snow`, `ice` or `thin-ice`. It lies inside the room, and no two that are there from the start overlap; they may touch. Width and height of `thin-ice` are multiples of 80, and it is at least 20 units from every teleport and 80 from the start, the exit and a shop. Walls, signs, items and enemies may be on it. For the check, all ground can be walked on. Anything else is a mistake, reported with its room and position.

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
- **WHEN** a `ground` has the kind "lava"
- **THEN** it is reported with the kinds that exist

#### Scenario: Teleport on breaking ice
- **WHEN** a teleport lies on `thin-ice`
- **THEN** the mistake is reported

### Requirement: Sample world and guide
The game SHALL come with the world described in `adventure-kingdoms`: 25 connected rooms, each at least one screen, that pass the check. It has at least one item and enemy of every kind, 8 fight rooms, 5 shops, a door with a key, one for a cleared room, and a cracked wall, and every kind of ground. The three kingdom bosses have 1000 health each, the main boss and the Frost King 20000. A guide in the `world` folder explains step by step how to make and check such rooms in Tiled.

#### Scenario: Following the guide
- **WHEN** the user follows the guide to add one more room connected to the sample world
- **THEN** the check says the world is fine and has 26 rooms, and the new room can be visited in the game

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
