# Spec Delta

## MODIFIED Requirements

### Requirement: Boss movement
While alive, the boss SHALL move toward the current position of the nearest player still in the run at 45 units per second, changing direction continuously as players move: straight at that player, or around walls when one is in the way (see `arena-walls`). Its speed is the same on every boss wave, whatever the speed of that wave's enemies. The boss may overlap enemies.

#### Scenario: Slow chase
- **WHEN** the boss is 300 units to the right of a player standing still
- **THEN** the boss moves left toward the player and is 255 units away 1 second later

#### Scenario: Boss around a wall
- **WHEN** on wave 5, a wall stands between the boss and the nearest player
- **THEN** the boss goes around the wall and still reaches the player
