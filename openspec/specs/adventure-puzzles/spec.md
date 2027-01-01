# adventure-puzzles Specification

## Purpose

Defines the puzzles in the rooms of an adventure: floor plates, targets, blocks and levers, the doors and gates they open, and how they behave in groups.

## Requirements

### Requirement: Puzzles and their doors
A puzzle SHALL have a name within its room and open every puzzle door of that name there. Once solved it stays solved, and its doors open, until the adventure starts over, also after continuing. Everyone in the room sees that it is solved. A player next to a closed puzzle door is told that a puzzle in this room opens it. Any player's part counts, and every puzzle can be solved by one player alone.

#### Scenario: Solved for everyone
- **WHEN** Ana solves a puzzle while Ben is in another room, and Ben comes there later
- **THEN** its door is open for him too

#### Scenario: After continuing
- **WHEN** everyone dies after a puzzle was solved, and they continue
- **THEN** its door is still open

#### Scenario: At the door
- **WHEN** a player stands 15 units from a puzzle door that is closed
- **THEN** they see that a puzzle in this room opens it

### Requirement: Floor plates
The plates of a puzzle SHALL each be a circle of 30 units that is pressed when a player walks onto it. Pressed in the right order, each lights up, and the last one solves the puzzle. A wrong one puts all out. Standing on a plate or walking over a lit one does nothing. When no living player is left in the room, all go out. Enemies press nothing.

#### Scenario: Right order
- **WHEN** a player walks over plates 1, 2 and 3 of a puzzle with three
- **THEN** all three light up, and the puzzle is solved

#### Scenario: Wrong order
- **WHEN** plate 1 is lit and a player walks onto plate 3
- **THEN** no plate is lit

#### Scenario: Starting over
- **WHEN** a wrong plate has put all out, and a player walks onto plate 1
- **THEN** plate 1 is lit

#### Scenario: Two players
- **WHEN** Ana walks onto plate 1 and then Ben onto plate 2
- **THEN** both are lit

#### Scenario: A chaser
- **WHEN** a chaser runs over a plate
- **THEN** nothing happens

### Requirement: Targets
A target SHALL light up when a player's bullet hits it, which ends the bullet. When all targets of a puzzle are lit at the same time, it is solved. Each goes out as many seconds after it was hit as its puzzle says, 5 if it says nothing; another hit starts that anew, and players see how much is left. Ricochets, turrets and the ring cannon count, laser bots and lasers don't aim at targets. Players and enemies walk past them.

#### Scenario: In time
- **WHEN** a player hits all three targets of a puzzle within 4 seconds
- **THEN** the puzzle is solved

#### Scenario: Too slow
- **WHEN** the third one is hit 6 seconds after the first
- **THEN** the first is out, and the puzzle isn't solved

#### Scenario: Around a corner
- **WHEN** a bullet bounces off a wall and hits a target
- **THEN** it lights up

#### Scenario: Piercing shots
- **WHEN** a bullet with Heavy rounds hits a target
- **THEN** it ends there

### Requirement: Blocks
A block SHALL be a square of 40 units that stops players, enemies and shots like a wall. A player who walks straight against it for 0.2 seconds pushes it one square of 40 units further, which takes 0.2 seconds, if that square is free of walls, doors, other blocks, breaking ice, things to pick up or to use, players and enemies. A puzzle is solved when a block lies on each of its spots. These can't be moved any more, and any others are back at their first places.

#### Scenario: Pushing
- **WHEN** a player walks to the right against a block with free floor behind it for 1 second
- **THEN** it has moved at least 80 units to the right, and the player is behind it

#### Scenario: Against a wall
- **WHEN** a wall is behind the block
- **THEN** it doesn't move

#### Scenario: Solved
- **WHEN** two blocks lie on both spots of a puzzle
- **THEN** it is solved, and neither can be moved

#### Scenario: One too many
- **WHEN** a puzzle with two blocks and one spot is solved
- **THEN** the block that isn't on the spot is at its first place

#### Scenario: A shot
- **WHEN** an enemy's shot hits a block
- **THEN** it ends there

### Requirement: Blocks go back
Nobody SHALL be able to spoil a block puzzle for good. When a player pushes for 2 seconds against a block that can't move, all blocks of that puzzle that isn't solved go back to their first places, and so they do when no living player is left in the room. A player is told so after 1 second of pushing in vain. Whoever stands where a block comes back is pushed to its side.

#### Scenario: In a corner
- **WHEN** a block lies in a corner and a player pushes against it for 2 seconds
- **THEN** all blocks of the puzzle are at their first places

#### Scenario: Leaving
- **WHEN** the only player leaves the room with a block in the middle of a gap, and comes back
- **THEN** the block is at its first place

#### Scenario: Solved ones stay
- **WHEN** a player pushes for 5 seconds against a block of a solved puzzle
- **THEN** nothing moves

#### Scenario: In the way
- **WHEN** a player stands at a block's first place when it goes back
- **THEN** they are next to it, not inside, and have lost no life

### Requirement: Levers and gates
A player who walks onto a lever SHALL flip it, once until they have left it. Each flip opens those of its gates that are closed and closes those that are open. A gate stays open while a player or an enemy is in it, and closes when it is free. Gates look different from doors, and levers show which gates are theirs by colour and sign. When no living player is left in the room, all are as at first.

#### Scenario: One lever, two gates
- **WHEN** a player flips a lever whose first gate is closed and whose second is open
- **THEN** the first is open and the second closed

#### Scenario: Two levers
- **WHEN** two levers share a gate, and both are flipped once
- **THEN** the gate is as before

#### Scenario: Somebody in it
- **WHEN** a lever closes a gate in which a player stands
- **THEN** it closes when they have left it

#### Scenario: Staying on it
- **WHEN** a player stands on a lever for 5 seconds
- **THEN** it has flipped once

### Requirement: Nobody is locked in
However the levers stand and wherever in the room a player is, they SHALL be able to get back to a teleport alone by using levers they can reach. So nobody depends on a teammate to let them out.

#### Scenario: A teammate leaves
- **WHEN** Ana flips a lever so that a gate closes between her and Ben, and dies
- **THEN** Ben can reach a lever that opens a way out for him

#### Scenario: Any setting
- **WHEN** a player stands at any place they can get to, with the levers in any setting
- **THEN** there is a way to a teleport

### Requirement: Seeing the puzzles
Plates, lit plates, targets with the time they have left, blocks, spots, levers, gates and puzzle doors SHALL be told apart at a glance, in every theme, on a desktop and on a phone, and without relying on colour alone. None of them looks like the mark of an attack. The map shows doors, closed gates and blocks where they are now in explored parts.

#### Scenario: Without colours
- **WHEN** a picture of a room with every kind of puzzle is turned to shades of grey
- **THEN** lit and unlit plates and targets, and open and closed gates can be told apart

#### Scenario: On the map
- **WHEN** a player opens the map after a puzzle door has opened
- **THEN** the door is gone from the map

### Requirement: Puzzles in groups
Plates, targets, levers and blocks SHALL react at once on the screen of the player who uses them, and be the same for everyone a moment later. If two players push one block at the same moment, the server decides. Nobody ends up inside a block, a door or a gate.

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms pushes a block over 5 squares
- **THEN** it moves at once on their screen, and neither they nor the block are moved back

#### Scenario: Both push
- **WHEN** Ana and Ben push a block from two sides at the same time
- **THEN** it ends at the same place on both screens
