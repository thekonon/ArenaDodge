# Spec Delta

## MODIFIED Requirements

### Requirement: Enemies leave coins
An enemy defeated by a player's weapon or a turret SHALL leave coins where it was: a chaser, runner or snowball 5 and any other 10 for each hit it takes at full health, but a fire hound 20, a fire spitter 30 and a golem 50, a plain boss 100, an arena's boss 200. Bosses spread theirs over piles. One that touches a player or turret, explodes, is in a practice room, was brought by a boss, is a small snowball, or is gone because its boss fell, leaves none. Medium and Hard halve this, see below.

#### Scenario: Yellow chaser
- **WHEN** on Easy a player's bullets defeat a chaser that takes 2 hits
- **THEN** 10 coins lie where it was

#### Scenario: Shooter
- **WHEN** on Easy a turret defeats a shooter that takes 1 hit
- **THEN** 10 coins lie where it was

#### Scenario: Touched
- **WHEN** a chaser touches a player and disappears
- **THEN** it leaves no coins

#### Scenario: Brought by a boss
- **WHEN** a player defeats 10 enemies that the laser boss brought
- **THEN** none of them leaves coins

#### Scenario: Boss defeated
- **WHEN** on Easy the wave boss is defeated
- **THEN** several piles, 200 coins together, lie around its place, where players can walk to all of them

#### Scenario: Exploded
- **WHEN** a bomber explodes
- **THEN** it leaves no coins

#### Scenario: Other weapons
- **WHEN** on Easy a laser bot's laser or a blast wave defeats a chaser that took 1 hit at full health
- **THEN** 5 coins lie where it was

#### Scenario: Snowball
- **WHEN** on Easy a player's bullets defeat a snowball that takes 1 hit, and then both small ones
- **THEN** 5 coins lie where it was, and none where they were

#### Scenario: Golem
- **WHEN** on Easy a player defeats a magma golem with 400 hits
- **THEN** 50 coins lie where it was
