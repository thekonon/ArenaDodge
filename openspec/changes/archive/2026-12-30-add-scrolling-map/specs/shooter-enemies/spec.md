## MODIFIED Requirements

### Requirement: Shooters in a wave
From wave 3, max(1, floor(T / 4)) of a wave's T enemies SHALL be shooters and the rest close-combat enemies; waves 1–2 have no shooters. Shooters spawn like other enemies (see `enemy-waves`, "Wave spawning"): at least 200 units from every player still in the run, just off-screen on Divide. A shooter takes min(4, 1 + floor((N − 3) / 4)) bullet hits in wave N: 1 in waves 3–6, 2 in 7–10, 3 in 11–14 and 4 from wave 15. Each hit scores like a hit on any enemy.

#### Scenario: Wave 3
- **WHEN** wave 3 starts in solo
- **THEN** 8 enemies are in the arena: 2 shooters and 6 close-combat enemies

#### Scenario: No shooters early
- **WHEN** wave 2 starts
- **THEN** no shooter is in the arena

#### Scenario: Tougher later
- **WHEN** a shooter of wave 7 is hit once
- **THEN** it stays in the arena, and a second hit destroys it
