## ADDED Requirements

### Requirement: Cannon Speed upgrade
Cannon Speed SHALL have levels 0 to 4, and buying level N SHALL cost 400 × N coins (400, 800, 1,200 and 1,600). It sets how often every owned cannon fires: on every 5th main-gun shot at level 0, every 4th at level 1, every 3rd at level 2, every 2nd at level 3, and every shot at level 4. It can be bought before any cannon is owned. At level 4 it cannot be bought any further.

#### Scenario: Price of level 1
- **WHEN** Cannon Speed is at level 0
- **THEN** its next level costs 400 coins

#### Scenario: Buying Cannon Speed
- **WHEN** the wallet holds 1,000 coins, Cannon Speed is at level 1, and the player presses 5
- **THEN** Cannon Speed becomes level 2 and the wallet holds 200 coins

#### Scenario: Maxed
- **WHEN** Cannon Speed is at level 4 and the player presses 5
- **THEN** nothing changes and the shop shows it as MAX

#### Scenario: Bought before any cannon
- **WHEN** no cannon is owned, the wallet holds 400 coins, and the player presses 5
- **THEN** Cannon Speed becomes level 1, and the first cannon bought later fires on every 4th shot

## MODIFIED Requirements

### Requirement: Buying an upgrade
In the shop, with the cannon layout closed, pressing 1 SHALL try to buy the next Movement Speed level, 2 the next Attack Speed level, 3 the next Piercing level, 4 the next cannon, and 5 the next Cannon Speed level. A purchase succeeds only if there is something left to buy and the wallet holds at least the price. A successful purchase takes the price from the wallet and raises that upgrade by one level, or adds the next cannon. Otherwise nothing changes.

#### Scenario: Affordable purchase
- **WHEN** the wallet holds 500 coins, Movement Speed is at level 1, and the player presses 1
- **THEN** Movement Speed becomes level 2 and the wallet holds 200 coins

#### Scenario: Not enough coins
- **WHEN** the wallet holds 100 coins, Attack Speed is at level 0, and the player presses 2
- **THEN** Attack Speed stays at level 0 and the wallet still holds 100 coins

#### Scenario: Buying at MAX
- **WHEN** Movement Speed is at level 5 and the player presses 1
- **THEN** nothing changes

#### Scenario: Buying Piercing
- **WHEN** the wallet holds 400 coins, Piercing is at level 0, and the player presses 3
- **THEN** Piercing becomes level 1 and the wallet holds 100 coins

### Requirement: Opening the cannon layout
While at least one cannon is owned, pressing C in the shop SHALL open the cannon layout popup over the shop, and pressing C or Esc while it is open SHALL close it. While the popup is open, keys 1 to 5, R, Space and Enter SHALL do nothing. With no cannon owned, C does nothing.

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
