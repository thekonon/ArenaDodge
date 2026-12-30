## MODIFIED Requirements

### Requirement: Turrets last until destroyed
A placed turret SHALL stay through wave changes until it is destroyed, the group teleports (see `teleport-mode`) or the run ends. When a new run starts, no turret is standing.

#### Scenario: Next wave
- **WHEN** a wave ends with a turret standing at 12 HP
- **THEN** it stands in the next wave with 12 HP

#### Scenario: New run
- **WHEN** a new run starts
- **THEN** no turrets are standing, and held turrets are unchanged

#### Scenario: Left behind
- **WHEN** a group teleports to another map
- **THEN** no turrets are standing there, and held turrets are unchanged
