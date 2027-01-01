## MODIFIED Requirements

### Requirement: Pushing enemies away
An enemy that survives the blast wave SHALL be pushed 120 units straight away from where the ring began, within a quarter of a second, and then go on as before. It stops early at a wall, a closed door or the edge of its room, and never ends up inside one. Bosses aren't pushed. A sentry that is pushed loses the laser it has marked. A swelling bomber goes on swelling and explodes where it was pushed to.

#### Scenario: Open floor
- **WHEN** the ring reaches a chaser with 2 health on open floor, 80 units from the player
- **THEN** a quarter of a second later it is 200 units from where the ring began, and then comes back

#### Scenario: Wall behind it
- **WHEN** a wall is 50 units behind the enemy
- **THEN** it stops at the wall, and can walk on from there

#### Scenario: A boss
- **WHEN** the ring reaches the charging beast during a charge
- **THEN** the beast loses 1 health, and its charge goes on

#### Scenario: A marked laser
- **WHEN** a sentry with 2 health has marked its laser and is pushed
- **THEN** the mark is gone, and nobody is hurt by it

#### Scenario: Any enemy, anywhere
- **WHEN** enemies are pushed 1000 times from random places in all rooms of the sample world
- **THEN** none of them is ever inside a wall or outside of its room
