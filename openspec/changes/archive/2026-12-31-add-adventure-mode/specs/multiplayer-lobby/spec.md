# Spec Delta

## ADDED Requirements

### Requirement: Choosing Survival or Adventure
The lobby SHALL offer Survival and Adventure, with one of them selected: Survival at first, and later the one last selected in this browser. The choice applies to Play solo and Create group. With Adventure selected, a short description of the adventure with its number of rooms is shown in place of the map cards. A group keeps the mode it was created with.

#### Scenario: First visit
- **WHEN** a player opens the game for the first time
- **THEN** Survival is selected and the lobby shows the map cards

#### Scenario: Remembered
- **WHEN** a player selects Adventure and reloads the page
- **THEN** Adventure is still selected

#### Scenario: Selecting Adventure
- **WHEN** a player taps or clicks Adventure
- **THEN** the map cards are replaced by the adventure's description, and coming back to Survival shows them again with the same map selected

## MODIFIED Requirements

### Requirement: Playing solo
Choosing Play solo, or pressing Space on the start screen while no text field has focus, SHALL start the selected mode for one player in the browser, with the browser's own saved progress and no server needed: a Survival run, or an adventure (see `adventure-mode`).

#### Scenario: Solo without a server
- **WHEN** the page was opened with `npm run dev` and no game server is running, and the player chooses Play solo with Survival selected
- **THEN** a normal solo run starts with the browser's saved progress

#### Scenario: Solo adventure
- **WHEN** the player chooses Play solo with Adventure selected
- **THEN** a solo adventure starts

### Requirement: Creating and joining groups
Create group SHALL make a new group with 0 coins and no upgrades, in the selected mode and on the selected map, and put the creator in it. Join SHALL put the player into the chosen group, whatever is selected. A group with 4 connected members can't be joined: its Join button is disabled, and a join that arrives too late is refused with a message. After that, the player is in a Survival group's shop, or watching its run; for an Adventure group see `adventure-mode`.

#### Scenario: Creating a group
- **WHEN** "Ana" creates a group named "Friday" with Survival and Divide selected
- **THEN** "Friday" exists with 0 coins and no upgrades on Divide, Ana is its only member, and Ana sees the group shop

#### Scenario: Group is full
- **WHEN** a group has 4 connected members
- **THEN** its Join button is disabled, and a fifth player who tries to join is told the group is full

#### Scenario: Joining during a run
- **WHEN** a player joins a Survival group whose run is in progress
- **THEN** they watch that run and play from the next run

#### Scenario: Joining keeps the group's map
- **WHEN** Ben, with Arena selected, joins a group that plays on Ruins
- **THEN** he plays on Ruins

#### Scenario: Joining keeps the group's mode
- **WHEN** Ben, with Survival selected, joins an Adventure group
- **THEN** he plays that group's adventure

### Requirement: Groups are saved on the server
Each group's name, mode, map, teleport mode, wallet and upgrades, including cannons and their layout, SHALL be saved to a file on the server whenever they change, and loaded when the server starts. Older saves load as Survival, on Divide, with teleport mode off. A group with no one connected is kept only for a short time (see "Empty groups are removed"); until then it can be joined. A save file that can't be read is set aside, never overwritten, and the server starts with no groups.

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

#### Scenario: Adventure group after a restart
- **WHEN** an Adventure group is loaded after a server restart and Ana joins it
- **THEN** it is still an Adventure group, and its adventure starts from the beginning

#### Scenario: Save from before the modes
- **WHEN** a save file without a mode is loaded
- **THEN** its groups are Survival groups

### Requirement: Maps in the lobby
The lobby SHALL show the map cards (see `game-maps`) above Play solo while Survival is selected, and each entry in the group list SHALL show the map that group chose, or "Adventure" for an Adventure group.

#### Scenario: Map in the group list
- **WHEN** group "Friday" plays on Canyon
- **THEN** its entry in the group list says Canyon

#### Scenario: Cards above Play solo
- **WHEN** the start screen is shown with Survival selected
- **THEN** the map cards are in the lobby, above the Play solo button

#### Scenario: Group that teleported
- **WHEN** a group that chose Canyon is on Ruins after a teleport
- **THEN** its entry in the group list still says Canyon

#### Scenario: Adventure group in the list
- **WHEN** "Quest" is an Adventure group
- **THEN** its entry in the group list says Adventure instead of a map
