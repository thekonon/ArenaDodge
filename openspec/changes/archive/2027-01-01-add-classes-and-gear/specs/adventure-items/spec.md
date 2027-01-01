## MODIFIED Requirements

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

### Requirement: Inventory
B or the touch Bag button SHALL open the inventory during an adventure, and B or Esc close it. It shows the slots of this player (see `adventure-gear`) and the items they carry, equal ones together with their number, or says that there are none. While it is open, a solo adventure stands still. In a group only the player's own character stands still, and the others play on. P closes it and opens the menu.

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
With the mouse over an item in the inventory, or over one on the ground in their view, the player SHALL see its name and what it does. Clicking or tapping an item in the inventory keeps its description shown, with a button to use it if it can be used (Read, Light, Place, Put on, Take in hand or Upgrade), and in a group one to drop it if it can be dropped. Using dynamite or a turret closes the inventory.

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
- **WHEN** a group member chooses a movement speed buff in the inventory, and then Winged boots
- **THEN** the buff has a Drop button and the boots have none

#### Scenario: Alone
- **WHEN** a solo player chooses a key in the inventory
- **THEN** there is no Drop button

### Requirement: Dropping items
In a group's adventure a living player SHALL drop an item with the Drop button in the inventory. One piece of it then lies where they stand, like any item on the ground, and is theirs no more. Keys, dynamite, turrets, letters, hearts, boss weapons, buffs and powers can be dropped; Dash, weapons and gear of the slots, crafted items, materials and upgrades inside a weapon can't. The inventory stays open.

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

#### Scenario: Left behind
- **WHEN** a dropped item lies there and everyone goes on
- **THEN** it stays there and on the map until someone takes it or the adventure starts again

#### Scenario: Tampered request
- **WHEN** a browser asks to drop something that its player doesn't have or that can't be dropped, or asks while they are dead
- **THEN** nothing happens

### Requirement: Items start fresh
When an adventure starts, or starts again, every item SHALL lie at its first place, every door is locked, every cracked wall stands every inventory and purse is empty, and everyone has only the first weapon of their class. Apart from the saved adventure itself (see `adventure-save`), nothing from an adventure is kept: it never changes the saved progress, a wallet or an account's total score.

#### Scenario: Playing again
- **WHEN** a group completes the adventure and plays it again
- **THEN** nobody has buffs or items, and all of them can be found again

#### Scenario: Survival afterwards
- **WHEN** a solo player with 3 movement speed buffs leaves and starts Survival
- **THEN** they walk at the speed of their own upgrades
