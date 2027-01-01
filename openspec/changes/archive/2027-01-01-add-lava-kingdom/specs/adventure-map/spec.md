# Spec Delta

## MODIFIED Requirements

### Requirement: What the map shows
The map SHALL show the explored parts of rooms, true to scale and in the colours of their themes: floor, walls, closed doors, cracked walls, teleports, portals, volcanoes, shops, items on the ground, and the exit once it is there. An opened door or blown up wall is gone from it. Each room with an explored part has its name on it. Coins and enemies are not shown.

#### Scenario: Opened door
- **WHEN** a door that is on the map is opened
- **THEN** the map shows a way through there

#### Scenario: Exit
- **WHEN** the throne room is explored and its boss is not yet defeated
- **THEN** no exit is on the map

#### Scenario: Shop
- **WHEN** a player has seen the shop at the crossroads
- **THEN** it can be recognised on the map

### Requirement: Where rooms are on the map
Each room SHALL have a fixed place on the map that doesn't change while exploring: further right the more teleports it is from the start, and never over another room. A line joins two connected teleports once both are explored. Portals count for neither: no line leads from them, and they bring no room closer.

#### Scenario: Back and forth
- **WHEN** a player goes through a teleport from the start room to the crossroads
- **THEN** the crossroads appear to the right of the start room, with a line between the two teleports

#### Scenario: Another world
- **WHEN** the designer adds a room to the world
- **THEN** it has a place on the map without the designer doing anything for it

#### Scenario: Portal yard
- **WHEN** a player has reached the Throne Room and looks at the map
- **THEN** it is as far right as it would be without the portal, and no line leads there from the starting area
