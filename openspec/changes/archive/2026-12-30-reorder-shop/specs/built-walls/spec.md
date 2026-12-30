## MODIFIED Requirements

### Requirement: Buying a wall places it at once
In the pause shop, buying a wall (key 8, 200 coins) SHALL open a placement view over the frozen run. The wall, 160 × 20 units, follows the cursor (the finger on touch). R or a right-click turns it between lying and standing, a click places it, and Esc cancels and refunds the 200 coins. Afterwards the pause shop is shown again.

#### Scenario: Placing
- **WHEN** a player buys a wall in the pause shop and clicks on open floor
- **THEN** the wall stands there, 200 coins were paid, and the pause shop is shown again

#### Scenario: Rotating
- **WHEN** the player presses R during placement
- **THEN** the ghost turns from 160 × 20 to 20 × 160

#### Scenario: Cancelling
- **WHEN** the player presses Esc during placement
- **THEN** no wall is placed and the 200 coins are back in the wallet

### Requirement: Two walls each
Each player SHALL have at most 2 of their walls standing at once. While 2 stand, the pause shop shows the wall row as "2/2 placed" and key 8 buys nothing. Walls are only sold in the pause shop: the shop after a run shows the row as unavailable.

#### Scenario: Limit
- **WHEN** a player with 2 walls standing presses 8 in the pause shop
- **THEN** nothing is bought

#### Scenario: Room again
- **WHEN** one of their walls is destroyed
- **THEN** they can buy and place another
