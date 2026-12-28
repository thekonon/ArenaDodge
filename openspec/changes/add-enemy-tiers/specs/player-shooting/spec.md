## MODIFIED Requirements

### Requirement: Bullets destroy enemies
When a bullet touches an enemy (their circles overlap, using the enemy's tier radius), the bullet SHALL be removed and the enemy SHALL take one hit. A tier-1 enemy that takes a hit is removed. An enemy above tier 1 that takes a hit drops one tier and keeps chasing. A bullet SHALL hit at most one enemy. Bullets do not affect the player or power-up pickups.

#### Scenario: Bullet hits an enemy
- **WHEN** a bullet overlaps a tier-1 enemy
- **THEN** the bullet and that enemy are removed from the arena

#### Scenario: Bullet knocks a yellow enemy down
- **WHEN** a bullet overlaps a tier-2 enemy
- **THEN** the bullet is removed and the enemy stays in the arena as a tier-1 enemy

#### Scenario: White enemy takes four hits
- **WHEN** four bullets hit the same tier-4 enemy one after another
- **THEN** it becomes tier 3, then tier 2, then tier 1, and the fourth hit removes it

#### Scenario: One bullet, one enemy
- **WHEN** a bullet overlaps two enemies on the same tick
- **THEN** only one of them takes a hit and the bullet is removed

#### Scenario: Bullets pass over pickups
- **WHEN** a bullet passes over a Shield pickup
- **THEN** the pickup stays where it is and is not collected
