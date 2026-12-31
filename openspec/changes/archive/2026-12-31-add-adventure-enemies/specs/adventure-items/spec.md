# Spec Delta

## MODIFIED Requirements

### Requirement: Turrets from the ground
A player with a turret SHALL place it in their own room with key 3 and a click, from the inventory, or with the touch button, under Survival's rules for where one fits. Everyone sees it, and it doesn't stop characters or bullets. Any player within 40 units of it takes it back with key 3 or the touch button. It shoots at enemies in its room and is worn down by them as in Survival. Destroyed, it lies at its first place again.

#### Scenario: Placing
- **WHEN** a player with a turret presses 3 and clicks a free place in view
- **THEN** the turret stands there for everyone, and is no longer in their inventory

#### Scenario: Taking it back
- **WHEN** Ben stands next to the turret that Ana placed and presses 3
- **THEN** the turret is gone from the room and in Ben's inventory

#### Scenario: In a wall
- **WHEN** they click on a wall
- **THEN** nothing is placed and they can click again

#### Scenario: Shooting
- **WHEN** a chaser is 300 units from a turret in the same room with nothing in between, and a living player is in the room
- **THEN** the turret shoots at it once a second

#### Scenario: Destroyed
- **WHEN** a turret's health reaches 0
- **THEN** it is gone from the room and lies where its designer placed it, for anyone to pick up

### Requirement: Leaving with items
When a player leaves the group or loses the connection, their keys, dynamite, turrets, letters and hearts SHALL lie on the ground where they were, for anyone to pick up. Their buffs are gone. Lit dynamite and placed turrets stay.

#### Scenario: Leaving with the key
- **WHEN** Ana leaves while she has the Cellar key
- **THEN** it lies where she stood, and Ben can pick it up

#### Scenario: Coming back
- **WHEN** she joins again
- **THEN** she starts at the start point with an empty inventory, and opened doors are still open
