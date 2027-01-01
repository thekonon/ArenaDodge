# adventure-kingdoms Specification

## Purpose

Defines the world that comes with the game: a starting area that explains how to play, an optional combat guide, a crossroads with a shop, three kingdoms whose bosses each leave the key to a weapon, and the main boss, who can be fought at any time.

## Requirements

### Requirement: Starting area
The adventure SHALL begin in a room of one screen without enemies. Signs on its floor say which controls there are (moving, aiming, shooting, bag, map, shop, using items, menu), what the goal is, and how teleports work. All of them can be read from the start point, on a desktop and on a phone, without anything covering them. A teleport on the right leads to the crossroads and back, and one at the bottom to the combat guide and back.

#### Scenario: Reading the controls
- **WHEN** a player starts an adventure and doesn't move
- **THEN** they can read all signs, and the controls named are those of their device

#### Scenario: Skipping the guide
- **WHEN** a player walks straight to the teleport on the right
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
The crossroads SHALL have no enemies. There are a shop at the top left, the portals to the Laser kingdom, the Blast kingdom and the Grasslands along the bottom, the portal to the main boss at the top right, and next to it the three weapon cells. A sign in the colour of its kingdom names each portal. The kingdoms can be visited in any order, and left again to play in another one.

#### Scenario: Free choice
- **WHEN** a player arrives at the crossroads for the first time
- **THEN** all three kingdom portals work

#### Scenario: Split up
- **WHEN** Ana goes to the Grasslands and Ben to the Blast kingdom
- **THEN** both play there at the same time

### Requirement: Kingdoms
Each kingdom SHALL have 4 levels one after another and then the arena of its boss. Levels 1 and 3 are for exploring, 2 and 4 are fight rooms, and level 3 also has a shop. The kingdom has its own floor and wall colours, and its own enemy from level 1 on, next to chasers and shooters: sentries in the Laser kingdom, bombers in the Blast kingdom, runners in the Grasslands. A sign in level 1 explains that enemy.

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
The main boss SHALL wait in an arena of its own that also has the exit. The exit appears when the main boss is defeated (see `adventure-mode`). A teleport there leads back to the crossroads after the fight, so that dead teammates elsewhere can still be brought back.

#### Scenario: Finishing
- **WHEN** the main boss is defeated and everyone alive walks onto the exit
- **THEN** the adventure is complete

#### Scenario: A teammate died earlier
- **WHEN** Ben is dead in the Grasslands when Ana defeats the main boss
- **THEN** she can go there with a heart, bring him back, and finish with him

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
The portal to the main boss SHALL work from the start of the adventure, without any key. A sign in front of it says that this boss is far stronger than the others, that nobody gets out until it is defeated, and that the three weapons help.

#### Scenario: At once
- **WHEN** a player goes to that portal without having visited a kingdom
- **THEN** it takes them to the main boss, and the arena closes as every arena does

#### Scenario: Two weapons
- **WHEN** a player has defeated two kingdom bosses and defeats the main boss
- **THEN** the exit appears, and the adventure can be completed without the third kingdom

### Requirement: Ice Trial
A second teleport at the end of the combat guide SHALL lead to the Ice Trial and back, a practice room in the colours of frost. It shows deep snow, sliding ice and breaking ice one after another, each with a sign that says what it does, and then a few chasers on ground of all three kinds. A sign in the combat guide names it. Nobody has to go there.

#### Scenario: Trying it
- **WHEN** a player walks through the Ice Trial and is touched twice
- **THEN** they have lost no life, and have been on all three kinds of ground

#### Scenario: Skipping it
- **WHEN** a player goes from the starting area to the crossroads
- **THEN** they have seen neither the combat guide nor the Ice Trial
