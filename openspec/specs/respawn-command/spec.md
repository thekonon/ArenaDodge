# respawn-command Specification

## Purpose

Defines how the host of the server, or a solo player in their own browser, brings a dead player of an adventure back to life, also after the adventure was lost.

## Requirements

### Requirement: Respawning a player
Typing `respawn <player>` into the running server's window SHALL bring that dead player of an Adventure group back at once, where their body is. They have as many lives as they had at most, and can't be hurt for 2 seconds. They keep all they had; hearts that lay at their body are still there. No heart is used up, and nobody else changes. The window prints who is back, in which room and with how many lives. Capital letters make no difference.

#### Scenario: Dead teammate
- **WHEN** Ben, who had 2 lives at most, is dead in the barracks, and the host types `respawn ben`
- **THEN** Ben stands there with 2 lives and can play, and the window says so

#### Scenario: Extra lives
- **WHEN** Ben gained 3 extra lives before he died, and is respawned
- **THEN** he has 5 lives

#### Scenario: Their things
- **WHEN** Ben died with the Laser key, 40 coins and a heart that nobody picked up, and he is respawned
- **THEN** he has the key and the coins, and picks up the heart where he stands

#### Scenario: In an arena
- **WHEN** Ben died in an arena where Ana still fights, and is respawned
- **THEN** he stands in the arena, loses no life for 2 seconds, and the boss goes on as it was

#### Scenario: Help
- **WHEN** the host types `help`
- **THEN** `respawn <player>` is named

### Requirement: Rescuing a lost adventure
When the adventure is lost and hasn't been started again, respawning a player SHALL let it go on from the moment it was lost: the time, opened doors, explored rooms, items, enemies, the health of bosses and the wave of a fight are as they were then. "Adventure lost" disappears on every screen. Others who are dead stay dead until they are respawned or brought back.

#### Scenario: Whole group dead
- **WHEN** Ana and Ben are dead, the adventure is lost, and the host types `respawn Ana`
- **THEN** both see the game again, Ana can play, and Ben is still dead

#### Scenario: Boss fight
- **WHEN** a solo player dies while the laser boss has 300 of 1000 health, and respawns
- **THEN** they are in its arena, and the boss has about 300 health, not 1000

#### Scenario: Fight room
- **WHEN** a solo player dies during the third wave of a fight room, and respawns
- **THEN** it is still the third wave, with the enemies that were left

#### Scenario: A minute later
- **WHEN** the adventure was lost at 12:30 of its time, and a player is respawned a minute later
- **THEN** its time goes on from 12:30

#### Scenario: Lost again
- **WHEN** the only living player dies again after a rescue
- **THEN** the adventure is lost as before, and can be rescued again

### Requirement: When a player can't be respawned
When nobody can be brought back, nothing SHALL change, and the answer says why: no player of that name is playing, the player is alive, is in a Survival game, or the adventure is complete.

#### Scenario: Alive
- **WHEN** Ana is alive and the host types `respawn Ana`
- **THEN** the window says that she is alive, and her lives and place stay as they are

#### Scenario: Too late
- **WHEN** the group has already started the lost adventure again, and the host types `respawn Ana`
- **THEN** the window says that she is alive, and the new adventure goes on

#### Scenario: Nobody of that name
- **WHEN** the host types `respawn Zoe` and no Zoe is in a group
- **THEN** the window says so, and names the players who are in Adventure groups

#### Scenario: Survival
- **WHEN** Ana is out in a Survival group and the host types `respawn Ana`
- **THEN** the window says that only players in an adventure can be respawned

#### Scenario: No name
- **WHEN** the host types `respawn`
- **THEN** the window shows how to type the command

### Requirement: Names in the respawn command
Names may have spaces and need no quotation marks. When players of the name are in several groups, `respawn` SHALL bring back nobody and list them with their groups; `respawn <player> in <group>` then chooses one. Among players of one name in the same group the first dead one in its player list is meant, and the answer says that there are several.

#### Scenario: Two called Ana
- **WHEN** an Ana plays in "Team" and another in "Friends", and the host types `respawn Ana`
- **THEN** nobody is brought back, and the window lists both commands that would choose one

#### Scenario: Choosing one
- **WHEN** the Ana in "Friends" is dead and the host types `respawn Ana in Friends`
- **THEN** only she is brought back

#### Scenario: Same name in one group
- **WHEN** two players named Ben are in a group, only the second is dead, and the host types `respawn Ben`
- **THEN** the second one is brought back

### Requirement: Respawning in a solo adventure
In a solo adventure the browser's console SHALL offer `adventure.respawn()`, which brings the player back under the same rules, also while "Adventure lost" is shown. It works without a game server.

#### Scenario: Solo
- **WHEN** a solo player sees "Adventure lost" and types `adventure.respawn()` into the console
- **THEN** they stand where they died and can play on, and the console says so

#### Scenario: No adventure
- **WHEN** they type it on the start screen or in Survival
- **THEN** the console says that it only works during a solo adventure, and nothing changes

### Requirement: Only the host respawns players in groups
A player in a group SHALL NOT be able to respawn themselves or others by command, neither from the game nor from their browser's console, and no message a browser can send does it.

#### Scenario: Trying it in a group
- **WHEN** a dead group member types `adventure.respawn()` into their console
- **THEN** the console says that only the host can do that in the server window, and they stay dead

### Requirement: Respawning on a slow connection
A respawned player SHALL be able to move as soon as their screen shows them alive, and no screen shows them dead or "Adventure lost" again after that unless it happens again.

#### Scenario: 200 ms
- **WHEN** the whole group is dead and a player whose round trip to the server takes 200 ms is respawned
- **THEN** their screen changes to the game once, and they can walk from then on
