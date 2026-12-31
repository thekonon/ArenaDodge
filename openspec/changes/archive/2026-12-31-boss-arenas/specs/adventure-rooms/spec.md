# Spec Delta

## ADDED Requirements

### Requirement: Arenas in a room file
A room with a laser boss or a wave boss SHALL have at least one teleport that leads to another room, and neither the start nor the exit. For the check, players can leave it only if they can reach its boss. Anything else is a mistake, reported with its room.

#### Scenario: No way out
- **WHEN** the teleports in a laser boss's room only receive players
- **THEN** it is reported that players couldn't leave after the fight

#### Scenario: Exit in an arena
- **WHEN** a wave boss's room has the exit
- **THEN** the mistake is reported

#### Scenario: Boss behind a door
- **WHEN** a laser boss stands behind a door in its room, and the key can only be reached by leaving that room
- **THEN** it is reported that the key and the boss can't be reached

## MODIFIED Requirements

### Requirement: Enemies in a room
An object of class `enemy` SHALL have the property `kind`: `chaser`, `shooter`, `boss`, `laser-boss` or `wave-boss`. The whole-number property `hits` is how many hits it takes: 1 to 4 for a chaser or shooter, else 1; 1 to 500 for a `boss`, else 50; 1 to 5000 for a laser or wave boss, else 1000. A room has at most one boss of any kind, and one with a wave boss needs at least one wall. Anything else is a mistake, reported with its room and position. A world has at most 150 enemies.

#### Scenario: A white chaser
- **WHEN** an `enemy` has the kind `chaser` and `hits` = 4
- **THEN** a white chaser waits there in the game

#### Scenario: Without hits
- **WHEN** a `boss` and, in another room, a `laser-boss` have no property `hits`
- **THEN** the boss has 50 health and the laser boss 1000

#### Scenario: Too many hits
- **WHEN** a shooter has `hits` = 9
- **THEN** it is reported with its room, its position and the numbers that are allowed

#### Scenario: Two bosses
- **WHEN** one room has a boss and a laser boss
- **THEN** the mistake is reported and names the room and both positions

#### Scenario: A boss in every room
- **WHEN** three rooms each have a boss
- **THEN** the check says the world is fine

#### Scenario: Nowhere to hide
- **WHEN** a room without any wall has a wave boss
- **THEN** it is reported that players need walls to hide behind

### Requirement: Sample world and guide
The game SHALL come with a world of 5 connected rooms, each larger than one screen, that passes the check. It has at least one item and one enemy of every kind, a door with a key, a door for a cleared room and a cracked wall. The laser boss and the wave boss, with 1000 health each, have arenas of their own, in any order, and both must be defeated to reach the exit. A guide in the `world` folder explains step by step how to make, connect and check a room in Tiled, with all of these.

#### Scenario: Following the guide
- **WHEN** the user follows the guide to add a sixth room connected to the sample world
- **THEN** the check says the world is fine and has 6 rooms, and the new room can be visited in the game

#### Scenario: Writing a letter
- **WHEN** the user follows the guide to add a letter with their own text
- **THEN** they can pick it up and read that text in the game

#### Scenario: Adding an enemy
- **WHEN** the user follows the guide to add a shooter that takes 2 hits
- **THEN** it waits at that place in the game, and 2 hits defeat it

#### Scenario: One boss left out
- **WHEN** players have defeated the laser boss but not the wave boss
- **THEN** a locked door that needs the wave boss's key is between them and the exit

#### Scenario: Building a boss room
- **WHEN** the user follows the guide to add a wave boss, a wall, a chaser that it calls and a key that it leaves
- **THEN** all of them work that way in the game, and players can't leave before the boss is defeated
