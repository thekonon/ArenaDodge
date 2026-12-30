## MODIFIED Requirements

### Requirement: Timed waves
A run SHALL be split into waves that each last 15 seconds of game time. Wave 1 starts as soon as the run starts. When a wave's 15 seconds end, the next wave starts at once and the wave number goes up by one. If every enemy of the current wave is gone (shot, or removed by a shield) and no boss is alive while more than 3 seconds remain, the time left SHALL drop to exactly 3 seconds. If 3 seconds or less remain, the wave's time is not changed.

#### Scenario: First wave
- **WHEN** a run starts
- **THEN** wave 1 begins immediately

#### Scenario: Advancing to the next wave
- **WHEN** 15 seconds of game time pass in wave 2
- **THEN** wave 3 begins

#### Scenario: Clearing a wave early
- **WHEN** the player destroys the last enemy of wave 2 after 5 seconds of the wave
- **THEN** the HUD shows 3 seconds until the next wave in the warning colour, and wave 3 begins 3 seconds later, 8 seconds into wave 2

#### Scenario: Cleared with little time left
- **WHEN** the last enemy of a wave is destroyed with 2 seconds of the wave remaining
- **THEN** the next wave still begins 2 seconds later

#### Scenario: Shield removes the last enemy
- **WHEN** a shield absorbs the last enemy of a wave with 10 seconds remaining
- **THEN** the time left drops to 3 seconds

#### Scenario: Wave bonus still paid
- **WHEN** a wave is cleared early and the next wave begins
- **THEN** the score goes up by the usual 60 for the wave

#### Scenario: Enemies gone but the boss is alive
- **WHEN** the last usual enemy of wave 5 is destroyed while the boss is still alive
- **THEN** the time left is not changed
