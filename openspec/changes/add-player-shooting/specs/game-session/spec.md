# Spec Delta

## MODIFIED Requirements

### Requirement: Scoring
During a run, the score SHALL go up by 10 points for each whole second of game time survived, by 100 points each time a wave ends and the next one begins, and by 25 points for each enemy destroyed by a bullet. Enemies removed in other ways (a shield absorbing the hit, or a wave ending) score nothing.

#### Scenario: Surviving the first wave
- **WHEN** the player survives the full 15 seconds of wave 1 and wave 2 begins
- **THEN** the score is 250 (150 for time plus 100 for the wave)

#### Scenario: Shooting enemies
- **WHEN** the player shoots 3 enemies within the first 5 seconds of a run
- **THEN** the score after 5 seconds is 125 (50 for time plus 75 for kills)

#### Scenario: Shield kills score nothing
- **WHEN** a shielded player's shield absorbs an enemy hit
- **THEN** the score does not go up for that enemy

### Requirement: Game over and restart
The game-over screen SHALL show the final score and the wave reached, with the prompt "Press Space to restart". Pressing Space or Enter SHALL start a brand-new run with everything reset.

#### Scenario: Restarting
- **WHEN** the player presses Space on the game-over screen
- **THEN** a new run starts with score 0, wave 1, no enemies from the last run, no bullets, no pickup in the arena and no shield
