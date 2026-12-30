## MODIFIED Requirements

### Requirement: Buying a wall places it at once
In the pause shop, buying a wall (key 8, 200 coins) SHALL open a placement view over the frozen run. The wall, 160 × 20 units, follows the cursor (the finger on touch). R or a right-click turns it between lying and standing, a click places it, and Esc cancels and refunds the 200 coins. Afterwards the pause shop is shown again. If the run resumes during placement, it is cancelled and refunded too.

#### Scenario: Placing
- **WHEN** a player buys a wall in the pause shop and clicks on open floor
- **THEN** the wall stands there, 200 coins were paid, and the pause shop is shown again

#### Scenario: Rotating
- **WHEN** the player presses R during placement
- **THEN** the ghost turns from 160 × 20 to 20 × 160

#### Scenario: Cancelling
- **WHEN** the player presses Esc during placement
- **THEN** no wall is placed and the 200 coins are back in the wallet

#### Scenario: Run resumes during placement
- **WHEN** a player who is out is placing a wall and the players in the run are all ready
- **THEN** the run resumes, no wall is placed, and the 200 coins are back in the wallet
