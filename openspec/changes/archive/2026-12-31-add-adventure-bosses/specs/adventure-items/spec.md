# Spec Delta

## ADDED Requirements

### Requirement: Piercing power
A player who has the piercing power SHALL deal 1 more damage with every bullet of their gun and cannons until the adventure ends. A bullet with damage left after defeating an enemy flies on, as in Survival. Having it twice changes nothing.

#### Scenario: Group member
- **WHEN** a group member with the piercing power hits a chaser that takes 2 hits with one bullet
- **THEN** the chaser is defeated

#### Scenario: With Survival's Piercing
- **WHEN** a solo player with Piercing level 3 has the power and hits a boss once
- **THEN** the boss loses 3 health

#### Scenario: Teammate and turrets
- **WHEN** Ana has the power
- **THEN** the bullets of Ben and of turrets deal as much damage as before

### Requirement: Shield power
A player who has the shield power SHALL have a shield, shown around their character. It takes the next hit in place of a life and keeps them safe for 1 second, as in Survival. It is back 30 seconds after it was used, again and again until the adventure ends. The player sees whether it is ready. Having it twice changes nothing.

#### Scenario: Taking a hit
- **WHEN** a player with a ready shield and 2 lives is touched by a shot
- **THEN** they still have 2 lives, and the shield is gone

#### Scenario: Back again
- **WHEN** 30 seconds of the adventure's time have passed since then
- **THEN** the shield is back

#### Scenario: Two hits
- **WHEN** they are hit again 10 seconds after the shield was used
- **THEN** they lose a life

## MODIFIED Requirements

### Requirement: Leaving with items
When a player leaves the group or loses the connection, their keys, dynamite, turrets, letters and hearts SHALL lie on the ground where they were, for anyone to pick up. Their buffs and powers are gone. Lit dynamite and placed turrets stay.

#### Scenario: Leaving with the key
- **WHEN** Ana leaves while she has the Cellar key
- **THEN** it lies where she stood, and Ben can pick it up

#### Scenario: Coming back
- **WHEN** she joins again
- **THEN** she starts at the start point with an empty inventory, and opened doors are still open
