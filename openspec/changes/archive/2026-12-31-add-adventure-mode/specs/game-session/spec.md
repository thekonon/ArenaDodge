# Spec Delta

## MODIFIED Requirements

### Requirement: Start screen
When the page loads, the game SHALL show a start screen with the game's title, the prompt "Press Space to start" ("Tap Play solo to start" in touch mode) and the lobby (see `multiplayer-lobby`). No game time passes until the player chooses Play solo or presses Space or Enter while no lobby text field has focus, which starts the selected mode solo, or until they create or join a group.

#### Scenario: Starting the first run
- **WHEN** the player presses Space on the start screen with Survival selected
- **THEN** a run starts with the character at the map's start point, wave 1 beginning and a score of 0

#### Scenario: Typing a name
- **WHEN** the player types a name containing a space into the lobby's name field
- **THEN** no run starts

#### Scenario: Touch prompt
- **WHEN** the start screen is shown in touch mode
- **THEN** it says "Tap Play solo to start"

#### Scenario: Starting an adventure
- **WHEN** the player presses Space on the start screen with Adventure selected
- **THEN** a solo adventure starts
