# adventure-items Specification

## Purpose

Defines the items players find in an adventure, what each one does, the doors and cracked walls they open, and the inventory that shows them.

## Requirements

### Requirement: Picking up items
An item on the ground SHALL be picked up by the first player whose character's centre comes within 30 units of its centre. It disappears for everyone and is theirs. If two arrive in the same moment, one of them gets it. Nobody picks up what they dropped themselves before they have been further away from it. There is no limit to what a player can carry.

#### Scenario: First one there
- **WHEN** Ana walks over a key while Ben is 100 units away
- **THEN** Ana has the key, and it is gone from the ground on both screens

#### Scenario: Both at once
- **WHEN** Ana and Ben reach the same key in the same moment
- **THEN** exactly one of them has it

#### Scenario: Dropped yourself
- **WHEN** Ana drops a key and stays where she is
- **THEN** it stays on the ground; once she has been more than 30 units away and comes back, she picks it up

### Requirement: Buffs
A movement speed buff SHALL make its owner walk 10% faster, and an attack speed buff SHALL make them fire 20% more often. Buffs of the same kind add up, to at most 5 that count. They never run out while the adventure goes on, and only work for the player who has them.

#### Scenario: Two movement buffs
- **WHEN** a player with 2 movement speed buffs holds D for 1 second
- **THEN** the character moves 288 units

#### Scenario: Attack speed
- **WHEN** a group member without a rank bonus has 5 attack speed buffs and holds Space for 10 seconds
- **THEN** they fire 120 bullets, give or take one, instead of 60

#### Scenario: Teammate
- **WHEN** Ana has a movement speed buff and Ben has none
- **THEN** Ben walks at 240 units per second

### Requirement: Keys and locked doors
A locked door SHALL stop characters and bullets like a wall. It opens when a player who has the key it needs comes within 5 units of touching it, and then stays open for everyone. The key is kept and opens every door that needs it. The key of a dead teammate in the group opens doors for the living too, as if they had it, so that nobody is stuck while it can't be taken from the body. A player next to a locked door whose key neither they nor a dead teammate has sees which one it needs.

#### Scenario: Opening
- **WHEN** Ana walks against a door that needs the "Cellar key", and she has it
- **THEN** the door is gone for the whole group, and she still has the key

#### Scenario: Without the key
- **WHEN** Ben walks against that door without the key
- **THEN** it stays closed, and he sees that it needs the "Cellar key"

#### Scenario: Teammate has the key
- **WHEN** Ana has the key but is in another room, and Ben stands at the door
- **THEN** it stays closed

#### Scenario: The one with the key is dead
- **WHEN** Ben dies with the Copper key, and Ana walks against the door that needs it
- **THEN** it opens, and Ben still has the key

#### Scenario: Alive but elsewhere
- **WHEN** Ben is alive in another room with the Copper key, and Ana walks against the door
- **THEN** it stays locked, and she sees that it needs the Copper key

### Requirement: Dynamite and cracked walls
A player with dynamite SHALL light it with key 1, from the inventory or with the touch button. It lies where they stand and explodes 3 seconds later. Every cracked wall in that room with any part within 120 units of it is gone for everyone. The blast goes through other walls, and hurts nobody and nothing else. Until then a cracked wall stops characters and bullets like a wall, and looks different from one.

#### Scenario: Blowing up a wall
- **WHEN** Ana lights dynamite 50 units from a cracked wall
- **THEN** 3 seconds later the wall is gone on every member's screen

#### Scenario: Too far away
- **WHEN** the cracked wall is 200 units from the dynamite
- **THEN** it stays

#### Scenario: Standing in the blast
- **WHEN** a player stands on the dynamite when it explodes
- **THEN** nothing happens to them

### Requirement: Dynamite comes back
After it explodes, dynamite SHALL lie again where the room's designer placed it, so that using it in the wrong place never makes the adventure impossible.

#### Scenario: Wasted
- **WHEN** a player lights the world's only dynamite far from any cracked wall
- **THEN** after the explosion it lies at its first place, and can be picked up again

