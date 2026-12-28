# game-session Specification

## Purpose

Defines the lifecycle of a run (start screen, playing, game over, restart), what ends a run, how the score is earned, and what the on-screen HUD shows.

## Requirements

### Requirement: Start screen
When the page loads, the game SHALL show a start screen with the game's title and the prompt "Press Space to start". No game time passes until the player presses Space or Enter, which starts a run.

#### Scenario: Starting the first run
- **WHEN** the player presses Space on the start screen
- **THEN** a run starts with the character in the centre, wave 1 beginning and a score of 0

### Requirement: Touching an enemy ends the run
Two objects SHALL count as touching when their circles overlap. If an unshielded player touches an enemy outside the post-shield safety window, the run SHALL end at once and the game SHALL switch to the game-over screen.

#### Scenario: Caught by an enemy
- **WHEN** an unshielded player's circle overlaps an enemy's circle
- **THEN** the run ends and the game-over screen appears

#### Scenario: Near miss
- **WHEN** an enemy passes close to the player without the circles overlapping
- **THEN** the run continues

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

### Requirement: HUD
While a run is in progress, the game SHALL show the current score, the current wave number, whether the player is shielded, each active boost with its whole seconds remaining rounded up, and the number of whole seconds until the next wave starts, rounded up (from 15 down to 1). During the final 3 seconds before the next wave, the countdown SHALL be shown in a warning colour that differs from the rest of the HUD text.

#### Scenario: HUD updates
- **WHEN** the player collects a Shield during wave 2
- **THEN** the HUD shows wave 2, the current score, and that the shield is active

#### Scenario: Active boosts are shown
- **WHEN** Rapid Fire has 6.5 seconds remaining and Speed Boost is not active
- **THEN** the HUD shows Rapid Fire with 7 seconds remaining, and does not show Speed Boost

#### Scenario: Boost disappears from the HUD when it ends
- **WHEN** an active boost's time runs out
- **THEN** the HUD no longer shows that boost

#### Scenario: Countdown at the start of a wave
- **WHEN** a wave has just begun
- **THEN** the HUD shows 15 seconds until the next wave

#### Scenario: Countdown rounds up
- **WHEN** 7.5 seconds of the current wave have passed
- **THEN** the HUD shows 8 seconds until the next wave

#### Scenario: Final second
- **WHEN** 14.5 seconds of the current wave have passed
- **THEN** the HUD shows 1 second until the next wave, never 0

#### Scenario: Warning colour in the last 3 seconds
- **WHEN** 3 or fewer seconds remain until the next wave
- **THEN** the countdown is shown in the warning colour

#### Scenario: Normal colour earlier in the wave
- **WHEN** more than 3 seconds remain until the next wave
- **THEN** the countdown is shown in the normal HUD colour

#### Scenario: Countdown restarts with each wave
- **WHEN** wave 2 ends and wave 3 begins
- **THEN** the HUD shows 15 seconds until the next wave

### Requirement: Game over and restart
The game-over screen SHALL show the final score and the wave reached, with the prompt "Press Space to restart". Pressing Space or Enter SHALL start a brand-new run with everything reset.

#### Scenario: Restarting
- **WHEN** the player presses Space on the game-over screen
- **THEN** a new run starts with score 0, wave 1, no enemies from the last run, no bullets, no pickup in the arena, no shield and no active boosts

### Requirement: Same speed on every display
How fast the game runs SHALL be the same whatever the display's frame rate. While the browser tab is hidden, the game SHALL not advance, and coming back to the tab SHALL not make the game jump ahead.

#### Scenario: High refresh rate display
- **WHEN** the game is played on a 144 Hz display
- **THEN** enemies and the player move at the same speed as on a 60 Hz display

#### Scenario: Returning to the tab
- **WHEN** the player switches back to the tab after 30 seconds away
- **THEN** the game picks up where it was, without jumping 30 seconds ahead
