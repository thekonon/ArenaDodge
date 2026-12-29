## MODIFIED Requirements

### Requirement: Start screen
When the page loads, the game SHALL show a start screen with the game's title, the prompt "Press Space to start" and the lobby (see `multiplayer-lobby`). No game time passes until the player chooses Play solo or presses Space or Enter while no lobby text field has focus, which starts a solo run, or until they create or join a group.

#### Scenario: Starting the first run
- **WHEN** the player presses Space on the start screen
- **THEN** a run starts with the character in the centre, wave 1 beginning and a score of 0

#### Scenario: Typing a name
- **WHEN** the player types a name containing a space into the lobby's name field
- **THEN** no run starts

### Requirement: Touching an enemy ends the run
Two objects SHALL count as touching when their circles overlap. If an unshielded player touches an enemy, the boss or a boss shot outside the post-shield safety window, that player SHALL be out of the run. When no player is left in the run, the run SHALL end at once and the game SHALL switch to the shop screen. In solo the only player being out ends the run.

#### Scenario: Caught by an enemy
- **WHEN** an unshielded player's circle overlaps an enemy's circle
- **THEN** the run ends and the shop screen appears

#### Scenario: Near miss
- **WHEN** an enemy passes close to the player without the circles overlapping
- **THEN** the run continues

#### Scenario: Hit by a boss shot
- **WHEN** a boss shot touches an unshielded player
- **THEN** the run ends and the shop screen appears

#### Scenario: Caught by the boss
- **WHEN** an unshielded player touches the boss
- **THEN** the run ends and the shop screen appears
