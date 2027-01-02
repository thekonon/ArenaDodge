# adventure-mode Specification

## Purpose

Defines Adventure, the second way to play: one player or a group explores a world of rooms connected by teleports and completes it by reaching the exit together.

## Requirements

### Requirement: Starting an adventure
An adventure SHALL begin with every player at the world's start point, spread around it as in a group run, and its time at 0. The time goes up only while the adventure is being played. Everyone plays in the same world. A solo adventure works without a game server.

#### Scenario: Solo
- **WHEN** a player starts a solo adventure and no game server is running
- **THEN** their character stands at the start point and the time runs from 0

#### Scenario: Group created
- **WHEN** Ana creates an Adventure group
- **THEN** she is in the world at the start point at once, without a shop first

### Requirement: Rooms bound what is in them
A character SHALL stay fully inside the room they are in, and the room's edges stop them like walls. Walls stop movement as in Survival, and moving along a wall or edge continues.

#### Scenario: Room edge
- **WHEN** a player walks right against the right edge of their room
- **THEN** the character stops there, fully inside the room

#### Scenario: Sliding
- **WHEN** a player at the top edge holds W and D
- **THEN** the character moves right along the edge

### Requirement: Your view stays in your room
Each player SHALL see one screen centred on their own character, never past the edges of the room they are in. No part of another room is ever shown. A dead player sees the view of a living teammate instead.

#### Scenario: Corner of a room
- **WHEN** a character stands in the top-left corner of a room
- **THEN** the view shows the room's top-left screen, with the character off-centre

#### Scenario: Different rooms
- **WHEN** two group members are in different rooms
- **THEN** each sees only their own room

### Requirement: Teleports
A player whose character's centre comes within 20 units of a teleport's centre SHALL be moved at once to the centre of the teleport it leads to. Only that player moves. A teleport without a destination only receives players, and one that leads out of an arena or a fight room is closed until the fight there is won (see `adventure-bosses`, `adventure-fights`). Teleports that lead somewhere, those that don't, and closed ones all look different.

#### Scenario: Through a teleport
- **WHEN** Ana walks onto teleport T1 in room 1, which leads to T1 in room 2
- **THEN** she stands on T1 in room 2, her view shows room 2, and Ben stays where he was

#### Scenario: One way
- **WHEN** a player steps on a teleport without a destination
- **THEN** nothing happens

#### Scenario: Two at once
- **WHEN** two players step on the same teleport together
- **THEN** both arrive at its destination

### Requirement: Arriving does not send you back
A teleport SHALL NOT move a player who arrived on it until their character has been more than 30 units from its centre.

#### Scenario: Standing still after arriving
- **WHEN** a player arrives on a teleport that leads back, and doesn't move
- **THEN** they stay in the new room

#### Scenario: Going back
- **WHEN** they then walk 40 units away and return to it
- **THEN** they are taken back

### Requirement: Shooting in an adventure
A player SHALL aim and shoot as in Survival, with the mouse and Space, the touch aim stick or auto-fire; what an attack is depends on the weapon in their hands (see `adventure-classes`). Attack Speed, Piercing, Cannon Speed and cannons work at the levels in the wallet they play with: the browser's saved progress in solo, none in a group. The rank bonus on fire rate counts, and so do the attack speed buffs they have found.

#### Scenario: Solo with upgrades
- **WHEN** a solo Hunter with the Pistol, Attack Speed level 5 and 2 cannons holds Space
- **THEN** they fire at the level-5 rate and the cannons fire too

#### Scenario: Group
- **WHEN** a Hunter with the Pistol in an Adventure group without a rank bonus or buffs holds Space for 1 second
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

### Requirement: The same walking speed for everyone
In an adventure every character SHALL walk at 240 units per second, whatever their Movement Speed level or rank. Only the movement speed buffs they find in it make them faster, and only the ground changes how they walk (see `adventure-ground`). A touch movement stick pushed only part of the way moves them slower, as in Survival.

#### Scenario: Upgraded player
- **WHEN** a rank-10 solo player with Movement Speed level 5 and no buffs holds D for 1 second
- **THEN** the character moves 240 units

