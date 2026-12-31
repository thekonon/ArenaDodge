# Spec Delta

## MODIFIED Requirements

### Requirement: Cannon Speed upgrade
Cannon Speed SHALL have levels 0 to 4, and buying level N SHALL cost 400 × N coins (400, 800, 1,200 and 1,600). It sets how often every owned cannon fires: on every 5th main-gun shot at level 0, every 4th at level 1, every 3rd at level 2, every 2nd at level 3, and every shot at level 4. It can be bought only while at least one cannon is owned. At level 4 it cannot be bought any further.

#### Scenario: Price of level 1
- **WHEN** Cannon Speed is at level 0 and 1 cannon is owned
- **THEN** its next level costs 400 coins

#### Scenario: Buying Cannon Speed
- **WHEN** the wallet holds 1,000 coins, 1 cannon is owned, Cannon Speed is at level 1, and the player presses 6
- **THEN** Cannon Speed becomes level 2 and the wallet holds 200 coins

#### Scenario: Maxed
- **WHEN** Cannon Speed is at level 4 and the player presses 6
- **THEN** nothing changes and the shop shows it as MAX

#### Scenario: Bought before any cannon
- **WHEN** no cannon is owned, the wallet holds 400 coins, and the player presses 6 or taps the Cannon Speed row
- **THEN** Cannon Speed stays at level 0 and the wallet still holds 400 coins

## ADDED Requirements

### Requirement: Cannon Speed row without a cannon
While no cannon is owned and Cannon Speed is below level 4, its shop row SHALL show "needs a cannon" in grey instead of a price, in every shop. Its key, name, level and current firing rate stay visible, without the next level's rate. Levels bought before this rule are kept, and take effect once a cannon is owned.

#### Scenario: New player
- **WHEN** a player without a cannon opens the shop
- **THEN** row 6 shows Cannon Speed at level 0 of 4 with "needs a cannon" and no price

#### Scenario: First cannon bought
- **WHEN** the player then buys their first cannon
- **THEN** row 6 shows the price of 400 coins at once and can be bought

#### Scenario: Unlocked for the group
- **WHEN** a member of a group without cannons buys the first cannon
- **THEN** every member sees the price in row 6, and any of them can buy it

#### Scenario: Levels from an older save
- **WHEN** a save with Cannon Speed at level 2 and no cannon is loaded
- **THEN** Cannon Speed stays at level 2, its row shows "needs a cannon", and the first cannon bought fires on every 3rd shot
