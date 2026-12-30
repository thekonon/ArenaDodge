## MODIFIED Requirements

### Requirement: Who plays a group run
Every group member connected when a run starts SHALL play in it, starting spread around the map's start point, each with their own camera (see `game-maps`), each moving, aiming and shooting with their own keyboard and mouse. Each player has their own shield, boosts, aim, fire cooldown and shot count for Piercing and cannons, while upgrade levels and cannons are shared. Members who join during a run watch it.

#### Scenario: Two players start
- **WHEN** a group of 2 connected members starts a run
- **THEN** both characters appear near the map's start point, not on top of each other, and each follows only its own player's input

#### Scenario: Shared upgrades
- **WHEN** the group has Attack Speed level 3 and 2 cannons
- **THEN** every player fires at the level-3 rate and has both cannons
