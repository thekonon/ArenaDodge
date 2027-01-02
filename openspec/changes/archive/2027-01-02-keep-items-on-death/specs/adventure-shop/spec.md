# Spec Delta

## MODIFIED Requirements

### Requirement: Coins belong to the adventure
Everyone SHALL begin an adventure with 0 coins, also when it starts again. Coins never change the coins, wallet or total score of Survival, nor the other way round. A player who dies keeps their coins, and nobody can take them. One who leaves the group or loses the connection has their coins again when they join again.

#### Scenario: Survival wallet
- **WHEN** a player with 900 coins in Survival starts a solo adventure, earns 200 and leaves
- **THEN** they began it with 0 coins, and have 900 in Survival

#### Scenario: Dying
- **WHEN** Ben dies with 80 coins, and Ana walks over his body
- **THEN** Ana gets nothing, and Ben has 80 when he is brought back

#### Scenario: Playing again
- **WHEN** a group that has lost starts the adventure again
- **THEN** everyone has 0 coins, and none lie on the ground

#### Scenario: Leaving with coins
- **WHEN** Ana leaves with 120 coins and joins again
- **THEN** she has 120 coins, and nobody could pick them up meanwhile

### Requirement: Keeping what was bought
What a player bought SHALL be kept and lost like the same things found on the ground: everything stays with the dead but their hearts, which lie at the body for anyone to take, and all of it stays with a player who leaves the group and joins again. Leaving never lets a player buy a level again.

#### Scenario: Brought back
- **WHEN** a player who bought 2 levels of damage dies and is brought back
- **THEN** they still have both, and damage is still sold out for them

#### Scenario: Two bought hearts
- **WHEN** a player who bought 2 hearts brings back a teammate
- **THEN** they have 1 heart left

#### Scenario: Joining again
- **WHEN** a player who bought 2 levels of damage leaves the group and joins again
- **THEN** they still have both, and damage is still sold out for them

### Requirement: Fewer coins on Medium and Hard
On Medium and Hard, enemies and bosses SHALL leave half the coins. Where half of an amount isn't a whole number, it is rounded up and down in turn, so that the sum is right to one coin. Coins that players drop are never halved.

#### Scenario: Two red chasers
- **WHEN** two chasers that take 1 hit are defeated one after another on Medium
- **THEN** the first leaves 3 coins and the second 2

#### Scenario: Boss on Hard
- **WHEN** an arena's boss is defeated on Hard
- **THEN** it leaves several piles, 100 coins together

#### Scenario: A player's purse
- **WHEN** Ben, who has 80 coins on Medium, drops 50 of them
- **THEN** 50 coins lie there, and he has 30
