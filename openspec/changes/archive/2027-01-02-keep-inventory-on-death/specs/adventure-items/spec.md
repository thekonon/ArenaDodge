# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
