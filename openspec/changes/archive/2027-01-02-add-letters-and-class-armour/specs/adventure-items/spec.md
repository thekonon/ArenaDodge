# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Letters
A letter SHALL have the title and text its designer wrote. Its owner reads it from the inventory, with its line breaks. A text that is longer than the page can be scrolled. The text is always shown exactly as written, never as formatting or code. Each player can take every letter once: it stays there for the others and looks faded to whoever has it. Letters stay with their owner until the adventure ends, also after death, and can't be dropped.

#### Scenario: Reading
- **WHEN** a player picks up the letter "Torn note" with the text "The key is\nin the garden", and chooses it in the inventory
- **THEN** they see the title and both lines

#### Scenario: For a teammate
- **WHEN** Ana has taken a letter and Ben walks over it
- **THEN** both have it in their bag

#### Scenario: Special characters
- **WHEN** the text has "<b>Run!</b>"
- **THEN** it shows exactly these characters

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

### Requirement: Dropping items
In a group's adventure a living player SHALL drop an item with the Drop button in the inventory. One piece of it then lies where they stand, like any item on the ground, and is theirs no more. Keys, dynamite, turrets, hearts, boss weapons, buffs and powers can be dropped; Dash, letters, weapons and gear of the slots, crafted items, materials and upgrades inside a weapon can't. The inventory stays open.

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

### Requirement: Seeing items
Each kind of item SHALL look different on the ground and in the inventory. When a player picks up an item, everyone in the group sees for 3 seconds who has it and what it is; only of a letter just its new owner does.

#### Scenario: Teammate finds a key
- **WHEN** Ben picks up the "Cellar key" in another room
- **THEN** Ana sees that Ben has the Cellar key

#### Scenario: Your own
- **WHEN** a solo player picks up a letter
- **THEN** they see its name, and that R reads it
