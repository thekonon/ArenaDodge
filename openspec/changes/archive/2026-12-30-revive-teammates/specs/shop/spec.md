## ADDED Requirements

### Requirement: Revive row
A group's pause shop SHALL show a third labelled group, "Team", under the Wall row, with one row: 9 Revive. It names the player it would bring back and shows the price, or "nobody is out" instead of a price. Neither the label nor the row is shown in solo or in the shop after a run.

#### Scenario: Someone is out
- **WHEN** a group run is paused while Cy is out
- **THEN** the "Team" label and row 9, "Revive Cy" for 10,000 coins, are shown under the Wall row

#### Scenario: Nobody to revive
- **WHEN** a group run is paused and every player is still in the run
- **THEN** row 9 shows "nobody is out"

#### Scenario: Not after a run
- **WHEN** a group's shop opens after a run
- **THEN** there is no "Team" label and no row 9

## MODIFIED Requirements

### Requirement: Opening the cannon layout
While at least one cannon is owned, pressing C in the shop SHALL open the cannon layout popup over the shop, and pressing C or Esc while it is open SHALL close it. While the popup is open, keys 1 to 9, R, Space and Enter SHALL do nothing. With no cannon owned, C does nothing.

#### Scenario: Opening
- **WHEN** 2 cannons are owned and the player presses C in the shop
- **THEN** the cannon layout popup opens, showing both cannons

#### Scenario: Space is ignored while open
- **WHEN** the popup is open and the player presses Space
- **THEN** the popup stays open and the next run does not start

#### Scenario: Closing
- **WHEN** the popup is open and the player presses Esc
- **THEN** the popup closes and the shop works as before

#### Scenario: No cannons
- **WHEN** no cannon is owned and the player presses C
- **THEN** nothing happens

### Requirement: Shop rows in groups
The shop SHALL list its rows in two labelled groups, each row with its key:
- "Upgrades": 1 Extra Life, 2 Movement Speed, 3 Attack Speed, 4 Piercing, 5 Cannons, 6 Cannon Speed;
- "Placeable": 7 Turret, 8 Wall.

The "C: cannon layout" hint is shown under the Cannons row. The same rows, groups and keys are shown in the shop after a run and in the pause shop; a group's pause shop adds one more (see "Revive row").

#### Scenario: Groups in order
- **WHEN** the shop opens
- **THEN** the "Upgrades" label is followed by rows 1 to 6 in the order above, and the "Placeable" label by rows 7 and 8

#### Scenario: Same in the pause shop
- **WHEN** a solo player pauses into the shop
- **THEN** the rows, groups and keys are the same as in the shop after a run
