## ADDED Requirements

### Requirement: Piercing bullets
A piercing bullet SHALL carry 2 damage, and a normal bullet 1. When a bullet hits an enemy, it removes as many tiers as it has damage, up to the enemy's tier, and loses that much damage. A bullet with no damage left is removed. A bullet with damage left keeps flying and can hit one other enemy, including later on the same tick. Piercing bullets SHALL be drawn larger than normal bullets and in a different colour.

#### Scenario: Piercing a yellow enemy
- **WHEN** a piercing bullet hits a tier-2 enemy
- **THEN** the enemy is removed and the bullet is removed

#### Scenario: Piercing a green enemy
- **WHEN** a piercing bullet hits a tier-3 enemy
- **THEN** the enemy becomes tier 1 and the bullet is removed

#### Scenario: Popping two red enemies
- **WHEN** a piercing bullet flies through two tier-1 enemies one behind the other
- **THEN** both enemies are removed and then the bullet is removed

#### Scenario: Red then yellow
- **WHEN** a piercing bullet hits a tier-1 enemy and then a tier-2 enemy
- **THEN** the red enemy is removed, the yellow enemy becomes tier 1, and the bullet is removed

### Requirement: Side Gun fires
While the Side Gun is owned and Space is held, every 5th main-gun shot of a run (shots 5, 10, 15 and so on) SHALL also fire one normal bullet in the Side Gun's direction: the aim direction turned clockwise by the Side Gun angle. Side Gun bullets move and hit like normal bullets, and are never piercing. During a run a faint second aim line SHALL show the Side Gun's direction.

#### Scenario: Behind the player
- **WHEN** the Side Gun angle is 180°, the player aims right, and the 5th main-gun shot of the run is fired
- **THEN** a second bullet is fired to the left at the same moment

#### Scenario: One side shot per five main shots
- **WHEN** the Side Gun is owned and the player fires 10 main-gun shots in a run
- **THEN** exactly 2 Side Gun bullets are fired

#### Scenario: Not owned
- **WHEN** the Side Gun is not owned
- **THEN** only main-gun bullets are fired

## MODIFIED Requirements

### Requirement: Bullets destroy enemies
When a bullet touches an enemy (their circles overlap, using the enemy's tier radius), the enemy SHALL take as many hits as the bullet has damage, up to its tier. Each hit drops it one tier, and an enemy that would drop below tier 1 is removed. A normal bullet deals 1 damage and is then removed, so it hits at most one enemy. A piercing bullet follows the "Piercing bullets" requirement. Bullets do not affect the player or power-up pickups.

#### Scenario: Bullet hits an enemy
- **WHEN** a normal bullet overlaps a tier-1 enemy
- **THEN** the bullet and that enemy are removed from the arena

#### Scenario: Bullet knocks a yellow enemy down
- **WHEN** a normal bullet overlaps a tier-2 enemy
- **THEN** the bullet is removed and the enemy stays in the arena as a tier-1 enemy

#### Scenario: White enemy takes four hits
- **WHEN** four normal bullets hit the same tier-4 enemy one after another
- **THEN** it becomes tier 3, then tier 2, then tier 1, and the fourth hit removes it

#### Scenario: One bullet, one enemy
- **WHEN** a normal bullet overlaps two enemies on the same tick
- **THEN** only one of them takes a hit and the bullet is removed

#### Scenario: Bullets pass over pickups
- **WHEN** a bullet passes over a Shield pickup
- **THEN** the pickup stays where it is and is not collected
