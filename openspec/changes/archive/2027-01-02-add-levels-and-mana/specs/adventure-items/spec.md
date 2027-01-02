# Spec Delta

## MODIFIED Requirements

### Requirement: Items start fresh
When an adventure starts, or starts again, every item SHALL lie at its first place, every door is locked, every cracked wall stands, every inventory and purse is empty, and everyone is level 1 with only the first weapon of their class. Apart from the saved adventure itself (see `adventure-save`), nothing from an adventure is kept: it never changes the saved progress, a wallet or an account's total score.

#### Scenario: Playing again
- **WHEN** a group completes the adventure and plays it again
- **THEN** nobody has buffs or items, and all of them can be found again

#### Scenario: Survival afterwards
- **WHEN** a solo player with 3 movement speed buffs leaves and starts Survival
- **THEN** they walk at the speed of their own upgrades

### Requirement: Dropping items
In a group's adventure a living player SHALL drop an item with the Drop button in the inventory. One piece of it then lies where they stand, like any item on the ground, and is theirs no more. Keys, dynamite, turrets, hearts, potions, boss weapons, buffs and powers can be dropped; Dash, letters, weapons and gear of the slots, crafted items, materials and upgrades inside a weapon can't. The inventory stays open.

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
