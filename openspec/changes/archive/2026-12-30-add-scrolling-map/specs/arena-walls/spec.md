## MODIFIED Requirements

### Requirement: Wall waves
On maps that have random wave walls, waves 2, 5, 8, 11 and every third wave after them SHALL have walls; Divide has none, only its fixed walls (see `game-maps`). A new random layout appears when such a wave starts and disappears when the next wave starts; other waves have no walls. A run always starts without walls. In a group every member sees the same walls.

#### Scenario: Walls on wave 2
- **WHEN** wave 2 starts
- **THEN** walls appear in the arena

#### Scenario: Gone on the next wave
- **WHEN** wave 3 starts after a wave with walls
- **THEN** the arena has no walls

#### Scenario: Fresh layout
- **WHEN** wave 5 starts
- **THEN** it has walls, laid out anew rather than copied from wave 2

#### Scenario: No walls on other waves
- **WHEN** waves 1, 3, 4, 6 or 7 are in progress
- **THEN** the arena has no walls

#### Scenario: Not on Divide
- **WHEN** wave 2 starts on Divide
- **THEN** no random walls appear; the map's fixed walls stay
