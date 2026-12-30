## MODIFIED Requirements

### Requirement: Groups are saved on the server
Each group's name, map, wallet and upgrades, including cannons and their layout, SHALL be saved to a file on the server whenever they change, and loaded when the server starts. A group saved before maps could be chosen loads on Divide. A group with no one connected is kept only for a short time (see "Empty groups are removed"); until then it can be joined. A save file that can't be read is set aside, never overwritten, and the server starts with no groups.

#### Scenario: Next evening
- **WHEN** group "Friday" has 900 coins, Attack Speed level 2 and plays on Fortress, and the server is stopped and started again while its players are still on the page
- **THEN** "Friday" is in the group list on Fortress with 900 coins and Attack Speed level 2, and its players can rejoin it within 5 minutes

#### Scenario: Damaged save file
- **WHEN** the save file holds invalid JSON
- **THEN** the server keeps a copy of the bad file, starts with no groups, and logs a warning

#### Scenario: Old save
- **WHEN** a save file from before map choice is loaded
- **THEN** its groups play on Divide

## ADDED Requirements

### Requirement: Empty groups are removed
A group SHALL be removed, together with its saved progress, once no one has been connected to it for 5 minutes. The 5 minutes start when the last player leaves or disconnects; anyone joining before they are over keeps the group, and they start again the next time it becomes empty. Until then an empty group is listed and can be joined. Removing a group updates everyone's group list and the save file.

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
