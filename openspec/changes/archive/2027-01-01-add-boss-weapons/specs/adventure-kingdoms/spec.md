## ADDED Requirements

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

## REMOVED Requirements

### Requirement: Unlocking the main boss
**Reason**: The keys now open the weapon cells, and the portal to the main boss is open from the start.
**Migration**: See "Weapon cells" and "The way to the main boss". Rooms that people have made with doors and keys work as before.

## MODIFIED Requirements

### Requirement: Crossroads
The crossroads SHALL have no enemies. There are a shop at the top left, the portals to the Laser kingdom, the Blast kingdom and the Grasslands along the bottom, the portal to the main boss at the top right, and next to it the three weapon cells. A sign in the colour of its kingdom names each portal. The kingdoms can be visited in any order, and left again to play in another one.

#### Scenario: Free choice
- **WHEN** a player arrives at the crossroads for the first time
- **THEN** all three kingdom portals work

#### Scenario: Split up
- **WHEN** Ana goes to the Grasslands and Ben to the Blast kingdom
- **THEN** both play there at the same time

### Requirement: A fair way for one player
A player alone SHALL be able to complete the adventure in any order of the kingdoms with what they find, earn and buy in it. Before the shop in level 3 of any kingdom, the enemies on the way there leave at least 300 coins on Easy, and 150 on Medium and Hard. A dead player's teammates find at least one heart in each kingdom.

#### Scenario: Any kingdom first
- **WHEN** a solo player takes the coins of all enemies in levels 1 and 2 and before the shop in level 3 of the kingdom they chose first
- **THEN** they have at least 300 coins at that shop on Easy, and at least 150 on Medium and Hard

#### Scenario: Length of the boss fights
- **WHEN** on Medium a player who hits with half of their shots defeats the four bosses one after another
- **THEN** none of the fights takes less than 30 seconds, as measured in at least 10 tries per boss; only the laser boss as the second or third one may now and then take about a second less
