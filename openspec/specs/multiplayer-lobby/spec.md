# multiplayer-lobby Specification

## Purpose

Defines how players get into a game together: the game server run on the home network, the lobby on the start screen with its choice between solo play and groups, creating and joining groups, the group size limit, and how groups are saved on the server.

## Requirements

### Requirement: Game server
Running `npm run server` SHALL build the game and start a server on port 8080 that serves the game to the home network, and print the addresses other devices can open. The server runs every group's game, 60 ticks per second. Every message a browser sends is checked before use. Malformed or oversized messages are ignored and never crash the server.

#### Scenario: Friends open the game
- **WHEN** the server runs on a PC at 192.168.1.20 and a friend on the same network opens http://192.168.1.20:8080
- **THEN** the friend sees the game's start screen

#### Scenario: Bad message
- **WHEN** a browser sends a message that is not valid JSON, or has unknown or wrongly typed fields
- **THEN** the server ignores it and keeps running every group

### Requirement: Lobby on the start screen
The start screen SHALL show a lobby with a player name field, a Play solo button, a Create group button with a group name field, and a list of existing groups showing each group's name, its connected members out of 4, and whether a run is in progress, each with a Join button. The player name is remembered in the browser; a signed-in player plays under their nickname instead (see `player-accounts`). Names are 1 to 16 characters and group names 1 to 20, with surrounding spaces trimmed.

#### Scenario: Name is remembered
- **WHEN** a player types the name "Ana", plays, and later reloads the page
- **THEN** the name field shows "Ana"

#### Scenario: Name needed
- **WHEN** the name field is empty
- **THEN** Create group and Join are disabled, and Play solo still works

#### Scenario: Group list stays current
- **WHEN** another player creates a group while the lobby is open
- **THEN** the new group appears in the list without reloading

#### Scenario: Signed in
- **WHEN** Ana is signed in
- **THEN** the lobby shows her nickname instead of the name field, and she joins groups as "Ana"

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

### Requirement: Server unreachable
If the game server can't be reached, or the connection drops, the lobby SHALL say that group play is unavailable, try again every few seconds, and keep Play solo working. A player whose connection drops during group play is returned to the lobby with a message.

#### Scenario: No server
- **WHEN** the page is open and no game server is running
- **THEN** the lobby shows that group play is unavailable and Play solo still works

#### Scenario: Server comes up later
- **WHEN** the server starts while the lobby is open
- **THEN** the group list appears within a few seconds without reloading

### Requirement: Groups are saved on the server
Each group's name, mode, difficulty, map, teleport mode, wallet and upgrades, including cannons and their layout, SHALL be saved to a file on the server whenever they change, and loaded when the server starts. Older saves load as Survival, on Divide, with teleport mode off and on Easy. An Adventure group goes on with its leader's saved adventure (see `adventure-save`); without one it starts over. An unreadable save file is set aside, never overwritten, and the server starts with no groups.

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
- **WHEN** an Adventure group whose leader is a guest is loaded after a server restart and Ana joins it
- **THEN** it is still an Adventure group, and its adventure starts from the beginning

#### Scenario: Saved adventure after a restart
- **WHEN** an Adventure group whose leader is signed in is loaded after a server restart and a member joins it
- **THEN** its adventure goes on from the last save, and the member is where they were

#### Scenario: Save from before the modes
- **WHEN** a save file without a mode is loaded
- **THEN** its groups are Survival groups

#### Scenario: Difficulty is saved
- **WHEN** an Adventure group on Hard is loaded after a server restart
- **THEN** it is still on Hard

#### Scenario: Adventure group from before the difficulties
- **WHEN** a save file with an Adventure group without a difficulty is loaded
- **THEN** the group is on Easy

### Requirement: Maps in the lobby
The lobby SHALL show the map cards (see `game-maps`) above Play solo while Survival is selected, and each entry in the group list SHALL show the map that group chose, or "Adventure" and its difficulty for an Adventure group.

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
- **WHEN** "Quest" is an Adventure group on Hard
- **THEN** its entry in the group list says "Adventure · Hard" instead of a map

### Requirement: Empty groups are removed
A group SHALL be removed, together with its saved progress, once no one has been connected to it for 5 minutes. The 5 minutes start when the last player leaves or disconnects; anyone joining before they are over keeps the group, and they start again the next time it becomes empty. Until then an empty group is listed and can be joined. Removing a group updates everyone's group list and the save file. Its leader's saved adventure stays (see `adventure-save`).

#### Scenario: Left for good
- **WHEN** Ana, the last player in "Friday", leaves and nobody joins for 5 minutes
- **THEN** "Friday" disappears from everyone's group list and from the save file

#### Scenario: Back in time
- **WHEN** Ana leaves "Friday", and Bo joins it 3 minutes later
- **THEN** "Friday" is kept with its coins and upgrades, and once Bo leaves it is removed only after another 5 minutes

#### Scenario: Reload
- **WHEN** the only player in a group reloads the page and joins again within a minute
- **THEN** the group and its progress are still there

#### Scenario: Joining a removed group
- **WHEN** a player taps Join on "Friday" just after it was removed
- **THEN** they get "That group no longer exists." and stay in the lobby

#### Scenario: Adventure of a signed-in leader
- **WHEN** nobody has been in Ana's Adventure group "Quest" for 5 minutes
- **THEN** "Quest" disappears from the list, and Ana can still restore its adventure

### Requirement: Empty time survives a restart
The time a group became empty SHALL be saved, so its 5 minutes go on counting across a server restart. A group saved with players in it, or saved before this rule, starts its 5 minutes when the server starts. A group whose 5 minutes ran out while the server was stopped is not loaded and is removed from the save file.

#### Scenario: Restart soon after
- **WHEN** "Friday" became empty 2 minutes before the server stopped, and the server starts again 1 minute later
- **THEN** "Friday" is listed and is removed 2 minutes after the start unless someone joins

#### Scenario: Restart much later
- **WHEN** "Friday" became empty and the server starts again the next day
- **THEN** "Friday" is not loaded and is gone from the save file

#### Scenario: Old save file
- **WHEN** a save file from before this rule is loaded
- **THEN** every group in it is listed and is removed 5 minutes after the start unless someone joins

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

### Requirement: Choosing a class
With Adventure selected, the lobby SHALL offer Hunter, Mage and Warrior with a short line about the selected one: Hunter at first, and later the one last selected in this browser. The choice applies to Play solo, Create group and Join of an Adventure group. Members of a group may have the same class. An adventure that is continued goes on with the class it was played with.

#### Scenario: First visit
- **WHEN** a player selects Adventure for the first time
- **THEN** Hunter is selected

#### Scenario: Remembered
- **WHEN** a player selects Mage and reloads the page
- **THEN** Mage is still selected

#### Scenario: Joining
- **WHEN** Ben selects Warrior and joins Ana's Adventure group
- **THEN** he plays as a Warrior there, whatever Ana has chosen

#### Scenario: Old page
- **WHEN** a page that knows no classes joins, or a message names an unknown one
- **THEN** the player is a Hunter
