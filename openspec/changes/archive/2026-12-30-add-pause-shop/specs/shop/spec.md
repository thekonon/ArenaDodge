## MODIFIED Requirements

### Requirement: Resetting progress
In solo, pressing R in the shop, with the cannon layout closed, SHALL ask for confirmation, and pressing R again while still in the shop SHALL reset the wallet to 0 coins, every upgrade to level 0, and remove every cannon. Leaving the shop before confirming SHALL cancel the request. In a group's shop, R does nothing and no reset hint is shown, so no member can wipe the shared bank. In the pause shop (see `pause-shop`), R likewise does nothing and no reset hint is shown.

#### Scenario: Confirmed reset
- **WHEN** the player presses R and then R again in the shop
- **THEN** the wallet holds 0 coins, every upgrade is at level 0, and no cannon is owned

#### Scenario: Single press does not reset
- **WHEN** the player presses R once and then starts the next run
- **THEN** the wallet and upgrades are unchanged

#### Scenario: No reset in a group
- **WHEN** a group member presses R twice in the group shop
- **THEN** the group's wallet and upgrades are unchanged

#### Scenario: No reset while paused
- **WHEN** a solo player presses R twice in the pause shop
- **THEN** the wallet and upgrades are unchanged and no reset hint is shown
