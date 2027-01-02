# adventure-kingdoms Specification

## Purpose

Defines the world that comes with the game: a starting area that explains how to play, an optional combat guide, a crossroads with a shop, three kingdoms whose bosses each leave the key to a weapon, and the main boss, who can be fought at any time.

## Requirements

### Requirement: Starting area
The adventure SHALL begin on the left half of a room of two screens without enemies. Signs on its floor say which controls there are (moving, aiming, shooting, skill, bag, map, shop, letters, menu), what the goal is, and how teleports work. All of them can be read from the start point, on a desktop and a phone, and nothing covers them. A teleport on the right of that half leads to the crossroads and back, and one at the bottom to the combat guide and back. The portal yard is on the right half.

#### Scenario: Reading the controls
- **WHEN** a player starts an adventure and doesn't move
- **THEN** they can read all signs, and the controls named are those of their device

#### Scenario: Skipping the guide
- **WHEN** a player walks straight to the teleport to the crossroads
- **THEN** they are at the crossroads, without having been in the combat guide

### Requirement: Combat guide
The combat guide SHALL be a practice room (see `adventure-enemies`) that shows the basic enemies one after another: red chasers, chasers that take more hits, and shooters. A sign before each says what it does and how to beat it. Signs also explain lives, coins, and that fight rooms and arenas close. It can be left at any time, and visited again.

#### Scenario: Being hit
- **WHEN** a new player is touched by three chasers in the combat guide
- **THEN** they still have 2 lives

#### Scenario: Leaving early
- **WHEN** a player walks back to the teleport while all enemies there are alive
- **THEN** it takes them to the starting area

### Requirement: Crossroads
The crossroads SHALL have no enemies. There are a shop at the top left, the portals to the Laser kingdom, the Blast kingdom and the Grasslands along the bottom, the portal to the main boss at the top right, and next to it the three weapon cells. A letter says which portal leads where and what each key opens. The kingdoms can be visited in any order, and left again to play in another one.

#### Scenario: Free choice
- **WHEN** a player arrives at the crossroads for the first time
- **THEN** all three kingdom portals work

#### Scenario: Split up
- **WHEN** Ana goes to the Grasslands and Ben to the Blast kingdom
- **THEN** both play there at the same time

### Requirement: Kingdoms
Each kingdom SHALL have 4 levels one after another and then the arena of its boss. Levels 1 and 3 are for exploring, 2 and 4 are fight rooms, and level 3 also has a shop. The kingdom has its own floor and wall colours, and its own enemy from level 1 on, next to chasers and shooters: sentries in the Laser kingdom, bombers in the Blast kingdom, runners in the Grasslands. The letter in level 1 explains that enemy.

#### Scenario: The way to a boss
- **WHEN** a player goes from the crossroads to a kingdom's boss by the shortest way
- **THEN** they pass its 4 levels and, on Easy and Medium, win both of its fight rooms; on Hard they may walk through those

#### Scenario: Different kingdoms
- **WHEN** screenshots of the three kingdoms' first levels lie side by side
- **THEN** each has other colours, and players, enemies, shots and marks can be seen clearly in all of them

#### Scenario: Back for another kingdom
- **WHEN** a kingdom's boss is defeated
- **THEN** a teleport in its arena leads straight to the crossroads

### Requirement: The end of the adventure
The Volcano King SHALL wait in the Volcano's Heart, an arena behind the Caldera that also has the exit. The exit appears when he is defeated (see `adventure-mode`). Defeating the main boss opens the way into the frozen kingdom, and defeating the Frost King the way into the volcano kingdom. Teleports lead back from all three arenas after the fight, so that dead teammates elsewhere can still be brought back.

#### Scenario: Finishing
- **WHEN** the Volcano King is defeated and everyone alive walks onto the exit
- **THEN** the adventure is complete

#### Scenario: A teammate died earlier
- **WHEN** Ben is dead in the Grasslands when Ana defeats the Volcano King
- **THEN** she can go there with a heart, bring him back, and finish with him

