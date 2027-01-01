## MODIFIED Requirements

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
