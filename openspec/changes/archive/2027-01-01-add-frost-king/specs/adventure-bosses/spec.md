## ADDED Requirements

### Requirement: Frost King
The Frost King SHALL be an arena's boss with two attacks in turn, ice walls and a blizzard. His first one comes 2 seconds after he wakes, and each later one 2 seconds after the one before has ended: when all walls have shattered, or the last circle has struck. Otherwise he walks at players like the others. His own walls don't stop him. His name on the health bar is "Frost King".

#### Scenario: Both attacks
- **WHEN** a player fights him for 30 seconds on Easy
- **THEN** they have seen ice walls and a blizzard at least once each

#### Scenario: Health
- **WHEN** the Frost King was made with 20000 health, and the arena is entered on Easy
- **THEN** the bar says "Frost King" and "20000 / 20000"

### Requirement: Ice walls
The king SHALL mark 4 places for 1 second and then raise a wall of 120 by 20 units at each, for 5 seconds. They stop players, enemies, bullets and shots as walls do. They stand at least 100 units from other walls and each other, so nobody is shut in. Whoever stands there is pushed aside unhurt. In their last second they glow, and then each shatters into 8 shards that fly off in all directions at the speed of a shooter's shots, and cost a life.

#### Scenario: Cover
- **WHEN** a shooter shoots at a player who stands behind an ice wall
- **THEN** the wall stops the shot

#### Scenario: Shards
- **WHEN** a player stands 100 units from a wall when it shatters, between two shards' ways
- **THEN** they aren't hit

#### Scenario: Behind a wall
- **WHEN** a shard flies at a player who stands behind one of the arena's own walls
- **THEN** it is stopped

#### Scenario: Standing on a mark
- **WHEN** a player stays where a wall is marked
- **THEN** they are next to it when it stands, and have lost no life

### Requirement: Blizzard
A blizzard SHALL be 2 rounds of circles, 1.5 seconds apart, each marked for 1 second, that hurt and leave snow as a frost mage's do. A round has 8: first one under each living player in the arena, then others around. The edges of two are at least 40 units apart, so a player who stands too close to another's circle gets none of their own. Whoever leaves theirs by the shortest way is safe. Frost mages mark nothing meanwhile.

#### Scenario: Way out
- **WHEN** a player in deep snow walks straight out of the circle under them 0.2 seconds after it is marked, for 92 units
- **THEN** they aren't hurt by any circle of that round

#### Scenario: Four players
- **WHEN** four players stand at least 300 units apart in the arena
- **THEN** each has a circle, and there are 8

#### Scenario: Close together
- **WHEN** Ana and Ben stand 50 units apart
- **THEN** one circle is marked for both

#### Scenario: With mages
- **WHEN** a blizzard goes on while two frost mages see a player
- **THEN** neither marks a circle until its last round has struck

### Requirement: The king at half his health
With half his health or less the king SHALL have a shield that works and turns like an ice guard's. A blast wave takes it down for 1.5 seconds. He isn't pushed, and his attacks go on.

#### Scenario: From the front
- **WHEN** he has 9000 of 20000 health, and bullets hit his shield
- **THEN** he loses no health

#### Scenario: Running round him
- **WHEN** a player without buffs runs round him at a distance of 120 units in deep snow
- **THEN** they can hit his back within 8 seconds

#### Scenario: Healed
- **WHEN** on Medium he has less than half and then heals to more
- **THEN** the shield stays

### Requirement: The Frost King on Medium and Hard
On Medium and Hard the king SHALL have 1.5 times the health, and heal, walk, bring a crowd at half his health and leave power-ups as the main boss does there. He raises 5 walls on Medium and 6 on Hard, his blizzard has 3 and 4 rounds with 10 and 12 circles, and the next attack comes after 1.25 and 0.75 seconds. All marks last as long as on Easy.

#### Scenario: Hard
- **WHEN** the king attacks twice on Hard
- **THEN** 6 walls rise, and 4 rounds of 12 circles come

#### Scenario: Health
- **WHEN** he was made with 20000 health, and the arena is entered on Medium
- **THEN** he has 30000

### Requirement: The Frost King in groups
The server alone SHALL decide where walls and circles come and who is hurt. Walls stop your own character and bullets on your screen at once. On a slow connection players see every mark for at least 0.8 seconds.

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms walks against an ice wall
- **THEN** they stop there and aren't moved back
