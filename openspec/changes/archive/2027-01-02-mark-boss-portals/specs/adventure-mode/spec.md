# Spec Delta

## ADDED Requirements

### Requirement: Ways to a boss
A teleport or portal that leads to an arena whose boss isn't defeated yet SHALL be orange, with a yellow warning triangle in its middle. While a portal is closed it is dim and still, with a fainter triangle. Once the boss is defeated it looks like any other teleport or portal, for everyone in the adventure. One that is closed because of a fight in its own room stays red and barred until that is won.

#### Scenario: At the end of a level
- **WHEN** a player has won the fight in Barracks and comes to the teleport to the Observatory
- **THEN** it is orange with the warning triangle

#### Scenario: Portal yard
- **WHEN** a player looks at the yard at the beginning
- **THEN** all six portals have the triangle and are dim

#### Scenario: Open, but not defeated
- **WHEN** a player has died against the laser boss and looks at its portal in the yard
- **THEN** it is bright orange with the triangle, and works

#### Scenario: Boss defeated
- **WHEN** the laser boss is defeated and the group comes back to the yard
- **THEN** its portal is violet without a triangle, and the others are as before

#### Scenario: Usual teleport
- **WHEN** a player looks at a teleport to a level or to a fight room
- **THEN** it is blue as before

#### Scenario: Starting over
- **WHEN** the adventure starts over
- **THEN** all ways to bosses have the triangle again
