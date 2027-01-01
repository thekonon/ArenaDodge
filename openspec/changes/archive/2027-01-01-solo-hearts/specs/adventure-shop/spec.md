## MODIFIED Requirements

### Requirement: What a shop sells
Every shop SHALL sell the same goods, with a click, a tap or the number keys, numbered in this order:

- attack speed: 2 levels, 60 and 120 coins
- movement speed: 2 levels, 40 and 80 coins
- damage: 2 levels, 80 and 160 coins
- a heart, in groups only: 60 coins, as often as wanted
- restore lives: 100 coins per missing life

A level is the same buff or power-up that bosses or rooms have, only for its buyer. The 2 levels count per player in all shops together, whatever they found.

#### Scenario: First level
- **WHEN** a player with 100 coins buys attack speed
- **THEN** they have 40 coins, fire 20% more often from then on, and its next level costs 120

#### Scenario: Teammate
- **WHEN** Ana has bought both levels of damage and Ben none
- **THEN** each of Ana's bullets deals 2 more damage, Ben's deal as much as before, and Ben can buy both levels

#### Scenario: The other shop
- **WHEN** a player who bought both levels of movement speed in one shop opens another one
- **THEN** movement speed is sold out for them there too

#### Scenario: Found ones don't count
- **WHEN** a player who has found 2 movement speed buffs opens a shop
- **THEN** they can still buy both levels, and with them walk 40% faster

#### Scenario: Keys alone and in a group
- **WHEN** a player who misses 1 life and has 100 coins presses the key next to "Restore lives"
- **THEN** it is key 4 in a solo adventure and key 5 in a group, and they have the life back

### Requirement: When something can't be bought
A shop SHALL sell nothing that the player can't pay for, has bought twice, or has no use for: a buff of which 5 count already, or restored lives when none is missing. It shows why, and that better powers come from bosses. Hearts aren't shown to solo players at all. One press buys at most one thing, and coins never fall below 0.

#### Scenario: Too expensive
- **WHEN** a player with 50 coins presses 1 for attack speed at 60
- **THEN** they still have 50 coins and no buff, and see that they need 10 more

#### Scenario: Sold out
- **WHEN** a player has bought 2 levels of damage
- **THEN** it says that there is no more here and that bosses leave more, and pressing 3 does nothing

#### Scenario: Heart alone
- **WHEN** a solo player opens a shop
- **THEN** they see four goods numbered 1 to 4, and no heart; key 5 does nothing

#### Scenario: Opened with a finger
- **WHEN** a touch player taps the Shop button, and a good's button appears under their finger
- **THEN** the shop opens and nothing is bought

#### Scenario: No life missing
- **WHEN** a player with 3 of 3 lives and 500 coins presses the key of "Restore lives"
- **THEN** they still have 500 coins, and it says that they have all their lives

### Requirement: Restoring lives in a shop
Buying "Restore lives" SHALL give the buyer, and nobody else, all their missing lives at once, up to their full number (see `adventure-enemies`), for 100 coins per missing life. It can be bought again whenever lives are missing. The shop shows how many are missing and the price for all of them. It is no item: nothing is added to the inventory, and the player sees that their lives are restored, not that they got an extra life.

#### Scenario: Two of seven
- **WHEN** a player with 2 of 7 lives and 620 coins buys it
- **THEN** they have 7 of 7 lives and 120 coins

#### Scenario: Again later
- **WHEN** they then lose 1 life and open a shop
- **THEN** it costs 100 coins

#### Scenario: Everything fits
- **WHEN** a player without coins opens a shop in a group, on a desktop or a phone
- **THEN** the whole window with all its goods and Close is inside the screen

#### Scenario: Only the buyer
- **WHEN** Ana and Ben both have 1 of 3 lives, and Ana buys it
- **THEN** Ana has 3 lives and Ben still has 1

#### Scenario: Not enough for all
- **WHEN** a player with 2 of 7 lives and 450 coins presses its key
- **THEN** they still have 2 lives and 450 coins, and see that they need 50 more

#### Scenario: Pressed twice
- **WHEN** a player in a group with a slow connection presses 5 twice quickly
- **THEN** they pay once
