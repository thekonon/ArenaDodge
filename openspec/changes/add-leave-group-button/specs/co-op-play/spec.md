## MODIFIED Requirements

### Requirement: Leaving and disconnecting
A member who uses Leave group, closes the page or loses connection SHALL leave the group's connected members at once. If they were in a run they are out, and the run ends if no player is left. Members waiting in the shop no longer need their ready mark. Coming back and joining again puts them back in the group, which keeps its bank.

#### Scenario: Leaving the shop
- **WHEN** 1 of 2 members is ready and the other closes the page
- **THEN** the next run starts with the remaining member

#### Scenario: Everyone leaves mid-run
- **WHEN** every player in a run disconnects
- **THEN** the run ends, its team score is added to the wallet, and the group stays saved

#### Scenario: Leaving with the button
- **WHEN** 1 of 2 members is ready and the other uses Leave group
- **THEN** the next run starts with the remaining member

## ADDED Requirements

### Requirement: Leave group button
A group's shop SHALL show a Leave group button, also worked by the L key. It is not shown in solo, during a run, or while your cannon layout popup is open, and L does nothing while a text field has focus. Leaving takes you back to the start screen and lobby with your name kept. The group stays in the list with its bank, and you can join it again.

#### Scenario: Leaving to the lobby
- **WHEN** "Ana" presses Leave group in group "Friday"'s shop
- **THEN** Ana sees the start screen and lobby with "Ana" in the name field, and "Friday" is listed with one member fewer

#### Scenario: Shortcut key
- **WHEN** a member presses L in the group shop with the cannon layout popup closed
- **THEN** they leave the group as with the button

#### Scenario: Not during a run
- **WHEN** a group run is being played
- **THEN** no Leave group button is shown and L does nothing

#### Scenario: Not in solo
- **WHEN** a solo player is in the shop
- **THEN** no Leave group button is shown and L does nothing

#### Scenario: Joining again
- **WHEN** a member leaves "Friday", which has 900 coins, and then joins "Friday" again
- **THEN** they are back in its shop and the wallet still holds 900 coins
