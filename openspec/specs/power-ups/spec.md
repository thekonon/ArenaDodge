# power-ups Specification

## Purpose

Defines how power-ups appear in the arena, how the player collects them, and what each one does. The first one is the Shield, which absorbs a single enemy hit.

## Requirements

### Requirement: Shield pickup appears
Every 10 seconds of game time, a Shield pickup SHALL appear at a random spot inside the arena, at least 150 units from the player. This only happens if no pickup is already in the arena and the player isn't already shielded. A pickup that isn't collected within 7 seconds SHALL disappear.

#### Scenario: Pickup appears
- **WHEN** 10 seconds pass with no pickup in the arena and the player unshielded
- **THEN** a Shield pickup appears at least 150 units from the player

#### Scenario: Only one at a time
- **WHEN** the 10-second timer elapses while a pickup is still in the arena
- **THEN** no second pickup appears

#### Scenario: Pickup expires
- **WHEN** a pickup has been in the arena for 7 seconds without being collected
- **THEN** it disappears

### Requirement: Collecting a pickup
When the player character touches a Shield pickup, the pickup SHALL disappear and the player SHALL become shielded. The shield lasts until it absorbs a hit.

#### Scenario: Player collects the shield
- **WHEN** the player character overlaps a Shield pickup
- **THEN** the pickup disappears and the player is shielded

### Requirement: Shield absorbs one hit
When a shielded player touches an enemy, the shield SHALL be used up instead of the run ending. That enemy is removed, and the player can't be hurt for the next 1 second.

#### Scenario: Shield saves the player
- **WHEN** a shielded player touches an enemy
- **THEN** the run continues, the player is no longer shielded, and that enemy is removed

#### Scenario: Brief safety after the shield breaks
- **WHEN** another enemy touches the player within 1 second of the shield breaking
- **THEN** the run does not end

#### Scenario: Unshielded again after the safety window
- **WHEN** an enemy touches the player more than 1 second after the shield broke, with no new shield collected
- **THEN** the run ends
