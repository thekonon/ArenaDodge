# Spec Delta

## MODIFIED Requirements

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
