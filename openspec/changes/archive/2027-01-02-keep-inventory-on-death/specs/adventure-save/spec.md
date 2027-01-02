# Spec Delta

## MODIFIED Requirements

### Requirement: Continuing a solo adventure
With Adventure selected, the start screen SHALL show "Continue adventure" with the difficulty, room and time of the saved solo adventure; Space does the same. The player goes on where they were, with the same lives, items, coins, crafted items, opened doors, solved puzzles, defeated enemies, explored parts and time, and is safe for a moment as after a teleport.

#### Scenario: Everything as before
- **WHEN** a player with 3 lives, the Cellar key and 120 coins reloads at 12:30 in the room "Cellar" on Hard
- **THEN** the button names Hard, Cellar and 12:30, and after pressing it they stand at the same place with all of that

#### Scenario: During a boss fight
- **WHEN** a player reloads while a boss with half its health is attacking, and continues
- **THEN** the boss still has half its health, and the player loses no life during the first second

#### Scenario: Lost
- **WHEN** a player reloads on the "Adventure lost" screen and continues the saved adventure
- **THEN** they see that screen again, and can continue from the same place

#### Scenario: Still open elsewhere
- **WHEN** Ana continues on her phone while the same adventure is still open on her PC
- **THEN** only the phone's adventure is saved from then on, and the PC's menu says so

### Requirement: When a saved adventure ends
A saved adventure SHALL be removed when it is completed. A lost one stays, as it can always be continued. If players start again from either screen, the new adventure is saved in its place.

#### Scenario: Completed
- **WHEN** a group completes its adventure
- **THEN** its leader isn't offered to continue it

#### Scenario: No continues left
- **WHEN** a solo player on Hard is lost for the third time and reloads the page
- **THEN** the start screen offers to continue that adventure

### Requirement: Saves that can't be used
A saved adventure from other rooms or from a version of the game with other rules SHALL not be continued. The start screen says "Your saved adventure is from another version of the game and can't be continued.", and a new one can be started at the first press. A damaged save counts as none, never stops the server, and doesn't affect other saves.

#### Scenario: Changed rooms
- **WHEN** the game is updated with a changed room, and Ana has a saved adventure
- **THEN** she reads that it can't be continued, and Play solo starts a new one at the first press

#### Scenario: Saved before this change
- **WHEN** Ana has an adventure saved by the version just before players could always continue, and its rooms are the same
- **THEN** she can go on with it

#### Scenario: Damaged
- **WHEN** one account's saved adventure can't be read
- **THEN** that player's start screen works as without one, and everyone else's adventures can be continued
