## MODIFIED Requirements

### Requirement: Items in a room
An object of class `item` SHALL have the property `kind`: `speed`, `attack-speed`, `key`, `dynamite`, `turret`, `letter`, `heart`, `piercing`, `shield`, `heavy-rounds`, `laser-bot`, `blast-wave`, `ring-cannon`, `dash`, `ricochet` or `frost-rounds`. A key needs a name, and a letter the property `text` with 1 to 1000 characters. A letter without a name is called "Letter". Names have at most 24 characters. Anything else is a mistake, reported with its place. A world has at most 200 items.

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

### Requirement: Enemies in a room
An object of class `enemy` SHALL have the property `kind`: `chaser`, `shooter`, `sentry`, `bomber`, `runner`, `snowball`, `guard`, `mage`, `boss`, `laser-boss`, `wave-boss`, `charge-boss` or `main-boss`. The whole number `hits` is how many hits it takes (see the guide). A room has at most one boss of any kind, and one with a wave or main boss needs a wall. Anything else is a mistake, reported with its place. A world has at most 400 enemies, of which 150 are there from the start.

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
- **THEN** allowed are 1 to 4 for enemies that aren't bosses (1 without it), 1 to 500 for a `boss` (50), 1 to 5000 for a laser, wave or charge boss (1000), and 1 to 50000 for a main boss (20000)

#### Scenario: Too many at once
- **WHEN** a world has 160 enemies that neither come in waves nor are called by a boss
- **THEN** it is reported that only 150 can be there from the start

### Requirement: Signs in a room file
An object of class `sign` SHALL have the property `text`, 1 to 200 characters. Drawn as a rectangle, its text is as wide as that; as a point, 300 units. The property `size` = `large` makes it a heading, and `color` gives it a colour. In the text, `{move}`, `{aim}`, `{shoot}`, `{bag}`, `{map}`, `{shop}`, `{menu}`, `{dynamite}`, `{turret}`, `{blast}` and `{dash}` stand for that control on the player's device. No text, a longer one, other words in braces, or a place outside the room is a mistake.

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

### Requirement: Sample world and guide
The game SHALL come with the world described in `adventure-kingdoms`: 24 connected rooms, each at least one screen, that pass the check. It has at least one item and enemy of every kind, 8 fight rooms, 5 shops, a door with a key, one for a cleared room, and a cracked wall, and every kind of ground. The three kingdom bosses have 1000 health each, the main boss 20000. A guide in the `world` folder explains step by step how to make, connect and check a room in Tiled, with all of these.

#### Scenario: Following the guide
- **WHEN** the user follows the guide to add one more room connected to the sample world
- **THEN** the check says the world is fine and has 25 rooms, and the new room can be visited in the game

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
