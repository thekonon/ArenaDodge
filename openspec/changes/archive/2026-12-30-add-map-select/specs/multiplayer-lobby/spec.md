## MODIFIED Requirements

### Requirement: Creating and joining groups
Create group SHALL make a new group with 0 coins and no upgrades, on the map selected in the lobby, and put the creator in it. Join SHALL put the player into the chosen group, whatever map is selected. A group with 4 connected members can't be joined: its Join button is disabled, and a join that arrives too late is refused with a message. After creating or joining, the player is in that group's shop, or watching its run if one is in progress.

#### Scenario: Creating a group
- **WHEN** "Ana" creates a group named "Friday" with Divide selected
- **THEN** "Friday" exists with 0 coins and no upgrades on Divide, Ana is its only member, and Ana sees the group shop

#### Scenario: Group is full
- **WHEN** a group has 4 connected members
- **THEN** its Join button is disabled, and a fifth player who tries to join is told the group is full

#### Scenario: Joining during a run
- **WHEN** a player joins a group whose run is in progress
- **THEN** they watch that run and play from the next run

#### Scenario: Joining keeps the group's map
- **WHEN** Ben, with Arena selected, joins a group that plays on Ruins
- **THEN** he plays on Ruins

### Requirement: Groups are saved on the server
Each group's name, map, wallet and upgrades, including cannons and their layout, SHALL be saved to a file on the server whenever they change, and loaded when the server starts. A group saved before maps could be chosen loads on Divide. A group with no one connected is kept and can be joined later. A save file that can't be read is set aside, never overwritten, and the server starts with no groups.

#### Scenario: Next evening
- **WHEN** group "Friday" has 900 coins, Attack Speed level 2 and plays on Fortress, and the server is stopped and started again
- **THEN** "Friday" is in the group list on Fortress and has 900 coins and Attack Speed level 2

#### Scenario: Damaged save file
- **WHEN** the save file holds invalid JSON
- **THEN** the server keeps a copy of the bad file, starts with no groups, and logs a warning

#### Scenario: Old save
- **WHEN** a save file from before map choice is loaded
- **THEN** its groups play on Divide

## ADDED Requirements

### Requirement: Maps in the lobby
The lobby SHALL show the map cards (see `game-maps`) above Play solo, and each entry in the group list SHALL show the map that group plays on.

#### Scenario: Map in the group list
- **WHEN** group "Friday" plays on Canyon
- **THEN** its entry in the group list says Canyon

#### Scenario: Cards above Play solo
- **WHEN** the start screen is shown
- **THEN** the map cards are in the lobby, above the Play solo button
