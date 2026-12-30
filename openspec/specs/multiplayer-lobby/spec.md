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
Choosing Play solo, or pressing Space on the start screen while no text field has focus, SHALL start today's single-player game in the browser, with the browser's own saved progress and no server needed.

#### Scenario: Solo without a server
- **WHEN** the page was opened with `npm run dev` and no game server is running, and the player chooses Play solo
- **THEN** a normal solo run starts with the browser's saved progress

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

### Requirement: Server unreachable
If the game server can't be reached, or the connection drops, the lobby SHALL say that group play is unavailable, try again every few seconds, and keep Play solo working. A player whose connection drops during group play is returned to the lobby with a message.

#### Scenario: No server
- **WHEN** the page is open and no game server is running
- **THEN** the lobby shows that group play is unavailable and Play solo still works

#### Scenario: Server comes up later
- **WHEN** the server starts while the lobby is open
- **THEN** the group list appears within a few seconds without reloading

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

### Requirement: Maps in the lobby
The lobby SHALL show the map cards (see `game-maps`) above Play solo, and each entry in the group list SHALL show the map that group plays on.

#### Scenario: Map in the group list
- **WHEN** group "Friday" plays on Canyon
- **THEN** its entry in the group list says Canyon

#### Scenario: Cards above Play solo
- **WHEN** the start screen is shown
- **THEN** the map cards are in the lobby, above the Play solo button
