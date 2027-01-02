# adventure-difficulty Specification

## Purpose

Defines the three difficulties of an adventure, Easy, Medium and Hard: how they are chosen, how long a choice lasts, what each one changes, and where players see it.

## Requirements

### Requirement: Choosing a difficulty
While Adventure is selected, the lobby SHALL offer Easy, Medium and Hard, with one of them selected: Easy at first, and later the one last selected in this browser. A line below says what the selected one means. The choice applies to Play solo and Create group. It works by mouse, touch and keyboard, and isn't shown while Survival is selected or the world has mistakes.

#### Scenario: First visit
- **WHEN** a player selects Adventure for the first time
- **THEN** Easy is selected, and the line says that bosses don't heal

#### Scenario: Remembered
- **WHEN** a player selects Hard and reloads the page
- **THEN** Hard is still selected

#### Scenario: Survival
- **WHEN** a player selects Survival
- **THEN** no difficulty is shown, and Survival plays exactly as before

#### Scenario: On a phone
- **WHEN** the lobby is open on a phone held sideways with Adventure selected
- **THEN** the three buttons, the line and everything else in the lobby can be seen and tapped

### Requirement: The three difficulties
The difficulties SHALL differ only in this. Easy: an arena's boss regains no health, and laser bots fire more often (see `adventure-weapons`). Medium: it does, it is faster, attacks more, brings a crowd and leaves fewer power-ups, the last two bosses have more health, and coins are halved (see `adventure-bosses`, `adventure-shop`). Hard: as Medium with still stronger bosses, but rooms needn't be cleared. On all three a group can continue as often as it likes (see `adventure-checkpoints`).

#### Scenario: Easy
- **WHEN** a player on Easy defeats a chaser that takes 2 hits, and then leaves the first arena's boss, which has lost 100 health, alone for 10 seconds
- **THEN** the chaser left 10 coins, and the boss has regained nothing

#### Scenario: Medium
- **WHEN** a player does the same on Medium
- **THEN** the chaser left 5 coins, and the boss has regained 10 health (see `adventure-bosses`)

#### Scenario: Fights on Medium
- **WHEN** a player on Easy or Medium is in a fight room that isn't won
- **THEN** its teleports are closed

#### Scenario: Told in the lobby
- **WHEN** a player selects Medium or Hard in the lobby
- **THEN** the line below says that bosses are stronger there, and all of it can be read on a phone

### Requirement: Skipping fights on Hard
On Hard the teleports of fight rooms and the doors that open when a room is cleared SHALL be open from the start, and look so. Enemies and waves come as on the other difficulties. Arenas stay closed until their boss is defeated, with any such door in them, and doors with a key need their key.

#### Scenario: Running through
- **WHEN** a player on Hard arrives in a fight room and walks onto the teleport at its other end during the first wave
- **THEN** it takes them to the next room

#### Scenario: Monster door
- **WHEN** a player on Hard enters a room with a door that opens when the room is cleared, and all enemies are alive
- **THEN** the door is already open

#### Scenario: Boss arena
- **WHEN** a player on Hard is in an arena whose boss is alive
- **THEN** its teleports are closed, and they see that the boss has to be defeated first

#### Scenario: The main boss
- **WHEN** a player on Hard has skipped every fight room but defeated no boss
- **THEN** the portal to the main boss works, and the three weapon cells are locked

### Requirement: A group's difficulty
A group SHALL keep the difficulty it was created with, also when its adventure starts again. Whoever joins plays on the group's difficulty, whatever is selected in their lobby. A group created without one, as by an older page, or with an unknown one, is on Easy.

#### Scenario: Joining
- **WHEN** Ben, with Easy selected, joins a group that Ana created on Hard
- **THEN** he plays on Hard, and his lobby has Easy selected later

#### Scenario: Playing again
- **WHEN** a group on Medium has lost and starts the adventure again
- **THEN** it is still on Medium

#### Scenario: Slow connection
- **WHEN** a player on Hard whose round trip to the server takes 200 ms walks onto a fight room's teleport
- **THEN** they are in the next room at once, and not seen going back

### Requirement: Seeing the difficulty
The adventure's menu, and its complete and lost screens, SHALL show the difficulty that is being played.

#### Scenario: Menu
- **WHEN** a player in an adventure on Hard opens the menu
- **THEN** it says "Hard"

#### Scenario: End
- **WHEN** an adventure on Medium is completed or lost
- **THEN** everyone sees "Medium" next to the time
