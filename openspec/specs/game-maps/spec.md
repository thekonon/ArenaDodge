# game-maps Specification

## Purpose

Runs are played on a map that can be larger than the screen: each map sets its size, fixed walls, start point and spawn rules, and a camera follows each player's character over it. The first map is Divide, three screens by three with two walls in a T.

## Requirements

### Requirement: Runs are played on a map
Every run SHALL be played on a map, which sets the arena's size, its fixed walls, where players start, whether random wave walls appear, and how enemies and pickups are placed. Everything stays inside the map, and fixed walls block movement, shots and enemies exactly like other walls (see `arena-walls`). Every run is currently played on the Divide map; in a group every member plays the same map.

#### Scenario: Divide for every run
- **WHEN** a solo or group run starts
- **THEN** it is played on the Divide map

#### Scenario: Fixed walls hold
- **WHEN** a player pushes into one of the map's walls
- **THEN** they stop at it and can slide along it, as at any wall

### Requirement: The Divide map
The Divide map SHALL be 2880 × 1920 units (3 × 3 screens), with two fixed walls 20 units thick: a horizontal wall from the left edge (x 0) to x 2040 at y 950–970, and a vertical wall at x 2030–2050 from y 560 to y 1560, meeting the end of the horizontal wall in a T. Players start in the lower-left room, centred on (960, 1440). That room opens only through the gap below the vertical wall; from there the right side leads up into the top half. Random wave walls never appear on Divide.

#### Scenario: Start in the lower-left room
- **WHEN** a solo run starts on Divide
- **THEN** the character is at (960, 1440), below the horizontal wall and left of the vertical wall

#### Scenario: Way out of the room
- **WHEN** a player walks from the start to the top-left corner
- **THEN** the only way is down under the vertical wall, up the right side and back left across the top half

#### Scenario: Room for the boss
- **WHEN** the boss chases a player around Divide
- **THEN** it fits through every gap between the walls and the map's edges

#### Scenario: No wave walls
- **WHEN** wave 2 or wave 5 starts on Divide
- **THEN** only the map's two fixed walls are in the arena

### Requirement: Camera follows the player
Each player SHALL see one screen of the map, 960 × 640 units drawn exactly as today, centred on their own character but never past the map's edges: near an edge the view stops and the character moves off-centre. A player who is out of the run or watching it sees what the first teammate still in the run sees. The HUD stays fixed on the screen; the floor, walls, characters, shots, pickups, effects and name tags move with the view. In a group every player has their own view.

#### Scenario: Centred
- **WHEN** a character stands at (1500, 1000) on Divide
- **THEN** that player's view shows x 1020–1980 and y 680–1320

#### Scenario: Stops at the edge
- **WHEN** a character stands at (100, 1800) on Divide
- **THEN** that player's view shows x 0–960 and y 1280–1920, with the character near its bottom-left

#### Scenario: Own camera in a group
- **WHEN** two group members stand in different rooms
- **THEN** each sees the part of the map around their own character

#### Scenario: Watching after being caught
- **WHEN** a group member is caught while a teammate is still in the run
- **THEN** their view follows that teammate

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

### Requirement: Pickups appear on screen
On Divide, a pickup SHALL appear at a random spot inside the view of one player still in the run, chosen at random, at least 150 units from every player still in the run and clear of walls as elsewhere, so it can be reached before it expires.

#### Scenario: Visible pickup
- **WHEN** a pickup appears during a solo run on Divide
- **THEN** it is inside the player's view and at least 150 units from them

### Requirement: Off-screen arrows
While a teammate still in the run, or the boss, is outside a player's view, a small arrow SHALL be drawn just inside that player's screen edge, pointing toward it: in the teammate's colour for a teammate, violet for the boss. It disappears once they are on screen.

#### Scenario: Teammate off-screen
- **WHEN** a group member's teammate is in another part of the map
- **THEN** an arrow in the teammate's colour at the screen edge points toward them

#### Scenario: Boss off-screen
- **WHEN** the boss of wave 5 is outside a player's view
- **THEN** a violet arrow at that player's screen edge points toward it

#### Scenario: On screen
- **WHEN** the teammate and the boss are both inside the player's view
- **THEN** no arrow is drawn