### Requirement: Turrets from the ground
A player with a turret SHALL place it in their own room with key 3 and a click, from the inventory, or with the touch button, under Survival's rules for where one fits. Everyone sees it, and it doesn't stop characters or bullets. Any player within 40 units of it takes it back with key 3 or the touch button. It shoots at enemies in its room and is worn down by them as in Survival. Destroyed, it lies at its first place again.

#### Scenario: Placing
- **WHEN** a player with a turret presses 3 and clicks a free place in view
- **THEN** the turret stands there for everyone, and is no longer in their inventory

#### Scenario: Taking it back
- **WHEN** Ben stands next to the turret that Ana placed and presses 3
- **THEN** the turret is gone from the room and in Ben's inventory

#### Scenario: In a wall
- **WHEN** they click on a wall
- **THEN** nothing is placed and they can click again

#### Scenario: Shooting
- **WHEN** a chaser is 300 units from a turret in the same room with nothing in between, and a living player is in the room
- **THEN** the turret shoots at it once a second

#### Scenario: Destroyed
- **WHEN** a turret's health reaches 0
- **THEN** it is gone from the room and lies where its designer placed it, for anyone to pick up

### Requirement: Letters
A letter SHALL have the title and text its designer wrote. Its owner reads it from the inventory, with its line breaks. A text that is longer than the page can be scrolled. The text is always shown exactly as written, never as formatting or code. Each player can take every letter once: it stays there for the others and looks faded to whoever has it. Letters stay with their owner, also after death, until they drop them.

#### Scenario: Reading
- **WHEN** a player picks up the letter "Torn note" with the text "The key is\nin the garden", and chooses it in the inventory
- **THEN** they see the title and both lines

#### Scenario: For a teammate
- **WHEN** Ana has taken a letter and Ben walks over it
- **THEN** both have it in their bag

#### Scenario: Special characters
- **WHEN** the text has "<b>Run!</b>"
- **THEN** it shows exactly these characters

### Requirement: Inventory
B or the touch Bag button SHALL open the inventory during an adventure, and B or Esc close it. It shows the slots of this player (see `adventure-gear`) and the items they carry on its tabs, equal ones together with their number. While it is open, a solo adventure stands still. In a group only the player's own character stands still, and the others play on. P closes it and opens the menu.

#### Scenario: Group plays on
- **WHEN** Ana opens her inventory
- **THEN** her character stands still, and Ben can still move, shoot and pick up items

#### Scenario: Solo stands still
- **WHEN** a solo player has the inventory open for 10 seconds
- **THEN** the time has not gone up, and lit dynamite has not burned down

#### Scenario: Equal items
- **WHEN** a player has 3 movement speed buffs and 1 key
- **THEN** the inventory shows the buff once with "×3", and the key

#### Scenario: Not in Survival
- **WHEN** a player presses B in Survival or on the adventure's complete screen
- **THEN** nothing happens

### Requirement: Item descriptions
With the mouse over an item in the inventory, or over one on the ground in their view, the player SHALL see its name and what it does. Clicking or tapping an item in the inventory keeps its description shown, with a button to use it if it can be used (Read, Light, Place, Put on, Take in hand or Upgrade), and one to drop it if it can be dropped, also for what is worn or held. Using dynamite or a turret closes the inventory.

#### Scenario: Hovering in the inventory
- **WHEN** the mouse is over a movement speed buff
- **THEN** its name and "You walk 10% faster" are shown, and disappear when the mouse leaves

#### Scenario: Hovering on the ground
- **WHEN** the mouse is over a key that lies in the room
- **THEN** its name and what it does are shown next to it

#### Scenario: Touch
- **WHEN** a touch player taps dynamite in the inventory
- **THEN** its description and a Light button are shown, and tapping Light lights it and closes the inventory

#### Scenario: Drop button
- **WHEN** a player chooses a movement speed buff in the inventory, then the Winged boots they wear, and then steel
- **THEN** the buff and the boots have a Drop button, and the steel has none

#### Scenario: Alone
- **WHEN** a solo player chooses a key in the inventory
- **THEN** there is a Drop button, as in a group

