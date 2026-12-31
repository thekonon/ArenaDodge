# Spec Delta

## MODIFIED Requirements

### Requirement: Objects in a room
Rooms SHALL be made of objects on object layers, told apart by their class: `wall`, `door` and `cracked-wall` (rectangles), `start`, `teleport`, `exit`, `item`, `enemy`, `shop` and `sign` (points, or shapes whose centre counts). Objects of another class or none, or a rotated or non-rectangular wall, are mistakes. Tile and image layers are allowed but not shown in the game. Objects on hidden layers count too.

#### Scenario: A wall
- **WHEN** a `wall` rectangle is drawn at (400, 200), 300 wide and 20 high
- **THEN** the game has a wall exactly there

#### Scenario: Misspelled class
- **WHEN** an object has the class "tleport"
- **THEN** it is reported with its room, its position and the classes that exist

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

### Requirement: Sample world and guide
The game SHALL come with the world described in `adventure-kingdoms`: 19 connected rooms, each at least one screen, that pass the check. It has at least one item and enemy of every kind, 6 fight rooms, 4 shops, a door with a key, one for a cleared room, and a cracked wall. The three kingdom bosses have 1000 health each, the main boss 20000. A guide in the `world` folder explains step by step how to make, connect and check a room in Tiled, with all of these.

#### Scenario: Following the guide
- **WHEN** the user follows the guide to add a twentieth room connected to the sample world
- **THEN** the check says the world is fine and has 20 rooms, and the new room can be visited in the game

#### Scenario: Writing a letter
- **WHEN** the user follows the guide to add a letter with their own text
- **THEN** they can pick it up and read that text in the game

#### Scenario: Adding an enemy
- **WHEN** the user follows the guide to add a shooter that takes 2 hits
- **THEN** it waits at that place in the game, and 2 hits defeat it

#### Scenario: One boss left out
- **WHEN** players have defeated two of the three kingdom bosses
- **THEN** a locked door that needs the third one's key is between them and the main boss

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

### Requirement: Enemies in a room
An object of class `enemy` SHALL have the property `kind`: `chaser`, `shooter`, `sentry`, `bomber`, `runner`, `boss`, `laser-boss`, `wave-boss`, `charge-boss` or `main-boss`. The whole number `hits` is how many hits it takes (see the table in the guide). A room has at most one boss of any kind, and one with a wave or main boss needs a wall. Anything else is a mistake, reported with its room and position. A world has at most 400 enemies, of which 150 are there from the start.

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

### Requirement: Things that appear during a boss fight
An enemy that isn't a boss, with the property `appears` = `boss-half` SHALL be called by its room's boss, and an item with `appears` = `boss-defeated` lies there once that boss is defeated, as described in `adventure-bosses`. Without the property they are there from the start. Any other value, a boss with this property, or a room without a boss is a mistake, reported with its room and position.

#### Scenario: Called chaser
- **WHEN** a room has a boss and a chaser with `appears` = `boss-half`
- **THEN** the chaser isn't there until the boss has half its health

#### Scenario: Mixed up
- **WHEN** a key has `appears` = `boss-half`
- **THEN** it is reported with the value that an item can have

#### Scenario: No boss
- **WHEN** a key has `appears` = `boss-defeated` in a room without a boss
- **THEN** the mistake is reported

### Requirement: Arenas in a room file
A room with an arena's boss (`laser-boss`, `wave-boss`, `charge-boss` or `main-boss`) SHALL have at least one teleport that leads to another room, and not the start. It may have the exit, which then appears when the boss is defeated. For the check, players can leave it only if they can reach its boss. Anything else is a mistake, reported with its room.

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

## ADDED Requirements

### Requirement: Signs in a room file
An object of class `sign` SHALL have the property `text`, 1 to 200 characters. Drawn as a rectangle, its text is as wide as that; as a point, 300 units. The property `size` = `large` makes it a heading, and `color` gives it a colour. In the text, `{move}`, `{aim}`, `{shoot}`, `{bag}`, `{shop}`, `{menu}`, `{dynamite}` and `{turret}` stand for that control on the player's device. No text, too long a text, other words in braces, or a place outside the room is a mistake, reported like others.

#### Scenario: A sign
- **WHEN** a room has a `sign` with `text` = "Move: {move}"
- **THEN** a player with a keyboard reads "Move: WASD or arrows" there

#### Scenario: Misspelled control
- **WHEN** a sign has the text "Press {bagg}"
- **THEN** it is reported with the names that exist

#### Scenario: Next to a wall
- **WHEN** a sign is 5 units from a wall, and a teleport lies on it
- **THEN** the check says the world is fine

### Requirement: Theme and practice room
A room SHALL be able to have the map property `theme`: `laser`, `blast` or `grass`, and the map property `practice`, true or false. A practice room needs at least one enemy, none with `wave`, and has no boss. Anything else is a mistake, reported with its room.

#### Scenario: Unknown theme
- **WHEN** a room has `theme` = "ice"
- **THEN** it is reported with the themes that exist

#### Scenario: Boss in a practice room
- **WHEN** a room with `practice` = true has a wave boss
- **THEN** the mistake is reported
