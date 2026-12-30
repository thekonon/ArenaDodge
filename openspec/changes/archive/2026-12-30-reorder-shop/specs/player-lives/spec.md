## MODIFIED Requirements

### Requirement: Extra Life upgrade
The shop SHALL offer Extra Life on key 1, the first row of the upgrades, with levels 0 to 3: level 1 costs 400 coins, level 2 costs 800 and level 3 costs 1,200; at level 3 it shows MAX and can't be bought. It is bought like any upgrade, saved with the progress (an older save loads at level 0) and cleared by a progress reset. Bought in the pause shop, the new life is also added at once to every player still in the run.

#### Scenario: Buying Extra Life
- **WHEN** the wallet holds 500 coins, Extra Life is at level 0, and the player presses 1
- **THEN** Extra Life becomes level 1 and the wallet holds 100 coins

#### Scenario: Bought while paused
- **WHEN** a player with 1 life of 2 pauses the run and buys Extra Life level 2
- **THEN** they resume with 2 lives of 3

#### Scenario: Tapping the row
- **WHEN** a touch player taps the Extra Life row
- **THEN** it works like pressing 1
