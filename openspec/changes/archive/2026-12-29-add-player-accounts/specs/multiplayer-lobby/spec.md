# Spec Delta

## MODIFIED Requirements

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
