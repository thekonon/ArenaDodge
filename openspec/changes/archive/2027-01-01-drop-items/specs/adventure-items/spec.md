# adventure-items Delta

## ADDED Requirements

### Requirement: Dropping items
In a group's adventure a living player SHALL drop an item with the Drop button in the inventory. One piece of it then lies where they stand, like any item on the ground, and is theirs no more. Keys, dynamite, turrets, letters, hearts, boss weapons, buffs and powers can be dropped; Dash, crafted items and materials can't. The inventory stays open.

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

### Requirement: Dropped buffs and powers
A buff or power that is dropped SHALL stop working for its old owner at once and work for whoever takes it. A player who has dropped their only shield power has no shield; the time until it is back is each player's own. Dropping something bought doesn't let a player buy more of it. A player who already has a power that works only once leaves it on the ground.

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
- **WHEN** Ana has bought both levels of damage in the shop and drops one
- **THEN** damage is still sold out for her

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

## MODIFIED Requirements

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

### Requirement: Item descriptions
With the mouse over an item in the inventory, or over one on the ground in their view, the player SHALL see its name and what it does. Clicking or tapping an item in the inventory keeps its description shown, with a button to use it if it can be used (Read, Light or Place), and in a group one to drop it if it can be dropped. Using dynamite or a turret closes the inventory.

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
