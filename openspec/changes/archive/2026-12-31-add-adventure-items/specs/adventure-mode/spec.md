# Spec Delta

## MODIFIED Requirements

### Requirement: Shooting in an adventure
A player SHALL aim and shoot as in Survival, with the mouse and Space or the touch aim stick. Attack Speed, Piercing, Cannon Speed and cannons work at the levels in the wallet they play with: the browser's saved progress in solo, none in a group. The rank bonus on fire rate counts, and so do the attack speed buffs they have found.

#### Scenario: Solo with upgrades
- **WHEN** a solo player with Attack Speed level 5 and 2 cannons holds Space
- **THEN** they fire at the level-5 rate and the cannons fire too

#### Scenario: Group
- **WHEN** a member of an Adventure group without a rank bonus or buffs holds Space for 1 second
- **THEN** exactly 6 bullets are fired

#### Scenario: Aim stick
- **WHEN** a touch player pushes the aim stick, whether auto-fire is on or off
- **THEN** their character fires in that direction

### Requirement: The same walking speed for everyone
In an adventure every character SHALL move at 240 units per second, whatever their Movement Speed level or rank. Only the movement speed buffs they find in it make them faster. A touch movement stick pushed only part of the way moves them slower, as in Survival.

#### Scenario: Upgraded player
- **WHEN** a rank-10 solo player with Movement Speed level 5 and no buffs holds D for 1 second
- **THEN** the character moves 240 units

### Requirement: Adventure screen
During an adventure the screen SHALL show the name of your room, the time so far and, in a group, each player's name with the room they are in. An off-screen arrow points to each teammate who is in your room but out of your view, and none to teammates in other rooms. The help line names only the controls that work in an adventure, including B for the inventory.

#### Scenario: Where is Ben
- **WHEN** Ben goes through a teleport to the room called "Cellar"
- **THEN** Ana's player list shows "Cellar" next to Ben, and she sees no arrow to him

#### Scenario: Same large room
- **WHEN** Ben is in Ana's room but outside her view
- **THEN** an arrow in his colour points toward him

### Requirement: Nothing else happens in an adventure
An adventure SHALL have no enemies, waves, Survival pickups, lives, score, coins or shop, and nothing can hurt a player. Playing one never changes the saved progress, a wallet or an account's total score. Turrets bought in Survival are not carried into it. The keys and buttons for lasers and buying do nothing. The touch buttons for dynamite and turrets are shown only when there is one to use or take back.

#### Scenario: Progress is kept
- **WHEN** a player with 900 coins plays a solo adventure to the end and returns to Survival
- **THEN** they have 900 coins and the same upgrades

#### Scenario: Account
- **WHEN** a signed-in player completes an adventure
- **THEN** their total score is unchanged

#### Scenario: Bought turrets
- **WHEN** a solo player who holds 2 turrets in Survival starts an adventure and presses 3
- **THEN** nothing happens, and back in Survival they still hold 2