### Requirement: Completing the adventure
The adventure SHALL be complete when the centre of every living player's character is within 60 units of the exit's centre at the same time. An exit in an arena appears when its boss is defeated; until then it isn't shown and does nothing. While only some are there, everyone sees how many are, such as "At the exit: 1 / 3".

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

#### Scenario: Before the main boss falls
- **WHEN** a player stands where the exit will be while the arena's boss is alive
- **THEN** they see no exit, and the adventure goes on

#### Scenario: The exit appears
- **WHEN** the boss is defeated
- **THEN** the exit is there for everyone at once, and works from then on

### Requirement: Adventure complete screen
When the adventure is complete, everyone SHALL see "Adventure complete" with the time it took in minutes and seconds. From half a second later, Space, Enter or a tap starts the adventure again from the beginning, for the whole group whoever presses it. The player can also leave from this screen.

#### Scenario: Time
- **WHEN** an adventure is completed 125.4 seconds after it began
- **THEN** the screen shows a time of 2:05

#### Scenario: Still shooting
- **WHEN** a player presses Space 0.2 seconds after the screen appears
- **THEN** nothing happens and the screen stays

#### Scenario: Again
- **WHEN** any group member presses Space later
- **THEN** every member is at the start point and the time runs from 0

### Requirement: Adventure screen
During an adventure the screen SHALL show the name of your room, the time so far, your lives as hearts, your coins and, in a group, each player's name with the room they are in and whether they are dead. An off-screen arrow points to each teammate, alive or dead, and to the boss once it is awake, if they are in your room but out of your view. The help line names only an adventure's controls, including B for the inventory and M for the map; next to a shop you see E.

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

#### Scenario: Help line
- **WHEN** a player with a keyboard looks at the help line during an adventure
- **THEN** it names M for the map

### Requirement: Adventure menu
P, Esc or the touch Pause button SHALL open a menu during an adventure with Continue and Leave, and P or Esc close it. A solo adventure stands still while it is open. In a group only your own character stands still, and the others play on.

#### Scenario: Solo pause
- **WHEN** a solo player opens the menu for 10 seconds and chooses Continue
- **THEN** the adventure goes on where it was, and the time has not gone up

#### Scenario: Group menu
- **WHEN** Ana opens the menu in a group
- **THEN** her character stands still, and Ben can still move and teleport

### Requirement: Leaving an adventure
Leave SHALL take the player to the start screen, and out of the group in a group. Closing the page or losing the connection also takes a member out. A group's adventure goes on for the others, and waits while nobody is connected. What is saved, and how players come back, is in `adventure-save`; a guest's solo adventure starts from the beginning the next time.

#### Scenario: One of two leaves
- **WHEN** Ana leaves while Ben is playing
- **THEN** Ana is on the start screen, and Ben's adventure goes on

#### Scenario: Everyone left
- **WHEN** the last player leaves the group and Ben joins it 2 minutes later
- **THEN** the adventure goes on from where it stood

#### Scenario: Solo
- **WHEN** a signed-in solo player chooses Leave
- **THEN** the start screen offers to continue the adventure

### Requirement: Joining an adventure in progress
A player who joins an Adventure group whose adventure is under way SHALL play at once, starting at the start point with 2 lives, without changing the time. One who comes back is where they were instead (see `adventure-save`). A player who joins while the complete screen is shown sees that screen.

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
An adventure SHALL have none of Survival's waves, pickups, score, coins or shop, only its own fights (`adventure-fights`), coins and shops (`adventure-shop`). Playing one never changes the saved progress, a wallet or an account's total score. Turrets bought in Survival are not carried into it. Key 2 sends the blast wave (`adventure-weapons`), never Survival's laser; keys for buying only work in its shops. Touch buttons for items show only when there is one to use or take back.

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
- **WHEN** a solo player defeats 100 chasers and shooters in an adventure
- **THEN** they get no score, no Survival coins and no life for it

#### Scenario: No laser
- **WHEN** a player without the blast wave presses 2 in an adventure
- **THEN** nothing happens