#### Scenario: After the main boss
- **WHEN** the main boss is defeated
- **THEN** there is no exit in the Throne Room, and the letter there says that the way goes on through the ice

### Requirement: A fair way for one player
A player alone SHALL be able to complete the adventure in any order of the kingdoms with what they find, earn and buy in it. Before the shop in level 3 of any kingdom, the enemies on the way there leave at least 300 coins on Easy, and 150 on Medium and Hard. A dead player's teammates find at least one heart in each kingdom.

#### Scenario: Any kingdom first
- **WHEN** a solo player takes the coins of all enemies in levels 1 and 2 and before the shop in level 3 of the kingdom they chose first
- **THEN** they have at least 300 coins at that shop on Easy, and at least 150 on Medium and Hard

#### Scenario: Length of the boss fights
- **WHEN** on Medium a player who hits with half of their shots defeats the four bosses one after another
- **THEN** none of the fights takes less than 30 seconds, as measured in at least 10 tries per boss; only the laser boss as the second or third one may now and then take about a second less

### Requirement: Weapon cells
The crossroads SHALL have three cells, each with a locked door and one weapon (see `adventure-weapons`). The Laser key opens the one with the laser bot, the Blast key the one with the blast wave, and the Grass key the one with the ring cannon. Each of the three kingdom bosses leaves one of the keys. Players can see the weapons through the doors from outside. A sign at each cell, in the colour of its kingdom, names the weapon. The cells can be opened in any order.

#### Scenario: One key
- **WHEN** a player with only the Blast key walks up to all three doors
- **THEN** the cell with the blast wave opens, and at the other two they see which key is missing

#### Scenario: Straight after the boss
- **WHEN** a player defeats the laser boss, takes its key and goes through the teleport in its arena
- **THEN** they are at the crossroads, can open the cell, and have the laser bot for the next kingdom

#### Scenario: Shared keys
- **WHEN** Ana opens a cell with her key and walks on without the weapon
- **THEN** Ben can walk in and take it

### Requirement: The way to the main boss
The portal to the main boss SHALL work from the start of the adventure, without any key, and lead to the first level of the Old Fortress. The letter at the crossroads says that the main boss is behind the fortress and far stronger than the others, that nobody gets out of his arena until he is defeated, and that the three weapons and what the fortress hides help.

#### Scenario: At once
- **WHEN** a player goes to that portal without having visited a kingdom
- **THEN** it takes them into the fortress, and behind it they can fight the main boss, whose arena closes as every arena does

#### Scenario: Two weapons
- **WHEN** a player has defeated two kingdom bosses and defeats the main boss
- **THEN** the way into the frozen kingdom opens, and the adventure can be completed without the third kingdom

### Requirement: Ice Trial
A second teleport at the end of the combat guide SHALL lead to the Ice Trial and back, a practice room in the colours of frost. It shows deep snow, sliding ice and breaking ice one after another, each with a sign that says what it does, and then a few chasers on ground of all three kinds. A sign in the combat guide names it. Nobody has to go there.

#### Scenario: Trying it
- **WHEN** a player walks through the Ice Trial and is touched twice
- **THEN** they have lost no life, and have been on all three kinds of ground

#### Scenario: Skipping it
- **WHEN** a player goes from the starting area to the crossroads
- **THEN** they have seen neither the combat guide nor the Ice Trial

### Requirement: The way into the frozen kingdom
The Throne Room SHALL have a teleport to the frozen kingdom and back. Like every one in an arena it is closed until the boss there is defeated. The letter there names it. Players who continue after the main boss begin in the first frozen room. Next to the teleport lies Dash once the boss is defeated.

#### Scenario: Before
- **WHEN** a player arrives in the Throne Room for the first time
- **THEN** the teleport is closed, and there is no Dash

#### Scenario: After
- **WHEN** the main boss is defeated
- **THEN** players can take Dash, and go to the Ice Gate and back

#### Scenario: Continuing there
- **WHEN** everyone dies in the Frost Keep and the group continues
- **THEN** they are in the Ice Gate

