# Spec Delta

## ADDED Requirements

### Requirement: Fewer coins on Medium and Hard
On Medium and Hard, enemies and bosses SHALL leave half the coins. Where half of an amount isn't a whole number, it is rounded up and down in turn, so that the sum is right to one coin. Coins that players drop are never halved.

#### Scenario: Two red chasers
- **WHEN** two chasers that take 1 hit are defeated one after another on Medium
- **THEN** the first leaves 3 coins and the second 2

#### Scenario: Boss on Hard
- **WHEN** an arena's boss is defeated on Hard
- **THEN** it leaves several piles, 100 coins together

#### Scenario: A player's purse
- **WHEN** Ben dies on Medium with 80 coins
- **THEN** 80 coins lie at his body

### Requirement: Coins of a fight room only once on Hard
On Hard an enemy of a fight room that has left its coins once SHALL leave none when it comes again after the fight has started over, until the adventure starts again.

#### Scenario: Out and in again
- **WHEN** a player on Hard defeats the first wave, walks out, comes back and defeats it again
- **THEN** the second time it leaves no coins

#### Scenario: The rest of the room
- **WHEN** they then defeat the second wave for the first time
- **THEN** its enemies leave coins

## MODIFIED Requirements

### Requirement: Enemies leave coins
An enemy defeated by a player's or turret's bullet SHALL leave coins where it was: a chaser or runner 5 and a shooter, sentry or bomber 10 for each hit it takes at full health, a plain boss 100, an arena's boss 200. Bosses spread theirs over piles in reach. One that touches a player or turret, explodes, is in a practice room, was brought by a boss, or is gone because its boss fell, leaves none. Coins lie there until taken or a new start. Medium and Hard halve this, see below.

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
