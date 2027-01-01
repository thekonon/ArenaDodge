# Spec Delta

## MODIFIED Requirements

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

### Requirement: A fair way for one player
A player alone SHALL be able to complete the adventure in any order of the kingdoms with what they find, earn and buy in it. Before the shop in level 3 of any kingdom, the enemies on the way there leave at least 300 coins on Easy, and 150 on Medium and Hard. A dead player's teammates find at least one heart in each kingdom.

#### Scenario: Any kingdom first
- **WHEN** a solo player takes the coins of all enemies in levels 1 and 2 and before the shop in level 3 of the kingdom they chose first
- **THEN** they have at least 300 coins at that shop on Easy, and at least 150 on Medium and Hard

#### Scenario: Length of the boss fights
- **WHEN** on Medium a player who hits with half of their shots defeats the four bosses one after another
- **THEN** none of the fights takes less than 30 seconds, as measured in at least 10 tries per boss