### Requirement: Seeing items
Each kind of item SHALL look different on the ground and in the inventory. When a player picks up an item, everyone in the group sees for 3 seconds who has it and what it is; only of a letter just its new owner does.

#### Scenario: Teammate finds a key
- **WHEN** Ben picks up the "Cellar key" in another room
- **THEN** Ana sees that Ben has the Cellar key

#### Scenario: Your own
- **WHEN** a solo player picks up a letter
- **THEN** they see its name, and that R reads it

### Requirement: Leaving with items
When a player goes while others play on, their keys and dynamite SHALL lie on the ground where they were, for anyone to pick up: at once after Leave, and after 2 minutes of play (5 after the adventure was restored) when they reloaded or lost the connection. Everything else stays theirs for when they join again. Lit dynamite and placed turrets stay in the world.

#### Scenario: Leaving with the key
- **WHEN** Ana leaves while she has the Cellar key
- **THEN** it lies where she stood, and Ben can pick it up

#### Scenario: Coming back
- **WHEN** she joins again
- **THEN** she is where she was with her other things, picks up the key if nobody has taken it, and opened doors are still open

#### Scenario: Lost connection
- **WHEN** Ana loses the connection while she has the Cellar key and a heart, and Ben plays on for 2 minutes
- **THEN** the key lies where she stood from then on, and she still has the heart when she joins again

#### Scenario: Nobody left
- **WHEN** Ana is the last connected player, leaves with the Cellar key, and joins again
- **THEN** she still has the key

### Requirement: Items start fresh
When an adventure starts, or starts again, every item SHALL lie at its first place, every door is locked, every cracked wall stands, every inventory and purse is empty, and everyone is level 1 with only the first weapon of their class. Apart from the saved adventure itself (see `adventure-save`), nothing from an adventure is kept: it never changes the saved progress, a wallet or an account's total score.

#### Scenario: Playing again
- **WHEN** a group completes the adventure and plays it again
- **THEN** nobody has buffs or items, and all of them can be found again

#### Scenario: Survival afterwards
- **WHEN** a solo player with 3 movement speed buffs leaves and starts Survival
- **THEN** they walk at the speed of their own upgrades

### Requirement: Items react at once in groups
In a group, picking up an item, opening a door, and using dynamite or a turret SHALL show on your own screen as quickly as in solo. The server decides who gets an item, and corrects your screen when a teammate was first.

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms walks against a door they have the key for
- **THEN** it opens at once on their screen, and they are not moved back when the server replies

#### Scenario: Teammate was first
- **WHEN** the server gave the item to Ben a moment before Ana reached it
- **THEN** Ana may see it in her inventory for a moment, and then only Ben has it

### Requirement: Piercing power
The piercing power SHALL be an upgrade that raises the level of the weapon it is put into by 1, until the adventure ends (see `adventure-classes`). A bullet or ball with damage left after defeating an enemy flies on, as in Survival. Having it twice changes nothing.

#### Scenario: Group member
- **WHEN** a Hunter in a group with the piercing power in their Pistol hits a chaser that takes 2 hits with one bullet
- **THEN** the chaser is defeated

#### Scenario: With Survival's Piercing
- **WHEN** a solo player with Piercing level 3 has the power in their Pistol and hits a boss once
- **THEN** the boss loses 3 health

#### Scenario: Teammate and turrets
- **WHEN** Ana has the power in her weapon
- **THEN** the bullets of Ben and of turrets deal as much damage as before

### Requirement: Shield power
A player who has the shield power SHALL have a shield, shown around their character. It takes the next hit in place of a life and keeps them safe for 1 second, as in Survival. It is back 30 seconds after it was used, again and again until the adventure ends. The player sees whether it is ready. Having it twice changes nothing.

#### Scenario: Taking a hit
- **WHEN** a player with a ready shield and 2 lives is touched by a shot
- **THEN** they still have 2 lives, and the shield is gone

#### Scenario: Back again
- **WHEN** 30 seconds of the adventure's time have passed since then
- **THEN** the shield is back

