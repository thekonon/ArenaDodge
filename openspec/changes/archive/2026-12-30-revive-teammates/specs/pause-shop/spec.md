## ADDED Requirements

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

## MODIFIED Requirements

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
