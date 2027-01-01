## MODIFIED Requirements

### Requirement: Coins belong to the adventure
Everyone SHALL begin an adventure with 0 coins, also when it starts again. Coins never change the coins, wallet or total score of Survival, nor the other way round. When a player dies, their coins lie in one pile where they were, for anyone to take. A player who leaves the group or loses the connection has their coins again when they join again.

#### Scenario: Survival wallet
- **WHEN** a player with 900 coins in Survival starts a solo adventure, earns 200 and leaves
- **THEN** they began it with 0 coins, and have 900 in Survival

#### Scenario: Dying
- **WHEN** Ben dies with 80 coins, and Ana walks over the pile at his body
- **THEN** Ana has 80 more, and Ben has 0 when he is brought back

#### Scenario: Playing again
- **WHEN** a group that has lost starts the adventure again
- **THEN** everyone has 0 coins, and none lie on the ground

#### Scenario: Leaving with coins
- **WHEN** Ana leaves with 120 coins and joins again
- **THEN** she has 120 coins, and nobody could pick them up meanwhile

### Requirement: Keeping what was bought
What a player bought SHALL be kept and lost like the same things found on the ground: buffs and damage stay with the dead, whose hearts lie on the ground, and all of it stays with a player who leaves the group and joins again. Leaving never lets a player buy a level again.

#### Scenario: Brought back
- **WHEN** a player who bought 2 levels of damage dies and is brought back
- **THEN** they still have both, and damage is still sold out for them

#### Scenario: Two bought hearts
- **WHEN** a player who bought 2 hearts brings back a teammate
- **THEN** they have 1 heart left

#### Scenario: Joining again
- **WHEN** a player who bought 2 levels of damage leaves the group and joins again
- **THEN** they still have both, and damage is still sold out for them
