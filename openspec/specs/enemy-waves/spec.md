# enemy-waves Specification

## Purpose

Defines how enemies arrive in timed waves, how they chase the player, and how each wave gets harder than the one before.

## Requirements

### Requirement: Timed waves
A run SHALL be split into waves that each last 15 seconds of game time. Wave 1 starts as soon as the run starts. When a wave's 15 seconds end, the next wave starts at once and the wave number goes up by one.

#### Scenario: First wave
- **WHEN** a run starts
- **THEN** wave 1 begins immediately

#### Scenario: Advancing to the next wave
- **WHEN** 15 seconds of game time pass in wave 2
- **THEN** wave 3 begins

### Requirement: Wave spawning
At the start of wave N, the enemies from the previous wave SHALL be removed. Then 2 + 2×N new enemies SHALL spawn, so wave 1 has 4 enemies, wave 2 has 6 and so on. Each spawns at a random point on the arena edge that is at least 200 units from the player.

#### Scenario: Enemy count in wave 3
- **WHEN** wave 3 starts
- **THEN** exactly 8 enemies are in the arena

#### Scenario: Previous wave is cleared
- **WHEN** wave 2 starts while 4 enemies from wave 1 are still in the arena
- **THEN** those 4 enemies are removed and only wave 2's 6 enemies remain

#### Scenario: No spawning on top of the player
- **WHEN** the player is standing next to an arena edge as a wave starts
- **THEN** no enemy appears within 200 units of the player

### Requirement: Enemies chase the player
Every enemy SHALL move straight toward the player's current position at its wave's speed, changing direction continuously as the player moves. Enemies are circles of radius 12 units. They may overlap each other.

#### Scenario: Enemy closes in
- **WHEN** an enemy is 300 units to the right of a player who is standing still
- **THEN** the enemy moves left, directly toward the player

### Requirement: Difficulty scaling
Enemy speed in wave N SHALL be 90 + 15×(N−1) units per second, capped at 210. That keeps every enemy slower than the player's 240.

#### Scenario: Wave 1 speed
- **WHEN** wave 1 is in progress
- **THEN** enemies move at 90 units per second

#### Scenario: Speed cap
- **WHEN** wave 20 is in progress
- **THEN** enemies move at 210 units per second
