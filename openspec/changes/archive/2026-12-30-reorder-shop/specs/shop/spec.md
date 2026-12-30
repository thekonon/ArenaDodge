## ADDED Requirements

### Requirement: Shop rows in groups
The shop SHALL list its rows in two labelled groups, each row with its key:
- "Upgrades": 1 Extra Life, 2 Movement Speed, 3 Attack Speed, 4 Piercing, 5 Cannons, 6 Cannon Speed;
- "Placeable": 7 Turret, 8 Wall.

The "C: cannon layout" hint is shown under the Cannons row. The same rows, groups and keys are shown in the shop after a run and in the pause shop.

#### Scenario: Groups in order
- **WHEN** the shop opens
- **THEN** the "Upgrades" label is followed by rows 1 to 6 in the order above, and the "Placeable" label by rows 7 and 8

#### Scenario: Same in the pause shop
- **WHEN** the player pauses into the shop
- **THEN** the rows, groups and keys are the same as in the shop after a run

## MODIFIED Requirements

### Requirement: Buying an upgrade
In the shop, with the cannon layout closed, pressing 1 SHALL try to buy the next Extra Life level, 2 the next Movement Speed level, 3 the next Attack Speed level, 4 the next Piercing level, 5 the next cannon, and 6 the next Cannon Speed level. A purchase succeeds only if there is something left to buy and the wallet holds at least the price. A successful purchase takes the price from the wallet and raises that upgrade by one level, or adds the next cannon. Otherwise nothing changes.

#### Scenario: Affordable purchase
- **WHEN** the wallet holds 500 coins, Movement Speed is at level 1, and the player presses 2
- **THEN** Movement Speed becomes level 2 and the wallet holds 200 coins

#### Scenario: Not enough coins
- **WHEN** the wallet holds 100 coins, Attack Speed is at level 0, and the player presses 3
- **THEN** Attack Speed stays at level 0 and the wallet still holds 100 coins

#### Scenario: Buying at MAX
- **WHEN** Movement Speed is at level 5 and the player presses 2
- **THEN** nothing changes

#### Scenario: Buying Piercing
- **WHEN** the wallet holds 400 coins, Piercing is at level 0, and the player presses 4
- **THEN** Piercing becomes level 1 and the wallet holds 100 coins

#### Scenario: Old key for Movement Speed
- **WHEN** the wallet holds 500 coins, Movement Speed is at level 1, Extra Life is at level 0, and the player presses 1
- **THEN** Extra Life becomes level 1, Movement Speed stays at level 1, and the wallet holds 100 coins

### Requirement: Cannons upgrade
The player SHALL be able to own up to 4 cannons, bought one at a time with key 5. Cannon 1 is the former Side Gun. The cannons cost 500, 750, 1,000 and 1,250 coins in order, and start at 180°, 90°, 270° and 45° from the aim respectively. Once all 4 are owned, the shop shows the cannons as MAX.

#### Scenario: Buying the Side Gun
- **WHEN** the wallet holds 700 coins, no cannon is owned, and the player presses 5
- **THEN** cannon 1, the former Side Gun, is owned at 180° and the wallet holds 200 coins

#### Scenario: Buying the next cannon
- **WHEN** the wallet holds 1,000 coins, 1 cannon is owned, and the player presses 5
- **THEN** cannon 2 is owned at 90° and the wallet holds 250 coins

#### Scenario: Already owned
- **WHEN** all 4 cannons are owned and the player presses 5
- **THEN** nothing changes and the shop shows the cannons as MAX

### Requirement: Opening the cannon layout
While at least one cannon is owned, pressing C in the shop SHALL open the cannon layout popup over the shop, and pressing C or Esc while it is open SHALL close it. While the popup is open, keys 1 to 8, R, Space and Enter SHALL do nothing. With no cannon owned, C does nothing.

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

### Requirement: Cannon Speed upgrade
Cannon Speed SHALL have levels 0 to 4, and buying level N SHALL cost 400 × N coins (400, 800, 1,200 and 1,600). It sets how often every owned cannon fires: on every 5th main-gun shot at level 0, every 4th at level 1, every 3rd at level 2, every 2nd at level 3, and every shot at level 4. It can be bought before any cannon is owned. At level 4 it cannot be bought any further.

#### Scenario: Price of level 1
- **WHEN** Cannon Speed is at level 0
- **THEN** its next level costs 400 coins

#### Scenario: Buying Cannon Speed
- **WHEN** the wallet holds 1,000 coins, Cannon Speed is at level 1, and the player presses 6
- **THEN** Cannon Speed becomes level 2 and the wallet holds 200 coins

#### Scenario: Maxed
- **WHEN** Cannon Speed is at level 4 and the player presses 6
- **THEN** nothing changes and the shop shows it as MAX

#### Scenario: Bought before any cannon
- **WHEN** no cannon is owned, the wallet holds 400 coins, and the player presses 6
- **THEN** Cannon Speed becomes level 1, and the first cannon bought later fires on every 4th shot

### Requirement: Consumables in the shop
The shop SHALL list two placeable items in the "Placeable" group, under the upgrades:
- row 7, Turret, 300 coins, held up to 2 (see `turrets`), bought with key 7 in any shop;
- row 8, Wall, 200 coins (see `built-walls`), bought with key 8 only in the pause shop.

Each row shows how many are held or standing, and "MAX" or "2/2 placed" when no more can be had. In a group they are paid from the shared wallet and belong to the member who bought them. Resetting progress also removes every held turret.

#### Scenario: Buying a turret
- **WHEN** a player holding 1 turret with 400 coins presses 7
- **THEN** they hold 2 turrets and have 100 coins

#### Scenario: Holding the most
- **WHEN** a player holding 2 turrets presses 7
- **THEN** nothing is bought and the row shows MAX

#### Scenario: No walls after a run
- **WHEN** a player presses 8 in the shop after a run ended
- **THEN** nothing is bought

#### Scenario: Reset clears turrets
- **WHEN** a solo player holding 2 turrets confirms a reset
- **THEN** they hold 0 turrets