### Requirement: Frozen kingdom
The frozen kingdom SHALL have 4 rooms in the colours of frost, one after another: the Ice Gate with sliding ice and snowballs, the Frozen Lake, a fight room with breaking ice and ice guards, the Crystal Cave with deep snow, frost mages, a shop and a heart, and the Frost Keep, a fight room with all of these. A letter explains each enemy where it first appears. Ricochet lies in the Frozen Lake and Frost rounds in the Crystal Cave.

#### Scenario: One thing at a time
- **WHEN** a player enters the Ice Gate for the first time
- **THEN** the floor around them is the usual one, and no enemy is on the ice nearest to them

#### Scenario: The way through
- **WHEN** a player goes from the Throne Room to the Frost Keep on Easy or Medium
- **THEN** they win the fight in the Frozen Lake and pass the shop

#### Scenario: Not necessary yet
- **WHEN** a player has defeated the Frost King but not the Volcano King
- **THEN** they can't complete the adventure yet

### Requirement: A fair frozen kingdom
A player alone who has defeated the four bosses SHALL be able to get through the frozen kingdom with what they have by then. In every fight there they can reach ground without ice or snow, and no enemy's attack hits someone who leaves its mark at once, whatever ground they are on.

#### Scenario: Leaving a circle in snow
- **WHEN** a frost mage marks a circle under a player who stands in deep snow without buffs, and they walk straight out 0.2 seconds later
- **THEN** they aren't hurt

#### Scenario: Leaving a circle on ice
- **WHEN** the same happens to a player who stands still on sliding ice
- **THEN** they aren't hurt

#### Scenario: Solo
- **WHEN** a test player that hits with half its shots plays the 4 rooms 10 times on Easy, after the main boss
- **THEN** it gets to the end at least 5 times without continuing

### Requirement: Ice Throne
The Ice Throne SHALL have some walls to hide behind, fields of deep snow with usual floor between them, and a heart near the way in. At half the king's health the ground around the middle turns into breaking ice, and 2 ice guards and 2 frost mages come. The king has 20000 health, and his attacks can be avoided everywhere in the arena.

#### Scenario: Half his health
- **WHEN** the king falls to half his health while players stand in the middle
- **THEN** the ground there is breaking ice, and all plates are whole

#### Scenario: Solo
- **WHEN** a test player that hits with half its shots fights him 10 times on each difficulty, with what it has by then
- **THEN** on Easy it takes 60 to 300 seconds in most tries, and it wins at least 5 without continuing
- **AND** on Medium and Hard a fight takes about as long as the one with the main boss there, at most a quarter longer

### Requirement: A goal that is told
A sign in the starting area SHALL tell players where the adventure ends: that the main boss guards the way into the ice, the Frost King the way into the volcano and the Volcano King the exit, and letters in the Throne Room and the Ice Throne that the way goes on.

#### Scenario: New player
- **WHEN** a player reads the sign about the goal in the starting area
- **THEN** they know that there are three great bosses, and where the exit is

### Requirement: The Old Fortress
Behind the portal to the main boss SHALL lie the Old Fortress: 6 levels one after another in its own colours, each 2880 × 1920. Levels 2 and 5 are fight rooms with 3 and 4 waves. It has no enemies of its own: sentries, bombers and runners come together with chasers and shooters, 24 to 32 in levels 1, 3, 4 and 6, 36 to 44 in the fight rooms. Each level can be passed without solving a puzzle.

#### Scenario: The whole way
- **WHEN** a player on Easy or Medium goes from the crossroads to the Throne Room by the shortest way
- **THEN** they pass all 6 levels and the Workshop, and win 2 fights

#### Scenario: Ignoring the puzzles
- **WHEN** a player solves no puzzle at all
- **THEN** they still reach the main boss

#### Scenario: On Hard
- **WHEN** a player on Hard walks through the fight rooms
- **THEN** their teleports are open, as in every fight room there

