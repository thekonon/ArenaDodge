# Spec Delta

## MODIFIED Requirements

### Requirement: HUD
While a run is in progress, the game SHALL show the current score, the current wave number, whether the player is shielded, and the number of whole seconds until the next wave starts, rounded up (from 15 down to 1). During the final 3 seconds before the next wave, the countdown SHALL be shown in a warning colour that differs from the rest of the HUD text.

#### Scenario: HUD updates
- **WHEN** the player collects a Shield during wave 2
- **THEN** the HUD shows wave 2, the current score, and that the shield is active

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
