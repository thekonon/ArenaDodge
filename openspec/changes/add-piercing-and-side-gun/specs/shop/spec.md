## ADDED Requirements

### Requirement: Piercing upgrade
Piercing SHALL have levels 0 to 3, and buying level N SHALL cost 300 × N coins (300, 600 and 900). At level 1 every 5th main-gun shot of a run is a piercing bullet, at level 2 every 3rd shot, and at level 3 every shot. At level 0 no shot is piercing. Piercing at level 3 cannot be bought any further.

#### Scenario: Level 1
- **WHEN** Piercing is at level 1 and the player fires 10 main-gun shots in a run
- **THEN** shots 5 and 10 are piercing and the other 8 are normal

#### Scenario: Level 2
- **WHEN** Piercing is at level 2 and the player fires 6 main-gun shots in a run
- **THEN** shots 3 and 6 are piercing

#### Scenario: Level 3
- **WHEN** Piercing is at level 3
- **THEN** every main-gun shot is piercing

#### Scenario: Price of level 2
- **WHEN** Piercing is at level 1
- **THEN** its next level costs 600 coins

### Requirement: Side Gun upgrade
The Side Gun SHALL be a one-time purchase costing 500 coins. Once bought, it stays owned and the shop shows it as OWNED. Its angle starts at 180°, straight behind the aim.

#### Scenario: Buying the Side Gun
- **WHEN** the wallet holds 700 coins, the Side Gun is not owned, and the player presses 4
- **THEN** the Side Gun is owned, its angle is 180°, and the wallet holds 200 coins

#### Scenario: Already owned
- **WHEN** the Side Gun is owned and the player presses 4
- **THEN** nothing changes

### Requirement: Turning the Side Gun
While the Side Gun is owned, each press of E in the shop SHALL turn its angle 15° clockwise from the aim, and each press of Q 15° anticlockwise. The angle stays between 15° and 345°: turning past either end wraps round to the other, skipping 0°. While the Side Gun is not owned, Q and E do nothing.

#### Scenario: Turning clockwise
- **WHEN** the Side Gun angle is 180° and the player presses E twice
- **THEN** the angle is 210°

#### Scenario: Wrapping past 0
- **WHEN** the Side Gun angle is 345° and the player presses E
- **THEN** the angle is 15°

#### Scenario: Not owned
- **WHEN** the Side Gun is not owned and the player presses Q
- **THEN** nothing changes

## MODIFIED Requirements

### Requirement: Shop opens after every death
When a run ends, the game SHALL switch to the shop screen. The shop shows the final score and the wave reached, the coins earned from that run, the wallet total, and every upgrade with its current level or ownership, its effect, and the cost of its next step (or MAX / OWNED when there is nothing left to buy). For an owned Side Gun it also shows the current angle and that Q and E turn it. No game time passes while the shop is open.

#### Scenario: Dying opens the shop
- **WHEN** the run ends with a score of 640 in wave 3
- **THEN** the shop screen shows score 640, wave 3, 640 coins earned, and the updated wallet total

#### Scenario: Nothing moves in the shop
- **WHEN** the shop is open
- **THEN** enemies, bullets and timers do not advance

#### Scenario: New upgrades are listed
- **WHEN** the shop opens with Piercing at level 1 and the Side Gun owned at 90°
- **THEN** it shows Piercing at level 1 of 3 with its next level costing 600 coins, and the Side Gun as OWNED at 90°

### Requirement: Upgrade prices
Movement Speed and Attack Speed SHALL each have levels 0 to 5. Buying level N of either SHALL cost 150 × N coins, so 150, 300, 450, 600 and 750 for levels 1 to 5. Either one at level 5 cannot be bought any further.

#### Scenario: First level price
- **WHEN** Movement Speed is at level 0
- **THEN** its next level costs 150 coins

#### Scenario: Later level price
- **WHEN** Attack Speed is at level 3
- **THEN** its next level costs 600 coins

#### Scenario: Maxed upgrade
- **WHEN** Movement Speed or Attack Speed is at level 5
- **THEN** the shop shows it as MAX and it cannot be bought

### Requirement: Buying an upgrade
In the shop, pressing 1 SHALL try to buy the next Movement Speed level, 2 the next Attack Speed level, 3 the next Piercing level, and 4 the Side Gun. A purchase succeeds only if there is something left to buy and the wallet holds at least the price. A successful purchase takes the price from the wallet and raises that upgrade by one level, or marks the Side Gun as owned. Otherwise nothing changes.

#### Scenario: Affordable purchase
- **WHEN** the wallet holds 500 coins, Movement Speed is at level 1, and the player presses 1
- **THEN** Movement Speed becomes level 2 and the wallet holds 200 coins

#### Scenario: Not enough coins
- **WHEN** the wallet holds 100 coins, Attack Speed is at level 0, and the player presses 2
- **THEN** Attack Speed stays at level 0 and the wallet still holds 100 coins

#### Scenario: Buying at MAX
- **WHEN** Movement Speed is at level 5 and the player presses 1
- **THEN** nothing changes

#### Scenario: Buying Piercing
- **WHEN** the wallet holds 400 coins, Piercing is at level 0, and the player presses 3
- **THEN** Piercing becomes level 1 and the wallet holds 100 coins

### Requirement: Resetting progress
Pressing R in the shop SHALL ask for confirmation, and pressing R again while still in the shop SHALL reset the wallet to 0 coins, every upgrade to level 0, and the Side Gun to not owned with its angle back at 180°. Leaving the shop before confirming SHALL cancel the request.

#### Scenario: Confirmed reset
- **WHEN** the player presses R and then R again in the shop
- **THEN** the wallet holds 0 coins, every upgrade is at level 0, and the Side Gun is not owned

#### Scenario: Single press does not reset
- **WHEN** the player presses R once and then starts the next run
- **THEN** the wallet and upgrades are unchanged
