## ADDED Requirements

### Requirement: Restore lives row
Every pause shop SHALL show the row "0 Restore lives" in the group "Lives". It shows the player's lives and maximum, and the price for all that are missing. Without missing lives it says "none missing" instead of a price, and for a member who is out or watching "not in the run". The shop after a run doesn't show it. In every pause shop all rows, labels, the prompt and the names fit on the screen without overlapping, also on a phone.

#### Scenario: Lives missing
- **WHEN** a player with 1 life of 4 pauses
- **THEN** row 0 shows 1/4 and 3,000 coins

#### Scenario: Nothing missing
- **WHEN** a player with 1 life of 1 pauses
- **THEN** row 0 says "none missing"

#### Scenario: Each sees their own
- **WHEN** a group pauses while Ana has 1 life of 3 and Bo 3 of 3
- **THEN** Ana's row 0 shows 2,000 coins and Bo's "none missing"

#### Scenario: Not after a run
- **WHEN** the shop opens after a run
- **THEN** there is no row 0

## MODIFIED Requirements

### Requirement: Shop rows in groups
The shop SHALL list its rows in labelled groups, each row with its key:
- "Upgrades": 1 Extra Life, 2 Movement Speed, 3 Attack Speed, 4 Piercing, 5 Cannons, 6 Cannon Speed;
- "Placeable": 7 Turret, 8 Wall.

The "C: cannon layout" hint is shown under the Cannons row. These rows, groups and keys are the same in the shop after a run and in the pause shop. The pause shop adds a third group, "Lives", under them: 9 Revive (only in a group) and 0 Restore lives.

#### Scenario: Groups in order
- **WHEN** the shop opens
- **THEN** the "Upgrades" label is followed by rows 1 to 6 in the order above, and the "Placeable" label by rows 7 and 8

#### Scenario: Same in the pause shop
- **WHEN** a solo player pauses into the shop
- **THEN** rows 1 to 8, their groups and keys are the same as in the shop after a run, and the "Lives" label with row 0 follows

### Requirement: Revive row
A group's pause shop SHALL show row 9, Revive, as the first row of the group "Lives". It names the player it would bring back and shows the price, or "nobody is out" instead of a price. The row is not shown in solo or in the shop after a run.

#### Scenario: Someone is out
- **WHEN** a group run is paused while Cy is out
- **THEN** the "Lives" label and row 9, "Revive Cy" for 10,000 coins, are shown under the Wall row

#### Scenario: Nobody to revive
- **WHEN** a group run is paused and every player is still in the run
- **THEN** row 9 shows "nobody is out"

#### Scenario: Not after a run
- **WHEN** a group's shop opens after a run
- **THEN** there is no "Lives" label and no row 9
