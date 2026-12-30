## MODIFIED Requirements

### Requirement: Built walls last for the run
A placed wall SHALL stay through wave changes until destroyed, the group teleports (see `teleport-mode`) or the run ends. When a new run starts, no built wall stands.

#### Scenario: New run
- **WHEN** a new run starts
- **THEN** no built walls are standing

#### Scenario: Left behind
- **WHEN** a group teleports to another map
- **THEN** no built walls are standing there