### Requirement: Vaults of the fortress
The fortress SHALL have 8 vaults with 2 pieces of material each, together 6 steel, 5 crystals and 5 feathers. Level 1 has one behind floor plates, level 2 one behind targets, level 3 one behind blocks and one behind plates, level 4 one behind levers, level 5 one behind targets, and level 6 one behind levers and one that needs blocks and targets. Players can see what lies in a vault from outside. The letter of a room says how its puzzles are solved.

#### Scenario: Every vault
- **WHEN** a player alone solves all puzzles of the fortress and no others
- **THEN** they have 6 steel, 5 crystals and 5 feathers

#### Scenario: One thing at a time
- **WHEN** a player meets a kind of puzzle for the first time
- **THEN** it is an easy one, and the letter of the room says how that kind works

#### Scenario: The order of plates
- **WHEN** a player who doesn't know the order reads the hint for the plates of level 3
- **THEN** they know the order without trying

#### Scenario: After a fight
- **WHEN** the last wave of level 2 is defeated
- **THEN** players can solve its puzzle in peace

### Requirement: The Workshop
Between level 6 and the Throne Room SHALL be the Workshop, a room without enemies, with the craftsman, a shop, a heart in the room before it, and a letter that says what he needs. Reaching level 4 and reaching the Workshop are checkpoints. After the main boss is defeated, players can go back there and craft.

#### Scenario: Dying at the main boss
- **WHEN** everyone dies in the Throne Room after coming through the fortress
- **THEN** they continue in the Workshop

#### Scenario: Dying in level 6
- **WHEN** everyone dies in level 6 after coming through level 4
- **THEN** they continue at the beginning of level 4

#### Scenario: Later
- **WHEN** a player defeats the main boss without all materials, goes back for a vault and then to the craftsman
- **THEN** he makes the item

### Requirement: A fair fortress
A player alone SHALL be able to get through the fortress with what they have after two kingdoms. The crafted items make the two great bosses easier, but no fight with them trivial, except that a Warrior with the sword can beat the main boss quickly on Easy. Hearts for dead teammates lie in levels 3 and 6.

#### Scenario: Solo
- **WHEN** a test player that hits with half its shots plays the 6 levels 10 times on Easy, after two kingdoms
- **THEN** it gets to the Workshop at least 5 times without starting over

#### Scenario: With everything crafted
- **WHEN** it then fights the main boss and the Frost King 10 times each on every difficulty with all six items
- **THEN** no fight takes less than 30 seconds, except some of a Warrior with the sword against the main boss on Easy, which take at least 15

### Requirement: Portal yard
The right half of the starting area SHALL be a yard with the craftsman, the three class crafters and six portals, to the arenas of the three kingdoms, the Throne Room, the Ice Throne and the Volcano's Heart. A letter says which is which and when they open, who the crafters are, and that they use the gems of bosses. Each of those arenas has a portal back to the yard, which works once its boss is defeated.

#### Scenario: Back to a boss
- **WHEN** a group died at the laser boss, continues before it, and walks back to the yard to craft something
- **THEN** its portal takes them straight into the Observatory, and the fight begins

#### Scenario: After a boss
- **WHEN** the Frost King is defeated and a player steps on the portal in his arena
- **THEN** they are in the yard, and can walk to the crossroads

#### Scenario: First look
- **WHEN** a new player opens the craftsman's window in the yard
- **THEN** they see all that can be made and what it needs

### Requirement: Early vaults
Levels 1, 2 and 3 of each of the three kingdoms SHALL have one vault with a piece of material that can be seen from outside: steel in level 1, crystal in level 2 and a feather in level 3. An easy puzzle opens it, and the letter of the room says how. Nobody has to solve one to get on. With those of the fortress, the world has one piece of each material more than all recipes need.

#### Scenario: One kingdom
- **WHEN** a player alone opens the three vaults of the kingdom they visit first
- **THEN** they have 1 steel, 1 crystal and 1 feather, enough for one of several items at the craftsman in the yard

