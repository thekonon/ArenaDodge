# adventure-heat Specification

## Purpose

Defines the heat of hot rooms in an adventure: how players warm up and cool down, what overheating costs, and the lava, water and volcanoes that belong to it.

## Requirements

### Requirement: Heating up
In a hot room every living player SHALL heat up all the time, from 0 to 100: on Easy in 50 seconds, on Medium in 40 and on Hard in 30. In every other room they cool down from 100 to 0 in 5 seconds. Heat changes nothing else: neither speed nor damage. Dead players have none.

#### Scenario: Standing around
- **WHEN** a player stands on the usual floor of a hot room on Easy for 25 seconds
- **THEN** their heat is 50

#### Scenario: Leaving
- **WHEN** a player with a heat of 60 goes through a teleport to a room that is not hot
- **THEN** their heat is 0 after 3 seconds

#### Scenario: Everyone for themselves
- **WHEN** Ana stands in water and Ben beside it
- **THEN** only Ben heats up

### Requirement: Overheating
A player whose heat reaches 100 SHALL lose a life as from any other hit, or their shield instead, and their heat is 0 again. It never costs more than one life at a time. While nothing can hurt them, their heat stays at 100 until that is over. In a practice room it costs nothing. Hearts, dying and the lost screen work as always.

#### Scenario: Losing a life
- **WHEN** a player with 3 lives and no shield reaches a heat of 100
- **THEN** they have 2 lives and a heat of 0

#### Scenario: Shield
- **WHEN** the same happens to a player whose shield is up
- **THEN** the shield is gone, they have 3 lives, and a heat of 0

#### Scenario: Last life
- **WHEN** a player alone without a heart has 1 life and reaches 100
- **THEN** they die, and see "Adventure lost"

### Requirement: Water
A pool of water SHALL cool a living player whose centre is in it from 100 to 0 in 2 seconds, and they don't heat up there. It changes nothing else: everyone walks, shoots and is hit in it as on the usual floor.

#### Scenario: Cooling down
- **WHEN** a player with a heat of 80 walks into a pool and stays for 2 seconds
- **THEN** their heat is 0

#### Scenario: No hiding place
- **WHEN** a fire hound follows a player into a pool
- **THEN** it reaches them as anywhere else

### Requirement: Lava
A player whose centre is on lava SHALL heat up by 50 each second on top of the room's heat, and isn't hurt by it in any other way. Everyone can walk on it at their usual speed. Enemies, bosses and shots don't feel it. Lava that burning rocks, volcanoes or golems leave is the same.

#### Scenario: Running across
- **WHEN** a player with a heat of 20 crosses lava that is 240 wide at 240 units per second
- **THEN** they are not hurt, and their heat is between 70 and 75

#### Scenario: Staying on it
- **WHEN** a player with a heat of 0 stands on lava
- **THEN** they lose a life after less than 2 seconds, and again after about as long

### Requirement: Volcanoes
A volcano SHALL erupt every 6 seconds while a living player is in its room and within 700 units of it. It marks a circle of radius 90 under the nearest player and two more near them, at least 220 units apart. One second later rocks land there: they hit whoever is in the circle, and leave lava for 4 seconds. Its crater is lava. It can't be destroyed.

#### Scenario: Walking away
- **WHEN** a player walks straight out of the circle 0.2 seconds after it is marked
- **THEN** they are not hurt

#### Scenario: Staying
- **WHEN** a player stays in the circle
- **THEN** they lose a life

#### Scenario: Far away
- **WHEN** no player is within 700 units of a volcano
- **THEN** it does nothing

#### Scenario: Turrets
- **WHEN** a rock lands on a turret
- **THEN** nothing happens to it

### Requirement: Seeing heat
In a hot room, and until they have cooled down, a player SHALL see their heat as a bar with a thermometer. From 75 on it blinks, and a line says that they have to get into water. Lava, water, volcanoes and burning marks differ from each other and from the usual floor, also without colours, and everything that matters in a fight stands out on them.

#### Scenario: In time
- **WHEN** a player's heat rises above 75
- **THEN** the bar blinks, and they read that water cools them

#### Scenario: Side by side
- **WHEN** a screenshot shows floor, lava, water and a marked circle in grey
- **THEN** each looks different

#### Scenario: Phone
- **WHEN** the game runs on a phone of 844 × 390
- **THEN** the bar can be read and covers no button

### Requirement: Heat in groups
In a group each player's own heat SHALL change on their screen at once, as their movement does. The server decides about lives, circles and fireballs, the same for everyone.

#### Scenario: Slow connection
- **WHEN** a player with 200 ms of delay walks into water
- **THEN** their bar sinks at once, and doesn't jump back
