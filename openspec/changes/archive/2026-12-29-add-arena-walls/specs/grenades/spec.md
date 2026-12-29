# Spec Delta

## MODIFIED Requirements

### Requirement: Grenade blast
When a grenade explodes, each enemy and shooter whose position is within 120 units of the landing point, with no wall on the straight line between, SHALL be removed whatever its tier or health, scoring as if shot down (one hit per tier or remaining health), and each boss shot and shooter shot so reached vanishes. Players are not hurt by the blast.

#### Scenario: Strong enemy killed outright
- **WHEN** a grenade explodes 50 units from a tier-3 enemy
- **THEN** the enemy is removed and the score goes up as for 3 hits

#### Scenario: Out of reach
- **WHEN** a grenade explodes 200 units from an enemy
- **THEN** that enemy is unharmed

#### Scenario: Shots cleared
- **WHEN** a grenade explodes 60 units from a shooter shot in flight
- **THEN** that shot vanishes

#### Scenario: Players are safe
- **WHEN** a grenade explodes 10 units from a player
- **THEN** the player is unharmed

#### Scenario: Sheltered by a wall
- **WHEN** a grenade explodes 80 units from an enemy, with a wall between them
- **THEN** that enemy is unharmed

### Requirement: Blast against the boss
A boss whose edge is within 120 units of a grenade's landing point, with no wall on the straight line from the landing point to its centre, SHALL lose 10 health, scoring like 10 hits, but a grenade never takes the boss's last health point, so a grenade alone never kills a boss.

#### Scenario: Boss hurt
- **WHEN** a grenade explodes next to a boss with 50 health
- **THEN** the boss has 40 health and the score goes up as for 10 hits

#### Scenario: Boss not killed
- **WHEN** a grenade explodes next to a boss with 6 health
- **THEN** the boss has 1 health and is still alive, and the score goes up as for 5 hits

#### Scenario: Boss behind a wall
- **WHEN** a grenade explodes near the boss with a wall between them
- **THEN** the boss's health is unchanged