#### Scenario: Left out
- **WHEN** a player skips the vaults of one kingdom and opens all others
- **THEN** they can still make all eight items

#### Scenario: In a fight room
- **WHEN** the last wave of a level 2 is defeated
- **THEN** players can solve its puzzle in peace

### Requirement: The way into the volcano kingdom
The Ice Throne SHALL have a teleport to the volcano kingdom and back, closed until the Frost King is defeated. The letter there names it and says that the way goes on. Players who continue after the Frost King begin in the first level there.

#### Scenario: After the Frost King
- **WHEN** the Frost King is defeated
- **THEN** there is no exit in the Ice Throne, and the teleport leads to the Ember Pass

#### Scenario: Continuing there
- **WHEN** everyone dies in the Caldera and the group continues
- **THEN** they are in the Ember Pass

### Requirement: Volcano kingdom
The volcano kingdom SHALL have 4 hot levels in the colours of lava, one after another: the Ember Pass with water, lava and fire hounds, the Magma Hall, a fight room with fire spitters, the Obsidian Cave with volcanoes, magma golems, a shop, a craftsman and a heart, and the Caldera, a fight room with all of these. Letters explain heat at the way in, and each enemy and volcanoes where they first appear.

#### Scenario: One thing at a time
- **WHEN** a player enters the Ember Pass for the first time
- **THEN** water is in sight, no enemy is near, and a letter says what heat does

#### Scenario: The way through
- **WHEN** a player goes from the Ice Throne to the Volcano's Heart on Easy or Medium
- **THEN** they win two fights and pass the shop and the craftsman

### Requirement: A fair volcano kingdom
From everywhere in a hot room players SHALL reach water within 900 units of walking, without crossing lava. Nobody arrives on lava or next to an enemy. A player alone who has defeated the Frost King can get through with what they have by then.

#### Scenario: From pool to pool
- **WHEN** a player without buffs walks from any place in a hot room to the nearest water on Hard
- **THEN** they heat up by less than 15 on the way

#### Scenario: Solo
- **WHEN** a test player that hits with half its shots, steps out of marks and cools down in time plays the 4 levels 10 times on Easy
- **THEN** it gets to the end at least 5 times without continuing

#### Scenario: Much stronger
- **WHEN** the same player's fights there are compared with those in the frozen kingdom
- **THEN** a normal enemy takes several shots instead of one

### Requirement: Volcano's Heart
The Volcano's Heart SHALL be a hot arena with some walls, four pools of water, one near each corner, and a heart near the way in. At half the king's health its edges between the pools turn to lava, and 4 fire hounds and 2 magma golems come. The king has 25000 health, and all his attacks can be avoided everywhere.

#### Scenario: Half his health
- **WHEN** the king falls to half his health
- **THEN** all four pools are still there and can be reached without crossing lava

#### Scenario: Solo
- **WHEN** a test player that hits with half its shots fights him 10 times on Easy with what it has by then
- **THEN** it takes 60 to 300 seconds in most tries, and it wins at least 5 without continuing

### Requirement: Letters instead of signs
Signs SHALL be only where players learn to play: in the left half of the starting area, in the combat guide and in the Ice Trial. Each other room with something to tell has a letter with its name as title, near where players arrive and off the enemies' ways at first. It says in a few sentences which enemies or boss wait and how to beat them, how its puzzles are solved, and where its teleports lead. No order of plates and no name of a portal is written on a floor.

#### Scenario: Every room
- **WHEN** the rooms of the sample world are searched for signs
- **THEN** only the starting area's left half, the combat guide and the Ice Trial have any

#### Scenario: Reading pays
- **WHEN** a player reads the letter of a room with a vault
- **THEN** they can open the vault without trying things out

#### Scenario: Not reading
- **WHEN** a player walks past the letter of the Guard Room
- **THEN** nothing on the screen tells the order of its plates

#### Scenario: Safe to take
- **WHEN** a player enters a room that isn't a fight room or arena and walks straight to its letter
- **THEN** no enemy reaches them before they have it
