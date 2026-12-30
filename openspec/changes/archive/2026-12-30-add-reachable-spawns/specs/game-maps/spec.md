## MODIFIED Requirements

### Requirement: Enemies arrive from off-screen
On Divide, each enemy, shooter and boss SHALL appear:
- outside the view of every player still in the run;
- within 300 units of the view of one of them, chosen at random;
- inside the map;
- at least its radius plus 10 units from every wall;
- at least 200 units from every player still in the run;
- with a short way in (see "Spawns have a short way in").

When no such spot is found after the attempts, the fallback in "Spawns have a short way in" is used.

#### Scenario: Not on screen
- **WHEN** a wave starts on Divide
- **THEN** no new enemy, shooter or boss is inside any player's view

#### Scenario: Close by
- **WHEN** a wave starts on Divide with one player
- **THEN** every new enemy is within 300 units of that player's view

#### Scenario: Clear of walls
- **WHEN** many waves start on Divide over many seeds
- **THEN** no enemy, shooter or boss ever appears in or touching a wall

#### Scenario: Players apart
- **WHEN** two players stand in different rooms as a wave starts
- **THEN** enemies appear near each of them, and none on either player's screen

## ADDED Requirements

### Requirement: Spawns have a short way in
On Divide, a spawn spot SHALL be used only if its walking way round the walls to the nearest player still in the run, for a mover of that spawn's size, is at most 1.3 × its straight distance to that player plus 60 units. If no spot meets every rule within the attempts, the tried spot with the smallest detour that meets the other rules SHALL be used.

#### Scenario: Not behind the wall
- **WHEN** a wave starts on Divide while the only player stands in the start room just below the long horizontal wall
- **THEN** no new enemy, shooter or boss appears above that wall; every one is on the player's side and can walk straight in

#### Scenario: Short way in everywhere
- **WHEN** many waves start on Divide over many seeds, solo and with 4 players spread across the map
- **THEN** every new enemy, shooter and boss has a walking way to the nearest player of at most 1.3 × the straight distance plus 60 units

#### Scenario: Fallback keeps the shortest way
- **WHEN** no tried spot meets the detour rule
- **THEN** of the spots meeting the other rules, the one with the smallest detour is used; if none met them, the last spot tried is used, moved out of any wall

#### Scenario: Boss fits the way in
- **WHEN** a boss wave starts on Divide
- **THEN** the boss's way in is measured for the boss's size, so it can walk in without squeezing past the walls

#### Scenario: Reaches the player within seconds
- **WHEN** wave 1 starts on Divide while the player stands still in the start room
- **THEN** every enemy reaches the player within 16 seconds of walking (the farthest allowed spot at wave-1 speed), and most well before that