#### Scenario: Two hits
- **WHEN** they are hit again 10 seconds after the shield was used
- **THEN** they lose a life

### Requirement: Arena power-ups
The power-ups of an arena (see `adventure-bosses`) SHALL be picked up like items, look different from each other, and work until the adventure ends. Damage is an upgrade: it raises the level of the weapon it is put into by 1, without limit. Attack speed and movement speed are the same buffs as elsewhere, and the shield is the shield power. A life is used at once: its owner has 1 more. The others are kept and lost like buffs.

#### Scenario: Three damage power-ups
- **WHEN** a Hunter with 3 damage power-ups and the piercing power in their Pistol hits a boss once
- **THEN** it loses 5 health

#### Scenario: Teammate
- **WHEN** Ana takes a damage power-up and puts it in
- **THEN** Ben's bullets and those of turrets deal as much damage as before

#### Scenario: A life
- **WHEN** a player with 1 life takes a life power-up
- **THEN** they have 2 lives, and nothing is added to their inventory

#### Scenario: Dying and leaving
- **WHEN** a player with 2 damage power-ups dies and is brought back
- **THEN** they still have them; also after leaving the group and joining again

#### Scenario: In the inventory
- **WHEN** a player who carries 3 damage power-ups opens the inventory
- **THEN** it shows damage once with "×3", and what it does

#### Scenario: Two of the same kind
- **WHEN** two damage power-ups lie apart and Ana takes one
- **THEN** the other one is still there

### Requirement: Heavy rounds
Heavy rounds are an upgrade that only bosses leave behind. They SHALL raise the level of the weapon they are put into by 3, until the adventure ends, on top of the piercing power and all damage levels. A bullet or ball with damage left after defeating an enemy flies on. They are kept and lost like powers. A player who already has them, also in a weapon, doesn't pick up more, so that a teammate can.

#### Scenario: On a boss
- **WHEN** a Hunter with heavy rounds and nothing else in their Pistol hits a boss once
- **THEN** it loses 4 health

#### Scenario: Through several enemies
- **WHEN** their bullet flies at four red chasers standing in a row, and a fifth behind them
- **THEN** the first four are defeated, and the fifth isn't hit

#### Scenario: Together with others
- **WHEN** a Hunter with heavy rounds, the piercing power and 2 damage levels in their Pistol hits a boss once
- **THEN** it loses 7 health

#### Scenario: Teammate
- **WHEN** Ana has heavy rounds in her weapon
- **THEN** the bullets of Ben and of turrets deal as much damage as before

#### Scenario: The second ones
- **WHEN** Ana has heavy rounds and walks over those of the other boss, and then Ben does
- **THEN** they stay on the ground for Ana, and Ben gets them

### Requirement: A hint at cracked walls
A living player within 20 units of touching a cracked wall SHALL see that dynamite can blow it up. If they carry dynamite, they see how to light it instead: key 1, or the Dynamite button on a touch screen. The hint is gone while dynamite burns that will blow up this wall, and once the wall is gone. It only depends on what the player carries, not on teammates, and doesn't say where dynamite lies. Hints about death, closed teleports, locked doors and dead teammates come first.

#### Scenario: Without dynamite
- **WHEN** Ben walks against a cracked wall and carries no dynamite
- **THEN** he sees that it is cracked and that dynamite can blow it up

#### Scenario: With dynamite
- **WHEN** Ana stands at the wall with dynamite and plays with a keyboard
- **THEN** she sees that key 1 lights her dynamite

#### Scenario: On a phone
- **WHEN** a touch player stands at the wall with dynamite
- **THEN** they see that the Dynamite button lights it, and the hint covers no button

#### Scenario: Lit
- **WHEN** Ana lights dynamite next to the wall and stays there
- **THEN** neither she nor Ben beside her sees the hint, and it doesn't come back after the explosion

#### Scenario: Lit too far away
- **WHEN** dynamite burns 200 units from the wall, and Ben stands at the wall
- **THEN** he still sees the hint

#### Scenario: Further away
- **WHEN** a player is 100 units from the wall
- **THEN** they see no hint

