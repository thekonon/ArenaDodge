# Spec Delta

## MODIFIED Requirements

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
