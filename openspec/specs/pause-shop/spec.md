# pause-shop Specification

## Purpose

Lets a player stop a run in the middle, spend the coins earned so far in the shop, and continue the same run, alone or with a group.

## Requirements

### Requirement: Pausing into the shop
During a run, pressing P SHALL pause the run and open the pause shop over it: a shop screen of its own, titled "Paused", which resumes the run instead of starting a new one. While paused, no game time passes: enemies, shooters, the boss, every shot, grenades, pickups, the wave timer, boosts and invulnerability all stand still. P does nothing on the start screen or in the shop that opens after a run ends.

#### Scenario: P opens the shop mid-run
- **WHEN** the player presses P in wave 3 with a score of 420
- **THEN** the shop opens, titled "Paused", and the run stands still behind it

#### Scenario: Nothing moves while paused
- **WHEN** the run is paused for 10 seconds
- **THEN** every enemy, shot and timer is exactly where it was when the pause started

#### Scenario: No pause outside a run
- **WHEN** the player presses P on the start screen or in the shop after a death
- **THEN** nothing changes

### Requirement: Spending the score so far
Pausing SHALL bank the run's score so far into the wallet, and the pause shop shows that coins total. When the run ends, only the score earned since the last pause SHALL be added, so every point is banked exactly once. The shop after the run still shows the whole run's score as coins earned. An account's total is credited once, with the full score, when the run ends.

#### Scenario: Banking on pause
- **WHEN** the player pauses with a score of 420 and 100 coins in the wallet
- **THEN** the wallet holds 520 coins

#### Scenario: No double banking
- **WHEN** the player pauses at 420, resumes, and the run ends at 900
- **THEN** the wallet has gained exactly 900 coins over the run (420 at the pause, 480 at the end), and the end shop shows 900 coins earned

#### Scenario: Several pauses
- **WHEN** the player pauses at 200, resumes, pauses at 500, resumes, and dies at 600
- **THEN** the wallet has gained exactly 600 coins

### Requirement: Shopping while paused
In the pause shop the player SHALL be able to buy upgrades with keys 1 to 6, buy a turret or a wall with 7 or 8, and open the cannon layout with C, as in the shop after a run. Upgrades take effect as soon as the run continues. Reset progress (R) does nothing, and no reset hint is shown.

#### Scenario: Faster at once
- **WHEN** the player pauses, buys Attack Speed level 1, and resumes
- **THEN** the very next shots fire at the level-1 rate

#### Scenario: A new cannon joins in
- **WHEN** the player pauses, buys a cannon, and resumes
- **THEN** the character fires from the new cannon from then on

#### Scenario: No reset while paused
- **WHEN** the player presses R twice in the pause shop
- **THEN** the wallet and upgrades are unchanged

### Requirement: Resuming the run
In solo, pressing P, Space or Enter in the pause shop, with the cannon layout closed, SHALL continue the same run exactly where it stopped: same wave, score, enemies, shots, positions and timers. Presses in the first 0.5 seconds after pausing are ignored, as in the shop. The pause shop's prompt reads "Press P or Space to resume".

#### Scenario: Continuing
- **WHEN** the player pauses in wave 4 and presses Space 2 seconds later
- **THEN** the run continues in wave 4 with the same score, enemies and time left in the wave

#### Scenario: P twice quickly
- **WHEN** the player presses P and then P again 0.2 seconds later
- **THEN** the run stays paused

#### Scenario: Not a new run
- **WHEN** the player resumes from the pause shop
- **THEN** the score, wave and enemies are not reset

### Requirement: Pausing a group run
In a group run, any member pressing P SHALL pause the run for the whole group, and every member sees the group's pause shop, where buying works as in the group's shop (see `co-op-play`, "Group shop"). Each member marks themselves ready with P, Space or Enter, and the run continues when every connected member is ready, never in the first 0.5 seconds. The prompt reads "Press P or Space when ready".

#### Scenario: Everyone must be ready
- **WHEN** a member who is out or only watching has not marked ready
- **THEN** the run stays paused

#### Scenario: No leaving during a pause
- **WHEN** a group run is paused
- **THEN** the Leave button stays hidden, as during a run

#### Scenario: One member pauses everyone
- **WHEN** one of three members presses P during a group run
- **THEN** the run stops for all three and each sees the pause shop

#### Scenario: Waiting for everyone to resume
- **WHEN** 2 of 3 connected members are ready in the pause shop
- **THEN** the run stays paused until the third is ready

#### Scenario: Shared spending
- **WHEN** a group run pauses with a team score of 600
- **THEN** the group's wallet gains 600 coins, which any member can spend

### Requirement: Pause in the help line
The keyboard help line on the start screen SHALL name P as "Pause and shop: P".

#### Scenario: Help line
- **WHEN** the start screen is shown with the keyboard
- **THEN** its help line includes "Pause and shop: P"
