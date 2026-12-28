# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Shield pickup appears`
- TO: `### Requirement: Pickup appears`

## MODIFIED Requirements

### Requirement: Pickup appears
Every 10 seconds of game time, if no pickup is already in the arena, a pickup SHALL appear at a random spot inside the arena, at least 150 units from the player. Its type SHALL be chosen at random, with equal chance, from the eligible types: Shield, Rapid Fire and Speed Boost. Shield is not eligible while the player is shielded. A pickup that isn't collected within 7 seconds SHALL disappear.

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
- **WHEN** many pickups appear while the player is unshielded
- **THEN** Shield, Rapid Fire and Speed Boost each appear about a third of the time

#### Scenario: No Shield while shielded
- **WHEN** a pickup appears while the player is shielded
- **THEN** it is Rapid Fire or Speed Boost, each with equal chance, and never Shield

### Requirement: Collecting a pickup
When the player character touches a pickup, the pickup SHALL disappear and its effect SHALL apply. A Shield makes the player shielded until it absorbs a hit. A Rapid Fire or Speed Boost pickup makes that boost active for 10 seconds.

#### Scenario: Player collects the shield
- **WHEN** the player character overlaps a Shield pickup
- **THEN** the pickup disappears and the player is shielded

#### Scenario: Player collects Rapid Fire
- **WHEN** the player character overlaps a Rapid Fire pickup
- **THEN** the pickup disappears and Rapid Fire is active with 10 seconds remaining

#### Scenario: Player collects Speed Boost
- **WHEN** the player character overlaps a Speed Boost pickup
- **THEN** the pickup disappears and Speed Boost is active with 10 seconds remaining

## ADDED Requirements

### Requirement: Boost duration and refresh
A boost SHALL stay active for 10 seconds of game time after it is collected, then end. Collecting a boost that is already active SHALL reset its time remaining to 10 seconds, without making the boost any stronger. Rapid Fire, Speed Boost and the Shield are independent, so any combination can be active at once.

#### Scenario: Boost runs out
- **WHEN** 10 seconds of game time pass after collecting Speed Boost
- **THEN** Speed Boost is no longer active

#### Scenario: Collecting the same boost again
- **WHEN** the player collects Rapid Fire while it has 4 seconds remaining
- **THEN** Rapid Fire has 10 seconds remaining and the fire rate is still doubled, not quadrupled

#### Scenario: Everything at once
- **WHEN** a shielded player collects Rapid Fire and then Speed Boost
- **THEN** the player is shielded, and Rapid Fire and Speed Boost are both active
