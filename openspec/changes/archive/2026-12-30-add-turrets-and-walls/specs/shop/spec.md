## ADDED Requirements

### Requirement: Consumables in the shop
The shop SHALL list two consumables under the upgrades:
- row 6, Turret, 300 coins, held up to 2 (see `turrets`), bought with key 6 in any shop;
- row 7, Wall, 200 coins (see `built-walls`), bought with key 7 only in the pause shop.

Each row shows how many are held or standing, and "MAX" or "2/2 placed" when no more can be had. In a group they are paid from the shared wallet and belong to the member who bought them. Resetting progress also removes every held turret.

#### Scenario: Buying a turret
- **WHEN** a player holding 1 turret with 400 coins presses 6
- **THEN** they hold 2 turrets and have 100 coins

#### Scenario: Holding the most
- **WHEN** a player holding 2 turrets presses 6
- **THEN** nothing is bought and the row shows MAX

#### Scenario: No walls after a run
- **WHEN** a player presses 7 in the shop after a run ended
- **THEN** nothing is bought

#### Scenario: Reset clears turrets
- **WHEN** a solo player holding 2 turrets confirms a reset
- **THEN** they hold 0 turrets