#### Scenario: A teammate has it
- **WHEN** Ana carries dynamite and Ben, who has none, stands at the wall
- **THEN** Ben sees that dynamite can blow it up, not how to light it

### Requirement: Room in the inventory
Each tab of the inventory but Notes SHALL show up to 20 kinds of items at once without scrolling, in rows of 4. With more, the rows scroll up and down only, and no scrollbar covers an item. The whole window with its tabs fits on the screen.

#### Scenario: Everything
- **WHEN** a player carries 17 kinds of items of one tab and opens it
- **THEN** all 17 are seen whole, on a desktop and on a phone

#### Scenario: Even more
- **WHEN** a player carries 21 kinds of items of one tab
- **THEN** they can scroll to the last one, and the fourth item of each row is seen whole

### Requirement: Dash
A player who has Dash SHALL dash with key Q or the Dash button: 200 units within 0.2 seconds, in the direction they steer, or aim if they don't. Meanwhile nothing can hurt them, and they pass through enemies and shots. Walls, closed doors and holes stop them. Snow doesn't slow it, and on ice they stand still afterwards if they don't steer. They can do it every 4 seconds, and see when it is ready.

#### Scenario: Through a crowd
- **WHEN** a player with 3 chasers in front of them dashes through
- **THEN** they are 200 units further, and have lost no life

#### Scenario: Into a wall
- **WHEN** a wall is 80 units away
- **THEN** they stop at the wall

#### Scenario: Too early
- **WHEN** they press Q again 2 seconds later
- **THEN** nothing happens

#### Scenario: Without it
- **WHEN** a player without Dash presses Q
- **THEN** nothing happens, and there is no button

### Requirement: Dash for everyone
Dash SHALL stay where it lies when a player takes it, so that each player can take it once. It works until the adventure ends, also after dying and being brought back.

#### Scenario: Two players
- **WHEN** Ana takes Dash and Ben walks over the same place later
- **THEN** both have it

#### Scenario: A second time
- **WHEN** Ana walks over it again
- **THEN** nothing changes

#### Scenario: Joined late
- **WHEN** Cleo joins after the main boss is defeated and walks to the Throne Room
- **THEN** she can take it

### Requirement: Ricochet
The bullets of a player with Ricochet, also those of their cannons and the ring cannon, SHALL bounce off the first wall, closed door or edge of the room they meet, at the angle they came, and fly on with the damage they have left. At the second one they are gone. An ice guard's shield stops them.

#### Scenario: Round the shield
- **WHEN** a bullet flies past an ice guard, bounces off the wall behind it and hits its back
- **THEN** the guard is hurt

#### Scenario: Second wall
- **WHEN** the bullet then meets another wall
- **THEN** it is gone

#### Scenario: Corner
- **WHEN** a bullet flies straight into a corner
- **THEN** it comes back out of it, and is never inside a wall

### Requirement: Frost rounds
Whoever is hit by a bullet of a player with Frost rounds and survives SHALL walk at 60% of their speed for 2 seconds, and an arena's boss at 80%. More hits begin the 2 seconds anew and don't add up. Attacks, charges and shots stay as fast as they are. Enemies that are slowed look frosty.

#### Scenario: Runner
- **WHEN** a runner with 3 health is hit once
- **THEN** it runs at 126 units per second for 2 seconds

#### Scenario: Charge
- **WHEN** the charging beast is hit during a charge
- **THEN** the charge is as fast as before

### Requirement: Ricochet and Frost rounds as powers
Ricochet and Frost rounds SHALL go to the first player who walks over them, and work for them until the adventure ends, as piercing does: they stay with a dead player, and are gone with one who leaves. A player who has one leaves a second one on the ground. All three new ones are in the inventory with what they do, on the map while they lie there, and in the list of things that can be given by command.

#### Scenario: First one there
- **WHEN** Ana takes Ricochet before Ben
- **THEN** only her bullets bounce

#### Scenario: Given
- **WHEN** the host types `give ricochet ben`
- **THEN** Ben's bullets bounce

