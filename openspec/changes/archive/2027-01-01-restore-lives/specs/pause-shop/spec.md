## MODIFIED Requirements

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
