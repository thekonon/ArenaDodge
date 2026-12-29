## MODIFIED Requirements

### Requirement: Pickup appears
Every 10 seconds of game time, if no pickup is in the arena, a pickup SHALL appear at a random spot inside the arena, at least 150 units from the player. Its type SHALL be drawn from the eligible types: Shield, Rapid Fire, Speed Boost and Grenade with equal weight, Laser with half that weight. Not eligible: Shield while shielded, Grenade while holding 3, Laser while holding one (in a group, only when that is so for every active player). A pickup not collected within 7 seconds SHALL disappear.

#### Scenario: Pickup appears
- **WHEN** 10 seconds pass with no pickup in the arena
- **THEN** a pickup of one of the eligible types appears at least 150 units from the player

#### Scenario: Only one at a time
- **WHEN** the 10-second timer elapses while a pickup is still in the arena
- **THEN** no second pickup appears

#### Scenario: Pickup expires
- **WHEN** a pickup has been in the arena for 7 seconds without being collected
- **THEN** it disappears

#### Scenario: Equal chances
- **WHEN** many pickups appear while the player is unshielded, holds fewer than 3 grenades and holds a laser
- **THEN** Shield, Rapid Fire, Speed Boost and Grenade each appear about a quarter of the time

#### Scenario: Laser is rarer
- **WHEN** many pickups appear while the player is unshielded, holds fewer than 3 grenades and holds no laser
- **THEN** Shield, Rapid Fire, Speed Boost and Grenade each appear about 2 times in 9, and Laser about 1 time in 9

#### Scenario: No Shield while shielded
- **WHEN** a pickup appears while the player is shielded, holds fewer than 3 grenades and holds a laser
- **THEN** it is Rapid Fire, Speed Boost or Grenade, each with equal chance, and never Shield

#### Scenario: No Grenade at the maximum
- **WHEN** a pickup appears while the player holds 3 grenades
- **THEN** it is never a Grenade

#### Scenario: No Laser while holding one
- **WHEN** a pickup appears while the player holds a laser
- **THEN** it is never a Laser

### Requirement: Collecting a pickup
When the player character touches a pickup, the pickup SHALL disappear and its effect SHALL apply. A Shield makes the player shielded until it absorbs a hit. A Rapid Fire or Speed Boost pickup makes that boost active for 10 seconds. A Grenade pickup adds one grenade to the player's grenades, up to 3 (see `grenades`). A Laser pickup gives the player a laser, at most 1 (see `laser`).

#### Scenario: Player collects the shield
- **WHEN** the player character overlaps a Shield pickup
- **THEN** the pickup disappears and the player is shielded

#### Scenario: Player collects Rapid Fire
- **WHEN** the player character overlaps a Rapid Fire pickup
- **THEN** the pickup disappears and Rapid Fire is active with 10 seconds remaining

#### Scenario: Player collects Speed Boost
- **WHEN** the player character overlaps a Speed Boost pickup
- **THEN** the pickup disappears and Speed Boost is active with 10 seconds remaining

#### Scenario: Player collects a Grenade
- **WHEN** the player character, holding no grenades, overlaps a Grenade pickup
- **THEN** the pickup disappears and the player holds 1 grenade

#### Scenario: Player collects a Laser
- **WHEN** the player character, holding no laser, overlaps a Laser pickup
- **THEN** the pickup disappears and the player holds a laser