### Requirement: Dropping items
A living player, alone or in a group, SHALL drop any item they carry, wear or hold with the Drop button in the inventory, which stays open. One piece of it then lies where they stand, like any item on the ground, and is theirs no more. Only what isn't an item of their own has no such button: materials and gems, which belong to everyone, the first weapon of a class, and levels. Upgrades inside a weapon have to be taken out first.

#### Scenario: A key for Ben
- **WHEN** Ana drops the Cellar key and Ben walks over it
- **THEN** Ben has it, everyone sees that he does, and it no longer opens doors for Ana

#### Scenario: One of several
- **WHEN** Ana has 6 movement speed buffs and presses Drop twice
- **THEN** she has 4, two lie on the ground, and the inventory is still open

#### Scenario: The last one
- **WHEN** she drops the only key she has
- **THEN** it is gone from her inventory, and nothing is chosen there

#### Scenario: Teammate next to you
- **WHEN** Ben stands 20 units from Ana when she drops a heart
- **THEN** he has it at once

#### Scenario: Playing alone
- **WHEN** a solo player drops a turret, goes away and comes back
- **THEN** it still lies there, and they pick it up again

#### Scenario: Left behind
- **WHEN** a dropped item lies there and everyone goes on
- **THEN** it stays there and on the map until someone takes it or the adventure starts again

#### Scenario: Tampered request
- **WHEN** a browser asks to drop something that its player doesn't have, or materials, or asks while they are dead
- **THEN** nothing happens

### Requirement: Dropped buffs and powers
A buff or power that is dropped SHALL stop working for its old owner at once and work for whoever takes it. A player who has dropped their only shield power has no shield; the time until it is back is each player's own. A player who already has a power that works only once leaves it on the ground.

#### Scenario: Speed
- **WHEN** Ana with 1 movement speed buff drops it and Ben, who has none, takes it
- **THEN** Ana walks at 240 units per second and Ben at 264

#### Scenario: Shield
- **WHEN** Ana drops her only shield power while her shield is ready, and is hit
- **THEN** she loses a life

#### Scenario: Shield taken back
- **WHEN** her shield was used 10 seconds ago, she drops the power, goes away and takes it again
- **THEN** the shield isn't ready at once

#### Scenario: Bought damage
- **WHEN** Ana, who has put a skill point into attack speed, drops her only attack speed buff
- **THEN** she still attacks 10% more often, and her skill point can't be dropped

#### Scenario: Ben has it already
- **WHEN** Ana drops heavy rounds and Ben, who has some, walks over them
- **THEN** they stay on the ground

### Requirement: Dropping reacts at once
In a group, dropping SHALL show on the player's own screen as quickly as picking up. The server decides what was dropped and who gets it, and no press is lost or counted twice.

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms drops a key
- **THEN** it lies on the ground on their screen at once, and doesn't jump back into the inventory when the server replies

#### Scenario: Two quick presses
- **WHEN** they press Drop twice within a tenth of a second with 3 hearts
- **THEN** they have 1 heart left, on both screens

### Requirement: Reading at once
After picking up a letter a player SHALL see its name and how to read it: with R, or the Read button on a touch device. That opens the bag with the newest letter on its page, and R again closes it. The Read button is there until that letter was opened. R does the same later for the letter found last. Teammates get no message about letters of others.

#### Scenario: A new letter
- **WHEN** a player walks over the letter "Red Gate" and presses R
- **THEN** they read its text at once, and R closes it again

#### Scenario: On a phone
- **WHEN** a touch player picks up a letter
- **THEN** a Read button appears, and is gone once they have opened the letter

#### Scenario: No letter yet
- **WHEN** a player without letters presses R
- **THEN** nothing happens

### Requirement: Dropping gear and weapons
Gear that is dropped while worn SHALL be taken off first, with its lives at most. In place of a weapon that is dropped while held, the player holds their class's first one, and the upgrades inside go into the bag. Only who can use a weapon or a piece of class armour picks it up, and nobody takes a second piece of gear, weapon or crafted item of a kind. Gear that somebody has dropped never again brings them lives that they had lost.

