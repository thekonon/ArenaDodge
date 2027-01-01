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
In the pause shop the player SHALL be able to buy upgrades with keys 1 to 6, buy a turret or a wall with 7 or 8, restore their lives with 0 (see `player-lives`), and open the cannon layout with C, as in the shop after a run. Upgrades take effect as soon as the run continues. Reset progress (R) does nothing, and no reset hint is shown.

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
In a group run, any member pressing P SHALL pause the run for the whole group, and every member sees the group's pause shop, where buying works as in the group's shop (see `co-op-play`, "Group shop"). Players still in the run mark themselves ready with P, Space or Enter, and the run continues when all of them are ready, never in the first 0.5 seconds. Members who are out or only watching are not waited for.

#### Scenario: Everyone must be ready
- **WHEN** a player still in the run has not marked ready
- **THEN** the run stays paused

#### Scenario: Not waiting for a player who is out
- **WHEN** Ana and Bo are in the run and ready, and Cy is out
- **THEN** the run continues without Cy doing anything

#### Scenario: Not waiting for a watcher
- **WHEN** every player in the run is ready and a member who joined during the run is watching
- **THEN** the run continues

#### Scenario: Next run still waits for all
- **WHEN** the run has ended and one member has not marked ready
- **THEN** the next run does not start

#### Scenario: No leaving during a pause
- **WHEN** a group run is paused
- **THEN** the Leave button stays hidden, as during a run

#### Scenario: One member pauses everyone
- **WHEN** one of three members presses P during a group run
- **THEN** the run stops for all three and each sees the pause shop

#### Scenario: Waiting for everyone to resume
- **WHEN** 2 of 3 players still in the run are ready in the pause shop
- **THEN** the run stays paused until the third is ready

#### Scenario: Shared spending
- **WHEN** a group run pauses with a team score of 600
- **THEN** the group's wallet gains 600 coins, which any member can spend

### Requirement: Pause in the help line
The keyboard help line on the start screen SHALL name P as "Pause and shop: P".

#### Scenario: Help line
- **WHEN** the start screen is shown with the keyboard
- **THEN** its help line includes "Pause and shop: P"

### Requirement: Ready prompt in a paused group run
The pause shop's prompt SHALL read "Press P or Space when ready" for a player still in the run and, once they are ready, say how many players it is still waiting for, counting only players in the run. A member who is out or watching sees "Waiting for the players in the run" instead, and P, Space and Enter do nothing for them. The list of names shows who is ready, out or watching.

#### Scenario: Counting only players in the run
- **WHEN** Ana is ready, Bo is in the run but not ready, and Cy is out
- **THEN** Ana's prompt says it is waiting for 1 player

#### Scenario: The prompt when out
- **WHEN** Cy, who is out, looks at the pause shop
- **THEN** it reads "Waiting for the players in the run", and Cy is marked "out" in the list of names

### Requirement: Reviving a teammate
In a group's pause shop, key 9 SHALL revive the player who has been out longest for 10,000 coins from the shared wallet; players who went out at the same moment are revived in slot order. Any member can buy it, including a player who is out. Nothing happens if nobody is out or the wallet holds less. Members who joined during the run can't be revived. There is no limit on revives in a run.

#### Scenario: Reviving
- **WHEN** Cy is out, the wallet holds 12,000 coins, and Ana presses 9
- **THEN** Cy is back in the run and the wallet holds 2,000 coins

#### Scenario: Longest out first
- **WHEN** Bo went out in wave 4 and Cy in wave 6, and Ana presses 9 once with 15,000 coins
- **THEN** Bo is back, Cy is still out, and the wallet holds 5,000 coins

#### Scenario: Reviving yourself
- **WHEN** Cy is out, the wallet holds 10,000 coins, and Cy presses 9
- **THEN** Cy is back in the run and the wallet is empty

#### Scenario: Not enough coins
- **WHEN** Cy is out, the wallet holds 9,999 coins, and Ana presses 9
- **THEN** nothing changes

#### Scenario: Two members at once
- **WHEN** only Cy is out, the wallet holds 25,000 coins, and Ana and Bo press 9 at the same moment
- **THEN** Cy is revived once and the wallet holds 15,000 coins

#### Scenario: Only in a group's pause shop
- **WHEN** a player presses 9 in the shop after a run, or in solo
- **THEN** nothing changes

### Requirement: Coming back after a revive
A revived player SHALL be back in the run at once, with 1 life, where a teammate still in the run stands: the buyer, or the one with the lowest slot if the buyer is out. They can't be hurt for the first 2 seconds of game time after the run resumes. They have no shield or boosts, and keep the grenades, laser and turrets they held. The group then waits for their ready mark before the run continues.

#### Scenario: Back with one life
- **WHEN** Extra Life is at level 2 and Cy is revived
- **THEN** Cy has 1 life of 3

#### Scenario: Next to the buyer
- **WHEN** Ana, who is in the run, revives Cy
- **THEN** Cy appears where Ana stands, not where Cy was hit

#### Scenario: Safe at first
- **WHEN** an enemy touches Cy 1 second after the run resumes
- **THEN** nothing happens to Cy

#### Scenario: Waiting for the revived player
- **WHEN** Ana is ready and then Bo revives Cy and marks ready
- **THEN** the run stays paused until Cy is ready too
