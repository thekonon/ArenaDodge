# Spec Delta

## MODIFIED Requirements

### Requirement: Enemies leave coins
An enemy defeated by the bullet of a player or turret SHALL leave coins where it was: a chaser or runner 5 and a shooter, sentry or bomber 10 for each hit it takes at full health, a plain boss 100, an arena's boss 200. Bosses spread theirs over several piles that players can reach. One that touches a player or turret, explodes, is in a practice room, was brought by a boss, or that is gone because its boss fell, leaves none. Coins lie there until someone takes them or the adventure starts again.

#### Scenario: Yellow chaser
- **WHEN** a player's bullets defeat a chaser that takes 2 hits
- **THEN** 10 coins lie where it was

#### Scenario: Shooter
- **WHEN** a turret defeats a shooter that takes 1 hit
- **THEN** 10 coins lie where it was

#### Scenario: Touched
- **WHEN** a chaser touches a player and disappears
- **THEN** it leaves no coins

#### Scenario: Brought by a boss
- **WHEN** a player defeats 10 enemies that the laser boss brought
- **THEN** none of them leaves coins

#### Scenario: Boss defeated
- **WHEN** the wave boss is defeated
- **THEN** several piles, 200 coins together, lie around its place, where players can walk to all of them

#### Scenario: Exploded
- **WHEN** a bomber explodes
- **THEN** it leaves no coins
