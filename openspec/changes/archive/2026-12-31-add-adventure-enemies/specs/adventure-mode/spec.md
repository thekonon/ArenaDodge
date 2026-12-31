# Spec Delta

## MODIFIED Requirements

### Requirement: Your view stays in your room
Each player SHALL see one screen centred on their own character, never past the edges of the room they are in. No part of another room is ever shown. A dead player sees the view of a living teammate instead.

#### Scenario: Corner of a room
- **WHEN** a character stands in the top-left corner of a room
- **THEN** the view shows the room's top-left screen, with the character off-centre

#### Scenario: Different rooms
- **WHEN** two group members are in different rooms
- **THEN** each sees only their own room

### Requirement: Shooting in an adventure
A player SHALL aim and shoot as in Survival, with the mouse and Space, the touch aim stick or auto-fire. Attack Speed, Piercing, Cannon Speed and cannons work at the levels in the wallet they play with: the browser's saved progress in solo, none in a group. The rank bonus on fire rate counts, and so do the attack speed buffs they have found.

#### Scenario: Solo with upgrades
- **WHEN** a solo player with Attack Speed level 5 and 2 cannons holds Space
- **THEN** they fire at the level-5 rate and the cannons fire too

#### Scenario: Group
- **WHEN** a member of an Adventure group without a rank bonus or buffs holds Space for 1 second
- **THEN** exactly 6 bullets are fired

#### Scenario: Aim stick
- **WHEN** a touch player pushes the aim stick, whether auto-fire is on or off
- **THEN** their character fires in that direction

#### Scenario: Auto-fire
- **WHEN** a touch player has auto-fire on, doesn't push the aim stick, and an enemy is in their view
- **THEN** their character aims at the nearest enemy in view and fires

### Requirement: Bullets in rooms
A bullet SHALL be removed when it reaches a wall or the edge of its room, and hits enemies as in Survival. Bullets pass over players, teleports and the exit without any effect, and never go through a teleport.

#### Scenario: Room edge
- **WHEN** a bullet reaches the edge of the room it was fired in
- **THEN** it is removed and never appears in another room

#### Scenario: Over a teleport
- **WHEN** a bullet flies over a teleport
- **THEN** it goes on in its direction in the same room

#### Scenario: Enemy behind a wall
- **WHEN** a bullet flies towards an enemy on the other side of a wall
- **THEN** it is removed at the wall, and the enemy is not hit

### Requirement: Completing the adventure
The adventure SHALL be complete when the centre of every living player's character is within 60 units of the exit's centre at the same time. While only some are there, everyone sees how many are, such as "At the exit: 1 / 3".

#### Scenario: Solo
- **WHEN** a solo player walks onto the exit
- **THEN** the adventure is complete

#### Scenario: Waiting for a teammate
- **WHEN** 2 of 3 players are at the exit
- **THEN** everyone sees "At the exit: 2 / 3" and the adventure goes on

#### Scenario: The missing player leaves
- **WHEN** 2 of 3 players are at the exit and the third leaves the group
- **THEN** the adventure is complete

#### Scenario: Dead teammate
- **WHEN** Ben is dead, and Ana, the only other player, walks onto the exit
- **THEN** the adventure is complete for both

### Requirement: Adventure screen
During an adventure the screen SHALL show the name of your room, the time so far, your lives as hearts and, in a group, each player's name with the room they are in and whether they are dead. An off-screen arrow points to each teammate, alive or dead, and to the boss once it is awake, if they are in your room but out of your view. The help line names only the controls that work in an adventure, including B for the inventory.

#### Scenario: Where is Ben
- **WHEN** Ben goes through a teleport to the room called "Cellar"
- **THEN** Ana's player list shows "Cellar" next to Ben, and she sees no arrow to him

#### Scenario: Same large room
- **WHEN** Ben is in Ana's room but outside her view
- **THEN** an arrow in his colour points toward him

#### Scenario: Dead teammate
- **WHEN** Ben has died in the Cellar
- **THEN** Ana's player list shows that he is dead and in the Cellar, and in that room she sees his body or an arrow to it

#### Scenario: Being dead
- **WHEN** Ben is dead
- **THEN** he sees that he is, and that a teammate with a heart can bring him back

### Requirement: Leaving an adventure
Leave SHALL take the player to the start screen, and out of the group in a group. Closing the page or losing the connection also takes a member out. A solo adventure starts from the beginning the next time. A group's adventure goes on for the others while one of them is alive, and starts from the beginning for whoever joins after everyone had left.

#### Scenario: One of two leaves
- **WHEN** Ana leaves while Ben is playing
- **THEN** Ana is on the start screen, and Ben's adventure goes on

#### Scenario: Everyone left
- **WHEN** the last player leaves the group and Ben joins it 2 minutes later
- **THEN** the adventure starts from the beginning

### Requirement: Joining an adventure in progress
A player who joins an Adventure group while others are playing SHALL play at once, starting at the start point with 2 lives, without changing the time. A player who joins while the complete screen is shown sees that screen.

#### Scenario: Late friend
- **WHEN** Ben joins while Ana is in room 3 and the time is 4:00
- **THEN** Ben is at the start point and can move, and both see the time go on from 4:00

### Requirement: Group adventures react at once
In a group adventure your own moving, aiming, shooting and teleporting SHALL show on your screen as quickly as in solo, whatever the delay to the server, and teammates move smoothly as in `responsive-group-play`. The server alone decides when the adventure is complete or lost.

#### Scenario: Teleporting on a slow connection
- **WHEN** a player whose round trip to the server takes 200 ms walks onto a teleport
- **THEN** they are in the other room on their screen in the next frame, and are not moved back when the server replies

#### Scenario: Teammate teleports
- **WHEN** a teammate goes through a teleport
- **THEN** they appear at its destination at once, without being seen gliding between rooms

### Requirement: Nothing else happens in an adventure
An adventure SHALL have no waves, Survival pickups, score, coins or shop. Its enemies and lives are those of `adventure-enemies`. Playing one never changes the saved progress, a wallet or an account's total score. Turrets bought in Survival are not carried into it. The keys and buttons for lasers and buying do nothing. The touch buttons for dynamite and turrets are shown only when there is one to use or take back.

#### Scenario: Progress is kept
- **WHEN** a player with 900 coins plays a solo adventure to the end and returns to Survival
- **THEN** they have 900 coins and the same upgrades

#### Scenario: Account
- **WHEN** a signed-in player completes an adventure
- **THEN** their total score is unchanged

#### Scenario: Bought turrets
- **WHEN** a solo player who holds 2 turrets in Survival starts an adventure and presses 3
- **THEN** nothing happens, and back in Survival they still hold 2

#### Scenario: Kills
- **WHEN** a solo player defeats 100 enemies in an adventure
- **THEN** they get no score, no coins and no life for it
