## ADDED Requirements

### Requirement: Ground in a room file
An object of class `ground` SHALL have the property `kind`: `snow`, `ice` or `thin-ice`. It lies inside the room, and no two overlap; they may touch. Width and height of `thin-ice` are multiples of 80, and it is at least 20 units from every teleport and 80 from the start, the exit and a shop. Walls, signs, items and enemies may be on it. For the check, all ground can be walked on. Anything else is a mistake, reported with its room and position.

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

## MODIFIED Requirements

### Requirement: Objects in a room
Rooms SHALL be made of objects on object layers, told apart by their class: `wall`, `door`, `cracked-wall` and `ground` (rectangles), `start`, `teleport`, `exit`, `item`, `enemy`, `shop` and `sign` (points, or shapes whose centre counts). Objects of another class or none, or a rotated or non-rectangular one of these, are mistakes. Tile and image layers are allowed but not shown in the game. Objects on hidden layers count too.

#### Scenario: A wall
- **WHEN** a `wall` rectangle is drawn at (400, 200), 300 wide and 20 high
- **THEN** the game has a wall exactly there

#### Scenario: Misspelled class
- **WHEN** an object has the class "tleport"
- **THEN** it is reported with its room, its position and the classes that exist

### Requirement: Theme and practice room
A room SHALL be able to have the map property `theme`: `laser`, `blast`, `grass` or `frost`, and the map property `practice`, true or false. A practice room needs at least one enemy, none with `wave`, and has no boss. Anything else is a mistake, reported with its room.

#### Scenario: Unknown theme
- **WHEN** a room has `theme` = "ice"
- **THEN** it is reported with the themes that exist

#### Scenario: Boss in a practice room
- **WHEN** a room with `practice` = true has a wave boss
- **THEN** the mistake is reported

### Requirement: Sample world and guide
The game SHALL come with the world described in `adventure-kingdoms`: 20 connected rooms, each at least one screen, that pass the check. It has at least one item and enemy of every kind, 6 fight rooms, 4 shops, a door with a key, one for a cleared room, and a cracked wall, and every kind of ground. The three kingdom bosses have 1000 health each, the main boss 20000. A guide in the `world` folder explains step by step how to make, connect and check a room in Tiled, with all of these.

#### Scenario: Following the guide
- **WHEN** the user follows the guide to add one more room connected to the sample world
- **THEN** the check says the world is fine and has 21 rooms, and the new room can be visited in the game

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
