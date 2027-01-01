## MODIFIED Requirements

### Requirement: What a shop sells
Every shop SHALL sell the same goods, with a click, a tap or the number keys, in this order:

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
- **WHEN** Ana, a Hunter with a Pistol, has bought both levels of damage and put them in, and Ben has bought none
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
