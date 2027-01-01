# shop Specification

## Purpose
Defines the shop that opens after every death, where the player spends banked coins on permanent Movement Speed and Attack Speed upgrades before starting the next run.

## Requirements
### Requirement: Shop opens after every death
When a run ends, the game SHALL switch to the shop screen. The shop shows the final score and the wave reached, the coins earned from that run, the wallet total, and every upgrade with its current level or count, its effect, and the cost of its next step (or MAX when there is nothing left to buy). While at least one cannon is owned, it also shows that C opens the cannon layout. No game time passes while the shop is open.

#### Scenario: Dying opens the shop
- **WHEN** the run ends with a score of 640 in wave 3
- **THEN** the shop screen shows score 640, wave 3, 640 coins earned, and the updated wallet total

#### Scenario: Nothing moves in the shop
- **WHEN** the shop is open
- **THEN** enemies, bullets and timers do not advance

#### Scenario: New upgrades are listed
- **WHEN** the shop opens with Piercing at level 1 and 2 cannons owned
- **THEN** it shows Piercing at level 1 of 3 with its next level costing 600 coins, the cannons at 2 of 4 with the next costing 1,000 coins, and the hint that C opens the cannon layout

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
In the shop, with the cannon layout closed, pressing 1 SHALL try to buy the next Extra Life level, 2 the next Movement Speed level, 3 the next Attack Speed level, 4 the next Piercing level, 5 the next cannon, and 6 the next Cannon Speed level. A purchase succeeds only if there is something left to buy and the wallet holds at least the price. A successful purchase takes the price from the wallet and raises that upgrade by one level, or adds the next cannon. Otherwise nothing changes.

#### Scenario: Affordable purchase
- **WHEN** the wallet holds 500 coins, Movement Speed is at level 1, and the player presses 2
- **THEN** Movement Speed becomes level 2 and the wallet holds 200 coins

#### Scenario: Not enough coins
- **WHEN** the wallet holds 100 coins, Attack Speed is at level 0, and the player presses 3
- **THEN** Attack Speed stays at level 0 and the wallet still holds 100 coins

#### Scenario: Buying at MAX
- **WHEN** Movement Speed is at level 5 and the player presses 2
- **THEN** nothing changes

#### Scenario: Buying Piercing
- **WHEN** the wallet holds 400 coins, Piercing is at level 0, and the player presses 4
- **THEN** Piercing becomes level 1 and the wallet holds 100 coins

#### Scenario: Old key for Movement Speed
- **WHEN** the wallet holds 500 coins, Movement Speed is at level 1, Extra Life is at level 0, and the player presses 1
- **THEN** Extra Life becomes level 1, Movement Speed stays at level 1, and the wallet holds 100 coins

### Requirement: Movement Speed upgrade
Each Movement Speed level SHALL add 24 arena units per second to the player's base movement speed, so 240 at level 0 and 360 at level 5.

#### Scenario: Speed at level 3
- **WHEN** Movement Speed is at level 3
- **THEN** the player's base movement speed is 312 units per second

### Requirement: Attack Speed upgrade
Each Attack Speed level SHALL shorten the time between shots by 1 tick, from 10 ticks at level 0 to 5 ticks at level 5. That is 6 bullets per second at level 0 and 12 per second at level 5.

#### Scenario: Interval at level 2
- **WHEN** Attack Speed is at level 2
- **THEN** the character fires every 8 ticks while Space is held

### Requirement: Starting the next run from the shop
In solo, pressing Space or Enter in the shop SHALL start a brand-new run with everything reset except the wallet and upgrade levels. In a group, Space or Enter marks the member ready instead, and the run starts as in "Group shop". Start presses SHALL be ignored for the first 0.5 seconds after the shop opens, so a player still pressing Space when they die does not skip the shop by accident.

#### Scenario: Restarting
- **WHEN** the player presses Space in the shop after the first 0.5 seconds
- **THEN** a new run starts with score 0, wave 1, no enemies from the last run, no bullets, no pickup in the arena, no shield and no active boosts, while the wallet and upgrade levels stay as they were

#### Scenario: Mashing Space through death
- **WHEN** the player presses Space 0.2 seconds after the shop opens
- **THEN** the shop stays open

### Requirement: Resetting progress
In solo, pressing R in the shop, with the cannon layout closed, SHALL ask for confirmation, and pressing R again while still in the shop SHALL reset the wallet to 0 coins, every upgrade to level 0, and remove every cannon. Leaving the shop before confirming SHALL cancel the request. In a group's shop, R does nothing and no reset hint is shown, so no member can wipe the shared bank. In the pause shop (see `pause-shop`), R likewise does nothing and no reset hint is shown.

#### Scenario: Confirmed reset
- **WHEN** the player presses R and then R again in the shop
- **THEN** the wallet holds 0 coins, every upgrade is at level 0, and no cannon is owned