#### Scenario: Worn
- **WHEN** a player with 5 of 5 lives drops the Plate armour they wear
- **THEN** it lies there, its place is empty, and they have 3 of 3 lives

#### Scenario: In hand
- **WHEN** a Warrior holds the sword with 3 damage upgrades inside and drops it
- **THEN** they hold the knife, and have the 3 upgrades in their bag

#### Scenario: No free healing
- **WHEN** a player with 1 of 5 lives drops the Plate armour, goes away, comes back and picks it up
- **THEN** they wear it again and have 1 of 5 lives

#### Scenario: For a teammate
- **WHEN** Ana drops Winged boots that she made, and Ben, who has none, walks over them
- **THEN** he wears them, and a third player who has some leaves them there

#### Scenario: Other class
- **WHEN** a Mage walks over a Warrior's helm or a sword that a teammate dropped
- **THEN** it stays there

### Requirement: Dropped pieces don't pile up
What lies somewhere for every player, such as letters, found weapons, simple gear and Dash, SHALL still lie there after somebody has dropped theirs, and they can take it again. The dropped piece goes to the first player who can take it. Of each such thing at most one dropped piece lies in the adventure: when another is dropped, the older one is gone.

#### Scenario: A letter twice
- **WHEN** Ana drops a letter, takes it again at its first place, and drops it in another room
- **THEN** one dropped copy lies in the other room, and the one at its first place is there for everyone

#### Scenario: A weapon for Ben
- **WHEN** Ana and Ben are Hunters, she drops her Shotgun next to him, and he has none
- **THEN** he has it, and it lies there no more

### Requirement: Tabs in the inventory
The inventory SHALL have four tabs: Wearable (the slots, gear and weapons), Materials (materials and upgrade gems), Notes (letters) and Other (everything else). Each thing is on exactly one. A tab shows how many things are on it, equal ones counted each and the slots not counted, and says so if it is empty. Changing the tab ends the choice of an item. Level, skill points, coins and Close are visible on every tab.

#### Scenario: Everything in its place
- **WHEN** a player carries a leather cap, a shotgun, a key, a health potion, a damage power-up and a letter, and 2 steel are left
- **THEN** the cap and the shotgun are on Wearable, the steel on Materials, the letter on Notes, and the key, the potion and the power-up on Other

#### Scenario: Numbers
- **WHEN** a player has 3 movement speed buffs and 1 key
- **THEN** Other shows the number 4

#### Scenario: Empty tab
- **WHEN** a player without letters clicks or taps Notes
- **THEN** it says that they have no notes yet, and the slots aren't shown

#### Scenario: Changing the tab
- **WHEN** a player has chosen a key on Other, goes to Materials and back
- **THEN** no item is chosen

#### Scenario: Something new while it is open
- **WHEN** Ben picks up 1 hide, which counts for everyone in the group, while Ana has Other open
- **THEN** the number on Materials goes up for her, and Other stays open

### Requirement: Tab that opens first
The inventory SHALL open on the tab this player chose last since the page was loaded, and on Wearable before that. Reading the newest letter with R or the Read button opens Notes with that letter, and doesn't count as a choice.

#### Scenario: First time
- **WHEN** a player opens the inventory for the first time
- **THEN** Wearable is open

#### Scenario: Opened again
- **WHEN** a player goes to Materials, closes the inventory and opens it again
- **THEN** Materials is open

#### Scenario: Newest letter
- **WHEN** a player who chose Other last presses R, closes the letter, and presses B
- **THEN** R shows the letter on Notes, and B shows Other

### Requirement: List of notes
Notes SHALL show each letter as a row with its title, the newest first. A title that is too long for its row is cut off with "…", and is seen whole once the letter is chosen.

#### Scenario: Three letters
- **WHEN** a player has found "Torn note", then "Old map", then "Warning"
- **THEN** the rows say "Warning", "Old map", "Torn note", from top to bottom

#### Scenario: Many letters
- **WHEN** a player has all 35 letters of the world
- **THEN** they can scroll to the oldest, on a desktop and on a phone
