## ADDED Requirements

### Requirement: Snowball
A snowball SHALL roll at players at 150 units per second and hurt like a chaser. When a weapon or a turret defeats it, two small ones appear at its sides, that run at 200 units per second, take 1 hit, and can't hurt anyone for their first half second. One that touches a player is gone without splitting. Small ones count for the room being cleared, and are gone when nobody is left in it.

#### Scenario: Splitting
- **WHEN** a bullet defeats a snowball
- **THEN** two small ones are there, 40 units apart, and come at the nearest player

#### Scenario: From close up
- **WHEN** a player shoots one 30 units away and walks back at once
- **THEN** the small ones don't hurt them in the first half second

#### Scenario: Touching
- **WHEN** a snowball touches a player
- **THEN** they lose a life, and no small ones appear

#### Scenario: Fight room
- **WHEN** the last snowball of a wave is defeated
- **THEN** the next wave comes only when its small ones are defeated too

### Requirement: Ice guard
An ice guard SHALL walk at players at 90 units per second behind a shield that covers 60 degrees to both sides of where it looks. It turns towards the nearest player it sees, by at most 45 degrees per second. Bullets of every gun, cannon and turret and the laser bot's laser that come from there are stopped, and do nothing. From elsewhere it takes hits as others do. Touching it costs a life.

#### Scenario: From the front
- **WHEN** a bullet with 30 extra damage hits its shield
- **THEN** the guard loses no health, and the bullet is gone

#### Scenario: From behind
- **WHEN** the same bullet hits it from behind
- **THEN** it is defeated

#### Scenario: Running round it
- **WHEN** a player without buffs runs round it at a distance of 120 units, in deep snow
- **THEN** they get behind its shield within 5 seconds

#### Scenario: Two players
- **WHEN** Ana stands in front of it and Ben behind it
- **THEN** Ben's bullets hurt it

### Requirement: A guard without its shield
A blast wave SHALL reach an ice guard from every side. One that survives it is pushed as others are, and its shield is down for 1.5 seconds, so that it can be hit from everywhere. Players can see whether the shield is up.

#### Scenario: Blast wave
- **WHEN** a blast wave reaches a guard with 2 health from the front
- **THEN** it has 1 health left, and bullets from the front hurt it for 1.5 seconds

#### Scenario: Shield up again
- **WHEN** 2 seconds have passed
- **THEN** bullets from the front are stopped again

### Requirement: Frost mage
A frost mage SHALL keep walking towards players at 72 units per second until one that it sees is within 350 units. Every 4 seconds it marks a circle with a radius of 90 where the nearest player within 500 units that it sees stands. 1 second later everyone whose centre is in it is hurt once, and deep snow lies there for 6 seconds. The circle stays where it was marked, also when the mage is defeated. Walls don't stop it.

#### Scenario: Stepping out
- **WHEN** a player leaves the circle before the second is over
- **THEN** they aren't hurt

#### Scenario: Snow left behind
- **WHEN** a player walks through the same place 3 seconds later
- **THEN** they walk as slowly as in deep snow

#### Scenario: Without a mage
- **WHEN** the mage is defeated half a second after marking
- **THEN** the circle still hurts whoever is in it

#### Scenario: Behind a wall
- **WHEN** a player has been behind a wall for 5 seconds, out of the mage's sight
- **THEN** it marks no circle for them

### Requirement: Frost closes holes
Where a circle is marked, all holes within 130 units of its centre SHALL be whole at once, and no plate there breaks until the circle has struck. So nobody is caught between a circle and a hole.

#### Scenario: Among holes
- **WHEN** a circle is marked under a player with holes on all sides
- **THEN** they can walk out of it in every direction

### Requirement: New enemies in groups
The server alone SHALL decide when a mage marks a circle, who is hurt by it, and when small snowballs appear. On a slow connection players still have at least 0.8 seconds to see a circle, and a bullet that a shield stops disappears at the shield at once.

#### Scenario: Slow connection
- **WHEN** a mage marks a circle under a player whose round trip to the server takes 200 ms
- **THEN** they see it for at least 0.8 seconds before it strikes