#### Scenario: Single press does not reset
- **WHEN** the player presses R once and then starts the next run
- **THEN** the wallet and upgrades are unchanged

#### Scenario: No reset in a group
- **WHEN** a group member presses R twice in the group shop
- **THEN** the group's wallet and upgrades are unchanged

#### Scenario: No reset while paused
- **WHEN** a solo player presses R twice in the pause shop
- **THEN** the wallet and upgrades are unchanged and no reset hint is shown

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

### Requirement: Cannons upgrade
The player SHALL be able to own up to 4 cannons, bought one at a time with key 5. Cannon 1 is the former Side Gun. The cannons cost 500, 750, 1,000 and 1,250 coins in order, and start at 180°, 90°, 270° and 45° from the aim respectively. Once all 4 are owned, the shop shows the cannons as MAX.

#### Scenario: Buying the Side Gun
- **WHEN** the wallet holds 700 coins, no cannon is owned, and the player presses 5
- **THEN** cannon 1, the former Side Gun, is owned at 180° and the wallet holds 200 coins

#### Scenario: Buying the next cannon
- **WHEN** the wallet holds 1,000 coins, 1 cannon is owned, and the player presses 5
- **THEN** cannon 2 is owned at 90° and the wallet holds 250 coins

#### Scenario: Already owned
- **WHEN** all 4 cannons are owned and the player presses 5
- **THEN** nothing changes and the shop shows the cannons as MAX

### Requirement: Opening the cannon layout
While at least one cannon is owned, pressing C in the shop SHALL open the cannon layout popup over the shop, and pressing C or Esc while it is open SHALL close it. While the popup is open, keys 1 to 9, R, Space and Enter SHALL do nothing. With no cannon owned, C does nothing.

#### Scenario: Opening
- **WHEN** 2 cannons are owned and the player presses C in the shop
- **THEN** the cannon layout popup opens, showing both cannons

#### Scenario: Space is ignored while open
- **WHEN** the popup is open and the player presses Space
- **THEN** the popup stays open and the next run does not start

#### Scenario: Closing
- **WHEN** the popup is open and the player presses Esc
- **THEN** the popup closes and the shop works as before

#### Scenario: No cannons
- **WHEN** no cannon is owned and the player presses C
- **THEN** nothing happens

### Requirement: Placing cannons in the layout
The popup SHALL show the character in the middle of a ring, an arrow at the top of the ring for the aim direction, and a numbered dot on the ring for each owned cannon at its angle, measured clockwise from the aim. Pressing the mouse button on a dot and moving the mouse SHALL move that cannon round the ring to the cursor's angle, rounded to the nearest 15° but never 0°, the main gun's direction. Releasing the button SHALL keep the new angle. Several cannons may share an angle.

#### Scenario: Dragging a cannon
- **WHEN** cannon 1 is at 180° and the player drags its dot to the right-hand side of the ring
- **THEN** cannon 1's angle becomes 90°

#### Scenario: Snapping to 15°
- **WHEN** the player releases a dragged dot at 98° from the aim
- **THEN** the cannon's angle is 105°

#### Scenario: Never on the main gun
- **WHEN** the player drags a dot to the top of the ring, slightly left of the aim arrow, where it would round to 0°
- **THEN** the cannon's angle is 345°, and on the right of the arrow it would be 15°

#### Scenario: Pressing away from the dots
- **WHEN** the player presses the mouse button where there is no dot
- **THEN** no cannon moves

### Requirement: Cannon Speed upgrade
Cannon Speed SHALL have levels 0 to 4, and buying level N SHALL cost 400 × N coins (400, 800, 1,200 and 1,600). It sets how often every owned cannon fires: on every 5th main-gun shot at level 0, every 4th at level 1, every 3rd at level 2, every 2nd at level 3, and every shot at level 4. It can be bought only while at least one cannon is owned. At level 4 it cannot be bought any further.

#### Scenario: Price of level 1
- **WHEN** Cannon Speed is at level 0 and 1 cannon is owned
- **THEN** its next level costs 400 coins

#### Scenario: Buying Cannon Speed
- **WHEN** the wallet holds 1,000 coins, 1 cannon is owned, Cannon Speed is at level 1, and the player presses 6
- **THEN** Cannon Speed becomes level 2 and the wallet holds 200 coins

#### Scenario: Maxed
- **WHEN** Cannon Speed is at level 4 and the player presses 6
- **THEN** nothing changes and the shop shows it as MAX

#### Scenario: Bought before any cannon
- **WHEN** no cannon is owned, the wallet holds 400 coins, and the player presses 6 or taps the Cannon Speed row
- **THEN** Cannon Speed stays at level 0 and the wallet still holds 400 coins

