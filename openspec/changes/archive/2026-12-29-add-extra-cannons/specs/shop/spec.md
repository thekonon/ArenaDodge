## RENAMED Requirements

- FROM: `### Requirement: Side Gun upgrade`
- TO: `### Requirement: Cannons upgrade`

## MODIFIED Requirements

### Requirement: Cannons upgrade
The player SHALL be able to own up to 4 cannons, bought one at a time with key 4. Cannon 1 is the former Side Gun. The cannons cost 500, 750, 1,000 and 1,250 coins in order, and start at 180°, 90°, 270° and 45° from the aim respectively. Once all 4 are owned, the shop shows the cannons as MAX.

#### Scenario: Buying the Side Gun
- **WHEN** the wallet holds 700 coins, no cannon is owned, and the player presses 4
- **THEN** cannon 1, the former Side Gun, is owned at 180° and the wallet holds 200 coins

#### Scenario: Buying the next cannon
- **WHEN** the wallet holds 1,000 coins, 1 cannon is owned, and the player presses 4
- **THEN** cannon 2 is owned at 90° and the wallet holds 250 coins

#### Scenario: Already owned
- **WHEN** all 4 cannons are owned and the player presses 4
- **THEN** nothing changes and the shop shows the cannons as MAX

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

### Requirement: Buying an upgrade
In the shop, with the cannon layout closed, pressing 1 SHALL try to buy the next Movement Speed level, 2 the next Attack Speed level, 3 the next Piercing level, and 4 the next cannon. A purchase succeeds only if there is something left to buy and the wallet holds at least the price. A successful purchase takes the price from the wallet and raises that upgrade by one level, or adds the next cannon. Otherwise nothing changes.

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
Pressing R in the shop, with the cannon layout closed, SHALL ask for confirmation, and pressing R again while still in the shop SHALL reset the wallet to 0 coins, every upgrade to level 0, and remove every cannon. Leaving the shop before confirming SHALL cancel the request.

#### Scenario: Confirmed reset
- **WHEN** the player presses R and then R again in the shop
- **THEN** the wallet holds 0 coins, every upgrade is at level 0, and no cannon is owned

#### Scenario: Single press does not reset
- **WHEN** the player presses R once and then starts the next run
- **THEN** the wallet and upgrades are unchanged

## ADDED Requirements

### Requirement: Opening the cannon layout
While at least one cannon is owned, pressing C in the shop SHALL open the cannon layout popup over the shop, and pressing C or Esc while it is open SHALL close it. While the popup is open, keys 1 to 4, R, Space and Enter SHALL do nothing. With no cannon owned, C does nothing.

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

## REMOVED Requirements

### Requirement: Turning the Side Gun
**Reason**: The cannon layout popup sets every cannon's angle by dragging, which replaces turning the single Side Gun with Q and E.
**Migration**: Open the popup with C and drag the cannon's dot; see "Opening the cannon layout" and "Placing cannons in the layout".
