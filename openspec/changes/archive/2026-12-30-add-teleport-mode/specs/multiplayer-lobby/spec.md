## MODIFIED Requirements

### Requirement: Groups are saved on the server
Each group's name, map, teleport mode, wallet and upgrades, including cannons and their layout, SHALL be saved to a file on the server whenever they change, and loaded when the server starts. A save from before maps or teleport mode loads on Divide with the mode off. A group with no one connected is kept only for a short time (see "Empty groups are removed"); until then it can be joined. A save file that can't be read is set aside, never overwritten, and the server starts with no groups.

#### Scenario: Next evening
- **WHEN** group "Friday" has 900 coins, Attack Speed level 2 and plays on Fortress, and the server is stopped and started again while its players are still on the page
- **THEN** "Friday" is in the group list on Fortress with 900 coins and Attack Speed level 2, and its players can rejoin it within 5 minutes

#### Scenario: Damaged save file
- **WHEN** the save file holds invalid JSON
- **THEN** the server keeps a copy of the bad file, starts with no groups, and logs a warning

#### Scenario: Old save
- **WHEN** a save file from before map choice is loaded
- **THEN** its groups play on Divide

#### Scenario: Teleport mode is saved
- **WHEN** a group with teleport mode on is loaded after a server restart
- **THEN** its teleport mode is still on

#### Scenario: Save from before teleport mode
- **WHEN** a save file without the setting is loaded
- **THEN** its groups have teleport mode off and keep their map and progress

### Requirement: Maps in the lobby
The lobby SHALL show the map cards (see `game-maps`) above Play solo, and each entry in the group list SHALL show the map that group chose.

#### Scenario: Map in the group list
- **WHEN** group "Friday" plays on Canyon
- **THEN** its entry in the group list says Canyon

#### Scenario: Cards above Play solo
- **WHEN** the start screen is shown
- **THEN** the map cards are in the lobby, above the Play solo button

#### Scenario: Group that teleported
- **WHEN** a group that chose Canyon is on Ruins after a teleport
- **THEN** its entry in the group list still says Canyon
