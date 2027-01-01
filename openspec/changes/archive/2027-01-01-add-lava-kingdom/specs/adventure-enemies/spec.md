# Spec Delta

## ADDED Requirements

### Requirement: Enemies of the volcano
Fire hounds, fire spitters and magma golems SHALL take as much damage as their `hits` say before they fall, up to 1000, so that a late player needs several shots for each. One that has lost some shows a small health bar. They notice players, stay in their room, touch, are pushed and slowed like other enemies, and are put back with the health they have left.

#### Scenario: Several shots
- **WHEN** a player whose shots do 40 damage shoots a fire hound with 120 hits
- **THEN** it falls with the third shot, and showed a health bar after the first

#### Scenario: Coming back
- **WHEN** a player hurts a golem, leaves the room and returns
- **THEN** the golem is at its place with the health it had left

#### Scenario: Weak player
- **WHEN** a player whose shots do 1 damage shoots it once
- **THEN** it has 1 less

### Requirement: Fire hound
A fire hound SHALL run at players with 260 units per second, faster than a player without buffs. One that wakes takes the others within 300 along, as runners do.

#### Scenario: Pack
- **WHEN** one of four fire hounds that stand together notices a player
- **THEN** all four run at them

### Requirement: Fire spitter
A fire spitter SHALL walk at players until it sees one within 400, and then stays there. Every 2.5 seconds it swells for half a second and spits 5 fireballs in a fan towards the nearest player it sees within 600. They fly as fast as a shooter's shots, and hit in the same way. Walls stop them.

#### Scenario: Fan
- **WHEN** a player stands 300 units from a fire spitter in the open
- **THEN** it stays where it is, and 5 fireballs fly towards them every 2.5 seconds

#### Scenario: Behind a wall
- **WHEN** a wall is between them
- **THEN** it comes closer and doesn't spit

#### Scenario: Turned round
- **WHEN** a player's blast wave reaches the fireballs
- **THEN** they fly back, as other shots do

### Requirement: Magma golem
A magma golem SHALL walk at players with 80 units per second. Where a weapon or turret defeats one, lava lies in a circle of radius 90 for 6 seconds.

#### Scenario: Defeated
- **WHEN** a golem is defeated 50 units from a player
- **THEN** they stand on lava and heat up, but aren't hurt at once

#### Scenario: Touched
- **WHEN** a golem touches a player and disappears
- **THEN** it leaves no lava
