## MODIFIED Requirements

### Requirement: Leaving an adventure
Leave SHALL take the player to the start screen, and out of the group in a group. Closing the page or losing the connection also takes a member out. A group's adventure goes on for the others, and waits while nobody is connected. What is saved, and how players come back, is in `adventure-save`; a guest's solo adventure starts from the beginning the next time.

#### Scenario: One of two leaves
- **WHEN** Ana leaves while Ben is playing
- **THEN** Ana is on the start screen, and Ben's adventure goes on

#### Scenario: Everyone left
- **WHEN** the last player leaves the group and Ben joins it 2 minutes later
- **THEN** the adventure goes on from where it stood

#### Scenario: Solo
- **WHEN** a signed-in solo player chooses Leave
- **THEN** the start screen offers to continue the adventure

### Requirement: Joining an adventure in progress
A player who joins an Adventure group whose adventure is under way SHALL play at once, starting at the start point with 2 lives, without changing the time. One who comes back is where they were instead (see `adventure-save`). A player who joins while the complete screen is shown sees that screen.

#### Scenario: Late friend
- **WHEN** Ben joins while Ana is in room 3 and the time is 4:00
- **THEN** Ben is at the start point and can move, and both see the time go on from 4:00
