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
- **THEN** the score goes up by the usual 100 for the wave

#### Scenario: Enemies gone but the boss is alive
- **WHEN** the last usual enemy of wave 5 is destroyed while the boss is still alive
- **THEN** the time left is not changed

## ADDED Requirements

### Requirement: Boss waves wait for the boss
In a boss wave, the wave timer SHALL stop while the boss is alive, so the wave never ends on time while the boss lives. When the boss dies, the time left SHALL be set to exactly 3 seconds, whatever enemies remain, and the next wave starts after those 3 seconds. Enemies still alive then are removed as at the start of any wave.

#### Scenario: Boss survives past 15 seconds
- **WHEN** 40 seconds have passed in wave 5 and the boss is still alive
- **THEN** wave 5 is still in progress

#### Scenario: Boss killed
- **WHEN** the boss of wave 5 is killed while 4 usual enemies are still alive
- **THEN** wave 6 begins 3 seconds later and those 4 enemies are removed
