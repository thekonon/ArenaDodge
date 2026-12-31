# Spec Delta

## MODIFIED Requirements

### Requirement: Adventure screen
During an adventure the screen SHALL show the name of your room, the time so far, your lives as hearts, your coins and, in a group, each player's name with the room they are in and whether they are dead. An off-screen arrow points to each teammate, alive or dead, and to the boss once it is awake, if they are in your room but out of your view. The help line names only an adventure's controls, including B for the inventory and M for the map; next to a shop you see E.

#### Scenario: Where is Ben
- **WHEN** Ben goes through a teleport to the room called "Cellar"
- **THEN** Ana's player list shows "Cellar" next to Ben, and she sees no arrow to him

#### Scenario: Same large room
- **WHEN** Ben is in Ana's room but outside her view
- **THEN** an arrow in his colour points toward him

#### Scenario: Dead teammate
- **WHEN** Ben has died in the Cellar
- **THEN** Ana's player list shows that he is dead and in the Cellar, and in that room she sees his body or an arrow to it

#### Scenario: Being dead
- **WHEN** Ben is dead
- **THEN** he sees that he is, and that a teammate with a heart can bring him back

#### Scenario: Help line
- **WHEN** a player with a keyboard looks at the help line during an adventure
- **THEN** it names M for the map
