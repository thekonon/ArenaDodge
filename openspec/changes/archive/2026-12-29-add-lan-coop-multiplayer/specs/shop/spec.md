## MODIFIED Requirements

### Requirement: Starting the next run from the shop
In solo, pressing Space or Enter in the shop SHALL start a brand-new run with everything reset except the wallet and upgrade levels. In a group, Space or Enter marks the member ready instead, and the run starts as in "Group shop". Start presses SHALL be ignored for the first 0.5 seconds after the shop opens, so a player still pressing Space when they die does not skip the shop by accident.

#### Scenario: Restarting
- **WHEN** the player presses Space in the shop after the first 0.5 seconds
- **THEN** a new run starts with score 0, wave 1, no enemies from the last run, no bullets, no pickup in the arena, no shield and no active boosts, while the wallet and upgrade levels stay as they were

#### Scenario: Mashing Space through death
- **WHEN** the player presses Space 0.2 seconds after the shop opens
- **THEN** the shop stays open

### Requirement: Resetting progress
In solo, pressing R in the shop, with the cannon layout closed, SHALL ask for confirmation, and pressing R again while still in the shop SHALL reset the wallet to 0 coins, every upgrade to level 0, and remove every cannon. Leaving the shop before confirming SHALL cancel the request. In a group's shop, R does nothing and no reset hint is shown, so no member can wipe the shared bank.

#### Scenario: Confirmed reset
- **WHEN** the player presses R and then R again in the shop
- **THEN** the wallet holds 0 coins, every upgrade is at level 0, and no cannon is owned

#### Scenario: Single press does not reset
- **WHEN** the player presses R once and then starts the next run
- **THEN** the wallet and upgrades are unchanged

#### Scenario: No reset in a group
- **WHEN** a group member presses R twice in the group shop
- **THEN** the group's wallet and upgrades are unchanged