### Requirement: Signs on the floor
A sign SHALL show its text on the floor of its room, under everything that moves, exactly as written and with its line breaks, never as formatting or code. Characters, bullets and enemies pass over it. Where a sign names a control, it names the one of the player's device: keys and mouse, or thumbs and buttons on a touch screen. It stays readable on a phone-sized screen.

#### Scenario: Keyboard
- **WHEN** a player with a keyboard looks at the sign for moving
- **THEN** it says WASD or arrows

#### Scenario: Touch
- **WHEN** a player on a phone looks at the same sign
- **THEN** it says left thumb

#### Scenario: Walking over it
- **WHEN** an enemy walks over a sign
- **THEN** the enemy is drawn above the text, and isn't slowed down

### Requirement: Colours of a room
A room SHALL be drawn in the colours of its theme: red for `laser`, orange for `blast`, green for `grass`, pale blue for `frost`, sand for `fort`, dark red with glowing cracks for `lava`, and slate for a room without one. The theme changes only how a room looks: its floor, walls, edges and scenery (see `adventure-scenery`). Everything that players have to see in a fight stands out clearly in every theme.

#### Scenario: Entering a kingdom
- **WHEN** a player goes through the portal to the Grasslands
- **THEN** floor and walls are greenish

#### Scenario: Marks on a floor of a similar colour
- **WHEN** a sentry marks its strip in a room with the theme `laser`
- **THEN** the strip can be seen clearly

#### Scenario: Frost
- **WHEN** a player goes through the portal to a room with the theme `frost`
- **THEN** floor and walls are pale blue, and the blue player, teleports and shields stand out clearly

#### Scenario: Fortress
- **WHEN** a player enters a room with the theme `fort`
- **THEN** floor and walls are sand-coloured, and coins, sentries' strips, plates and targets stand out clearly

#### Scenario: Lava
- **WHEN** a player enters a room with the theme `lava`
- **THEN** floor and walls are dark and reddish, and fireballs, marks, lava and enemies stand out clearly

### Requirement: Portals
A portal SHALL be a teleport that stays closed until somebody has been in the room it leads to since the adventure began. Then it is open for everyone in the adventure, also after dying and continuing. It looks different from other teleports, open and closed. A player next to a closed one reads that they have to get there on foot first. In an arena it is also closed during the fight, like every teleport.

#### Scenario: Not yet
- **WHEN** a player steps on the portal to the Throne Room at the beginning
- **THEN** they stay where they are, and read why

#### Scenario: Once reached
- **WHEN** Ana enters the Throne Room for the first time while Ben is in the starting area
- **THEN** the portal there opens for both

#### Scenario: After continuing
- **WHEN** everyone dies at the main boss and the group continues
- **THEN** the portal to the Throne Room is open

#### Scenario: Starting over
- **WHEN** the adventure starts over
- **THEN** all portals are closed again

### Requirement: Ways to a boss
A teleport or portal that leads to an arena whose boss isn't defeated yet SHALL be orange, with a yellow warning triangle in its middle. While a portal is closed it is dim and still, with a fainter triangle. Once the boss is defeated it looks like any other teleport or portal, for everyone in the adventure. One that is closed because of a fight in its own room stays red and barred until that is won.

#### Scenario: At the end of a level
- **WHEN** a player has won the fight in Barracks and comes to the teleport to the Observatory
- **THEN** it is orange with the warning triangle

#### Scenario: Portal yard
- **WHEN** a player looks at the yard at the beginning
- **THEN** all six portals have the triangle and are dim

#### Scenario: Open, but not defeated
- **WHEN** a player has died against the laser boss and looks at its portal in the yard
- **THEN** it is bright orange with the triangle, and works

#### Scenario: Boss defeated
- **WHEN** the laser boss is defeated and the group comes back to the yard
- **THEN** its portal is violet without a triangle, and the others are as before

#### Scenario: Usual teleport
- **WHEN** a player looks at a teleport to a level or to a fight room
- **THEN** it is blue as before

#### Scenario: Starting over
- **WHEN** the adventure starts over
- **THEN** all ways to bosses have the triangle again