### Requirement: Consumables in the shop
The shop SHALL list two placeable items in the "Placeable" group, under the upgrades:
- row 7, Turret, 300 coins, held up to 2 (see `turrets`), bought with key 7 in any shop;
- row 8, Wall, 200 coins (see `built-walls`), bought with key 8 only in the pause shop.

Each row shows how many are held or standing, and "MAX" or "2/2 placed" when no more can be had. In a group they are paid from the shared wallet and belong to the member who bought them. Resetting progress also removes every held turret.

#### Scenario: Buying a turret
- **WHEN** a player holding 1 turret with 400 coins presses 7
- **THEN** they hold 2 turrets and have 100 coins

#### Scenario: Holding the most
- **WHEN** a player holding 2 turrets presses 7
- **THEN** nothing is bought and the row shows MAX

#### Scenario: No walls after a run
- **WHEN** a player presses 8 in the shop after a run ended
- **THEN** nothing is bought

#### Scenario: Reset clears turrets
- **WHEN** a solo player holding 2 turrets confirms a reset
- **THEN** they hold 0 turrets

### Requirement: Shop rows in groups
The shop SHALL list its rows in labelled groups, each row with its key:
- "Upgrades": 1 Extra Life, 2 Movement Speed, 3 Attack Speed, 4 Piercing, 5 Cannons, 6 Cannon Speed;
- "Placeable": 7 Turret, 8 Wall.

The "C: cannon layout" hint is shown under the Cannons row. These rows, groups and keys are the same in the shop after a run and in the pause shop. The pause shop adds a third group, "Lives", under them: 9 Revive (only in a group) and 0 Restore lives.

#### Scenario: Groups in order
- **WHEN** the shop opens
- **THEN** the "Upgrades" label is followed by rows 1 to 6 in the order above, and the "Placeable" label by rows 7 and 8

#### Scenario: Same in the pause shop
- **WHEN** a solo player pauses into the shop
- **THEN** rows 1 to 8, their groups and keys are the same as in the shop after a run, and the "Lives" label with row 0 follows

### Requirement: Revive row
A group's pause shop SHALL show row 9, Revive, as the first row of the group "Lives". It names the player it would bring back and shows the price, or "nobody is out" instead of a price. The row is not shown in solo or in the shop after a run.

#### Scenario: Someone is out
- **WHEN** a group run is paused while Cy is out
- **THEN** the "Lives" label and row 9, "Revive Cy" for 10,000 coins, are shown under the Wall row

#### Scenario: Nobody to revive
- **WHEN** a group run is paused and every player is still in the run
- **THEN** row 9 shows "nobody is out"

#### Scenario: Not after a run
- **WHEN** a group's shop opens after a run
- **THEN** there is no "Lives" label and no row 9

### Requirement: Cannon Speed row without a cannon
While no cannon is owned and Cannon Speed is below level 4, its shop row SHALL show "needs a cannon" in grey instead of a price, in every shop. Its key, name, level and current firing rate stay visible, without the next level's rate. Levels bought before this rule are kept, and take effect once a cannon is owned.

#### Scenario: New player
- **WHEN** a player without a cannon opens the shop
- **THEN** row 6 shows Cannon Speed at level 0 of 4 with "needs a cannon" and no price

#### Scenario: First cannon bought
- **WHEN** the player then buys their first cannon
- **THEN** row 6 shows the price of 400 coins at once and can be bought

#### Scenario: Unlocked for the group
- **WHEN** a member of a group without cannons buys the first cannon
- **THEN** every member sees the price in row 6, and any of them can buy it

#### Scenario: Levels from an older save
- **WHEN** a save with Cannon Speed at level 2 and no cannon is loaded
- **THEN** Cannon Speed stays at level 2, its row shows "needs a cannon", and the first cannon bought fires on every 3rd shot

### Requirement: Restore lives row
Every pause shop SHALL show the row "0 Restore lives" in the group "Lives". It shows the player's lives and maximum, and the price for all that are missing. Without missing lives it says "none missing" instead of a price, and for a member who is out or watching "not in the run". The shop after a run doesn't show it. In every pause shop all rows, labels, the prompt and the names fit on the screen without overlapping, also on a phone.

#### Scenario: Lives missing
- **WHEN** a player with 1 life of 4 pauses
- **THEN** row 0 shows 1/4 and 3,000 coins

#### Scenario: Nothing missing
- **WHEN** a player with 1 life of 1 pauses
- **THEN** row 0 says "none missing"

#### Scenario: Each sees their own
- **WHEN** a group pauses while Ana has 1 life of 3 and Bo 3 of 3
- **THEN** Ana's row 0 shows 2,000 coins and Bo's "none missing"

#### Scenario: Not after a run
- **WHEN** the shop opens after a run
- **THEN** there is no row 0
