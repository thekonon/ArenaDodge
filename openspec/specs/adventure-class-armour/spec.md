# adventure-class-armour Specification

## Purpose

Defines the armour that each class can have made in an adventure, the simple materials it is made of, and the gems of bosses that improve it or a weapon.

## Requirements

### Requirement: Simple materials
Hide and iron SHALL be two materials that lie openly in the levels of the three kingdoms, one piece in each level, without a puzzle around it. Like other materials a piece that anyone picks up counts for everyone, and each player can use it once. The sample world has 6 of each, one more than needed of hide and two of iron, so that nobody has to find all.

#### Scenario: On the way
- **WHEN** a player goes through the four levels of one kingdom and looks around
- **THEN** they find 4 pieces without solving a puzzle

#### Scenario: Two classes
- **WHEN** Ana, a Mage, uses 2 hide and Ben, a Warrior, opens his crafter's window
- **THEN** he still has all pieces that the group has found

### Requirement: Class crafters
A Hunters' crafter, a Mages' crafter and a Warriors' crafter SHALL stand in the yard of the starting area, next to the craftsman, each with a look of their own. Their window opens and works like the craftsman's, and shows the four pieces they make, what each gives and needs, and what the player has. They also use upgrade gems. They work only for their own class: others see everything, and who it is for.

#### Scenario: Making a piece
- **WHEN** a Hunter with 1 hide and 1 iron makes the Hunter's hood at the Hunters' crafter
- **THEN** they wear it at once, and no hide or iron is left

#### Scenario: Another class
- **WHEN** a Mage opens the window of the Warriors' crafter
- **THEN** they see the four pieces and that only Warriors can have them made, and no key or tap makes one

#### Scenario: Not enough
- **WHEN** a Warrior without iron wants Warrior's pauldrons
- **THEN** nothing is made, and the window says that 2 iron are missing

#### Scenario: Phone
- **WHEN** the window is open on a phone of 844 × 390
- **THEN** all pieces can be read and tapped, and the window can be closed

### Requirement: Pieces and recipes
For each class there SHALL be a piece for the head (1 hide, 1 iron), the shoulders (2 iron), the body (2 hide, 1 iron) and the feet (2 hide); 5 hide and 4 iron are enough for all four. They are crafted items: each player can make every piece of their class once, and they stay until the adventure ends or their owner drops them. The gems used on a piece stay with the player who used them, and count again when they have the piece again.

#### Scenario: All four
- **WHEN** a Mage with 5 hide and 4 iron makes everything at their crafter
- **THEN** they wear hat, mantle, robe and shoes, and nothing is left

#### Scenario: Dying
- **WHEN** a Warrior with Warrior's mail dies and is brought back
- **THEN** they still wear it

### Requirement: What class armour gives
Worn class armour SHALL give, in tiers 1, 2 and 3: the Hunter's hood 15, 25 and 35% and coat 5, 10 and 15% more attacks, the mantle of Mages 10, 20 and 30%; the Mage's hat, and cloak or pauldrons of the others, 2, 3 and 4 weapon levels; coat, robe and the Warrior's helm 1, 2 and 3 lives, the Warrior's mail 2, 3 and 4; and the boots of Hunters and Mages 15, 25 and 35% speed, those of Warriors 15, 20 and 25%.

#### Scenario: Hunter's hood
- **WHEN** a Hunter without buffs wears a Hunter's hood of tier 1
- **THEN** they attack 1.15 times as often as without it

#### Scenario: Mage's hat
- **WHEN** a Mage with the Magic wand, no upgrades and a Mage's hat of tier 2 hits a boss
- **THEN** it loses 16 health

#### Scenario: Warrior's mail
- **WHEN** a Warrior with 5 of 5 lives and nothing on their body makes Warrior's mail
- **THEN** they have 7 of 7 lives

### Requirement: Upgrade gems
Each of the six arena bosses SHALL leave one upgrade gem when it is defeated, whatever the group size and difficulty. Picked up by anyone, it counts for everyone in the group, also for those who are dead, away or join later; each player can use every gem once. The bag shows how many a player has left. Like materials, gems aren't lost by dying or continuing.

#### Scenario: Two players, one gem
- **WHEN** the laser boss is defeated and Ana picks up its gem
- **THEN** Ana and Ben can each improve one of their own things

#### Scenario: All bosses
- **WHEN** a player has defeated all six bosses and used no gem
- **THEN** they have 6 gems

### Requirement: Using a gem
The crafter of a player's class SHALL use their gems, and nobody and nothing else does: in his window a piece that the player has gets a button that raises it, in place of "Make", and below is one for the weapon in hand, also on key 5. Each says what it brings. A weapon gets 2 levels, at most 3 times, which stay when upgrades are taken out. A piece gets the next tier, at most 3, and a life it adds is there at once if it is worn.

#### Scenario: Weapon
- **WHEN** a Hunter with an empty Pistol uses a gem on it at the Hunters' crafter and hits a boss
- **THEN** it loses 3 health instead of 1, and the screen says "Pistol +2"

#### Scenario: Armour
- **WHEN** a Warrior with 3 of 7 lives uses a gem on the Warrior's mail they wear at the Warriors' crafter
- **THEN** it is of tier 2, and they have 4 of 8 lives

#### Scenario: At the most
- **WHEN** a piece is of tier 3
- **THEN** the crafter's window says so, and a gem can't be used on it

#### Scenario: Upgrades taken out
- **WHEN** a player takes the upgrades out of a weapon with 2 gems
- **THEN** it still has the 4 levels of the gems

#### Scenario: Tampered request
- **WHEN** a browser asks to use a gem that its player doesn't have, on something that isn't theirs, or away from their class's crafter
- **THEN** nothing happens

#### Scenario: In the bag
- **WHEN** a player with 2 gems chooses their weapon in the bag
- **THEN** there is no button for a gem, and the description of the gems says that the crafter of their class uses them

#### Scenario: Another class's crafter
- **WHEN** a Mage with a gem opens the window of the Hunters' crafter
- **THEN** nothing there can be raised, and it says who the crafter for mages is

#### Scenario: Weapon of all classes
- **WHEN** a Warrior with the Google blaster in hand uses a gem at the Warriors' crafter
- **THEN** the Google blaster is 2 levels higher

#### Scenario: Phone
- **WHEN** the window is open on a phone of 844 × 390, with a gem left
- **THEN** all four pieces and the weapon can be read and tapped, and the window can be closed
