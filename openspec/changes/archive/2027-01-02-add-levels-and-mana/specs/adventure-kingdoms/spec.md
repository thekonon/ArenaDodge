# Spec Delta

## MODIFIED Requirements

### Requirement: Starting area
The adventure SHALL begin on the left half of a room of two screens without enemies. Signs on its floor say which controls there are (moving, aiming, shooting, skill, bag, map, shop, letters, menu), what the goal is, and how teleports work. All of them can be read from the start point, on a desktop and a phone, and nothing covers them. A teleport on the right of that half leads to the crossroads and back, and one at the bottom to the combat guide and back. The portal yard is on the right half.

#### Scenario: Reading the controls
- **WHEN** a player starts an adventure and doesn't move
- **THEN** they can read all signs, and the controls named are those of their device

#### Scenario: Skipping the guide
- **WHEN** a player walks straight to the teleport to the crossroads
- **THEN** they are at the crossroads, without having been in the combat guide

### Requirement: Portal yard
The right half of the starting area SHALL be a yard with the craftsman, the three class crafters and six portals, to the arenas of the three kingdoms, the Throne Room, the Ice Throne and the Volcano's Heart. A letter says which is which and when they open, who the crafters are, and that they use the gems of bosses. Each of those arenas has a portal back to the yard, which works once its boss is defeated.

#### Scenario: Back to a boss
- **WHEN** a group died at the laser boss, continues at the crossroads and walks to the yard
- **THEN** its portal takes them straight into the Observatory, and the fight begins

#### Scenario: After a boss
- **WHEN** the Frost King is defeated and a player steps on the portal in his arena
- **THEN** they are in the yard, and can walk to the crossroads

#### Scenario: First look
- **WHEN** a new player opens the craftsman's window in the yard
- **THEN** they see all that can be made and what it needs

### Requirement: A fair fortress
A player alone SHALL be able to get through the fortress with what they have after two kingdoms. The crafted items make the two great bosses easier, but no fight with them trivial, except that a Warrior with the sword can beat the main boss quickly on Easy. Hearts for dead teammates lie in levels 3 and 6.

#### Scenario: Solo
- **WHEN** a test player that hits with half its shots plays the 6 levels 10 times on Easy, after two kingdoms
- **THEN** it gets to the Workshop at least 5 times without starting over

#### Scenario: With everything crafted
- **WHEN** it then fights the main boss and the Frost King 10 times each on every difficulty with all six items
- **THEN** no fight takes less than 30 seconds, except some of a Warrior with the sword against the main boss on Easy, which take at least 15
