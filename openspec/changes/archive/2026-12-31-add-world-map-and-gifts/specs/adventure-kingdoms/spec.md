# Spec Delta

## MODIFIED Requirements

### Requirement: Starting area
The adventure SHALL begin in a room of one screen without enemies. Signs on its floor say which controls there are (moving, aiming, shooting, bag, map, shop, using items, menu), what the goal is, and how teleports work. All of them can be read from the start point, on a desktop and on a phone, without anything covering them. A teleport on the right leads to the crossroads and back, and one at the bottom to the combat guide and back.

#### Scenario: Reading the controls
- **WHEN** a player starts an adventure and doesn't move
- **THEN** they can read all signs, and the controls named are those of their device

#### Scenario: Skipping the guide
- **WHEN** a player walks straight to the teleport on the right
- **THEN** they are at the crossroads, without having been in the combat guide
