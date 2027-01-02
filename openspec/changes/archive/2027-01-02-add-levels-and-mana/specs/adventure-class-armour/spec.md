# Spec Delta

## MODIFIED Requirements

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
