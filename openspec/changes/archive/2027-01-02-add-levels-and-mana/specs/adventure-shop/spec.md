# Spec Delta

## MODIFIED Requirements

### Requirement: What a shop sells
Every shop SHALL sell the same, with a click, a tap or the number keys, in this order:

1. the next character level (see `adventure-levels`): 50 coins for the first, 25 more each time
2. a health potion (see `adventure-skills`): 150 coins
3. a mana potion: 40 coins
4. 1 lost life, back at once: 100 coins
5. a heart, in groups only: 60 coins

All but levels can be bought as often as wanted, with at most 5 of each potion in the bag. Shops sell no buffs and no damage.

#### Scenario: First level
- **WHEN** a player with 100 coins buys their first level
- **THEN** they have 50 coins and 1 skill point, and the next level costs 75

#### Scenario: Teammate
- **WHEN** Ana has bought 4 levels and Ben none
- **THEN** Ben's next level still costs 50

#### Scenario: The other shop
- **WHEN** a player who bought two levels in one shop opens another one
- **THEN** the next level costs 100 there too

#### Scenario: Found ones don't count
- **WHEN** a player who has found 2 movement speed buffs opens a shop
- **THEN** they still have both buffs, and the prices are the same as without them

#### Scenario: Keys alone and in a group
- **WHEN** a player who misses 1 life and has 100 coins presses 4 in a shop
- **THEN** they have the life back, in a solo adventure as in a group

### Requirement: When something can't be bought
A shop SHALL sell nothing that the player can't pay for, or has no use for: a level above the highest, a sixth potion of a kind, or a life when none is missing. It shows why. Hearts aren't shown to solo players at all. One press buys at most one thing, and coins never fall below 0.

#### Scenario: Too expensive
- **WHEN** a player with 50 coins presses 1 for a level at 75
- **THEN** they still have 50 coins and the same level, and see that they need 25 more

#### Scenario: Sold out
- **WHEN** a player with 5 health potions and 500 coins presses 2
- **THEN** they still have 500 coins, and it says that they can't carry more

#### Scenario: Heart alone
- **WHEN** a solo player opens a shop
- **THEN** they see four goods numbered 1 to 4, and no heart; key 5 does nothing

#### Scenario: Opened with a finger
- **WHEN** a touch player taps the Shop button, and a good's button appears under their finger
- **THEN** the shop opens and nothing is bought

#### Scenario: No life missing
- **WHEN** a player with 3 of 3 lives and 500 coins presses 4
- **THEN** they still have 500 coins, and it says that they have all their lives

### Requirement: Keeping what was bought
What a player bought SHALL be kept and lost like the same things found on the ground: everything, also level and potions, stays with the dead but their hearts, which lie at the body for anyone to take, and all of it stays with a player who leaves the group and joins again. Leaving never makes a level cheaper.

#### Scenario: Brought back
- **WHEN** a player of level 3 with 2 health potions dies and is brought back
- **THEN** they are still level 3 and have both potions

#### Scenario: Two bought hearts
- **WHEN** a player who bought 2 hearts brings back a teammate
- **THEN** they have 1 heart left

#### Scenario: Joining again
- **WHEN** a player of level 3 leaves the group and joins again
- **THEN** they are level 3, and the next level costs 100

### Requirement: Buying reacts at once in groups
In a group, taking coins and buying SHALL show on your own screen as quickly as in solo. The server alone decides where enemies leave coins, who gets them and what is bought, and corrects your screen when it differs.

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms buys a level with enough coins
- **THEN** their coins and level change at once on their screen, and stay so when the server replies

#### Scenario: Teammate was first
- **WHEN** the server gave a pile to Ben, Ana's screen showed it as hers, and she buys something that she can only pay for with it
- **THEN** nothing is bought, and a moment later she sees the coins she really has

#### Scenario: Tampered request
- **WHEN** a browser asks to buy something while its player is in a room without a shop
- **THEN** the server sells nothing

### Requirement: Restoring lives in a shop
Buying "Restore 1 life" SHALL give the buyer, and nobody else, one missing life at once for 100 coins. It can be bought again as long as lives are missing, up to their full number (see `adventure-enemies`). The shop shows how many are missing. It is no item: nothing is added to the bag, and the player sees that they have a life back, not that they got an extra life.

#### Scenario: Two of seven
- **WHEN** a player with 2 of 7 lives and 620 coins buys it once
- **THEN** they have 3 of 7 lives and 520 coins

#### Scenario: Again later
- **WHEN** they buy it again
- **THEN** they have 4 of 7 lives and 420 coins

#### Scenario: Everything fits
- **WHEN** a player without coins opens a shop in a group, on a desktop or a phone
- **THEN** the whole window with all its goods and Close is inside the screen

#### Scenario: Only the buyer
- **WHEN** Ana and Ben both have 1 of 3 lives, and Ana buys it once
- **THEN** Ana has 2 lives and Ben still has 1

#### Scenario: Not enough for all
- **WHEN** a player with 2 of 7 lives and 250 coins presses 4 three times
- **THEN** they have 4 lives and 50 coins, and see that they need 50 more for the next one

#### Scenario: Pressed twice
- **WHEN** a player in a group with a slow connection misses 1 life and presses 4 twice quickly
- **THEN** they pay once
