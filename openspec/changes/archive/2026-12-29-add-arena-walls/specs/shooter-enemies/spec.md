# Spec Delta

## MODIFIED Requirements

### Requirement: Shooter movement
A shooter SHALL move toward the nearest player still in the run at 60% of its wave's enemy speed: straight at that player, or around walls when one is in the way (see `arena-walls`). It is a circle with a radius of 14 units. Touching it is like touching any enemy: it puts an unshielded player out, and a shield absorbs it and removes the shooter.

#### Scenario: Slower than the others
- **WHEN** wave 3 is in progress, where close-combat enemies move at 120 units per second
- **THEN** shooters move at 72 units per second toward the nearest player

#### Scenario: Shooter around a wall
- **WHEN** a wall stands between a shooter and the nearest player
- **THEN** the shooter goes around the wall
