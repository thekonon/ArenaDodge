## ADDED Requirements

### Requirement: Restoring lives in the pause shop
In the pause shop, key 0 SHALL give the player who presses it all their missing lives, up to their maximum, for 1,000 coins per missing life from the wallet. Nothing happens if none is missing, the wallet can't pay for all of them, the player is out or only watching, or no run is paused. It can be bought in every pause. The counts toward the next life from kills and from waves stay as they are.

#### Scenario: All back
- **WHEN** a player with 1 life of 4 and 3,500 coins pauses and presses 0
- **THEN** they have 4 lives of 4 and 500 coins

#### Scenario: Not enough for all
- **WHEN** a player with 1 life of 4 and 2,999 coins presses 0 in the pause shop
- **THEN** nothing changes

#### Scenario: Full lives
- **WHEN** a player with 2 lives of 2 presses 0 in the pause shop
- **THEN** nothing changes

#### Scenario: Own lives in a group
- **WHEN** Ana has 1 life of 3, Bo has 2 of 3, the group's wallet holds 5,000 coins, and Ana presses 0
- **THEN** Ana has 3 lives, Bo still has 2, and the wallet holds 3,000 coins

#### Scenario: Out of the run
- **WHEN** Cy, who is out, presses 0 in the group's pause shop
- **THEN** nothing changes, and Cy can only come back with a revive

#### Scenario: After a run
- **WHEN** a player presses 0 in the shop after a run
- **THEN** nothing changes
