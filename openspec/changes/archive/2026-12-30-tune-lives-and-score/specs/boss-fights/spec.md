## MODIFIED Requirements

### Requirement: Shooting the boss
When a bullet's path touches the boss, the boss SHALL lose as many health points as the bullet has damage, up to its health left, and the bullet spends that much damage. If an enemy and the boss are both on the path, the nearer is hit first. A normal or cannon bullet takes 1 health and a piercing bullet 2. At 0 health the boss is removed. Each health point taken counts as one hit and scores 15.

#### Scenario: Normal bullet
- **WHEN** a normal bullet hits a boss with 50 health
- **THEN** the boss has 49 health, the bullet is removed and the score goes up by 15

#### Scenario: Piercing bullet
- **WHEN** a piercing bullet hits a boss with 50 health
- **THEN** the boss has 48 health and the bullet is removed

#### Scenario: Last point with a piercing bullet
- **WHEN** a piercing bullet hits a boss with 1 health and a red enemy is behind the boss on its path
- **THEN** the boss is removed and the bullet flies on and removes the red enemy

#### Scenario: Enemy in the way
- **WHEN** a normal bullet's path touches a red enemy in front of the boss
- **THEN** the red enemy is removed and the boss keeps its health

### Requirement: Boss kill bonus
When a bullet kills the boss, the score SHALL go up by 30 × the wave number, on top of the points for its hits: 150 on wave 5, so a wave-5 boss is worth 900 in all. A boss still alive when the run ends gives no bonus.

#### Scenario: Wave 5 boss
- **WHEN** the player takes all 50 health of the wave-5 boss with normal bullets
- **THEN** the score goes up by 900 (750 for hits plus 150 bonus)

#### Scenario: Dying before the kill
- **WHEN** the run ends while the boss has 10 health left
- **THEN** no boss bonus is added
