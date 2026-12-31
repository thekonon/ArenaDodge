# Spec Delta

## MODIFIED Requirements

### Requirement: End of an attack
When an arena's boss is defeated, or no living player is left in its room, its strips, lasers, rings and charges SHALL be gone at once and hurt nobody. When it wakes again, its first attack comes 2 seconds later.

#### Scenario: Last hit during a wave
- **WHEN** a player defeats the wave boss while a ring is spreading toward them
- **THEN** the ring disappears and they lose no life

#### Scenario: Coming back
- **WHEN** the only living player in the room leaves the group while strips are marked, and a teammate enters a minute later
- **THEN** there are no strips, and the boss is at its place

### Requirement: Called enemies
A room's designer SHALL be able to place enemies of every kind but bosses that aren't there at first. When their room's boss, of any kind, has half its health or less for the first time, or the plain boss is defeated, a mark shows each of their places for 1 second. Then they stand there, awake. This happens once in an adventure. Until they appear they can't be hit or touched. A door that opens when the room is cleared stays closed until they are defeated too.

#### Scenario: Half its health
- **WHEN** a boss with 60 health and two called chasers has been hit 30 times
- **THEN** two marks appear, and 1 second later a chaser runs from each of them at the players

#### Scenario: Only once
- **WHEN** the players defeat the called enemies, and the boss has less than half its health again later
- **THEN** they aren't called again

#### Scenario: Defeated at once
- **WHEN** a plain boss goes from more than half its health to 0 with a single hit
- **THEN** the called enemies still appear

### Requirement: A life for everyone
When an arena's boss is defeated, every living player of the adventure SHALL get 1 extra life at once, in whatever room they are, and see that they did. Lives above 2 are kept until they are lost. Dead players get none. The plain boss gives none.

#### Scenario: Two rooms
- **WHEN** Ana, with 1 life, defeats the laser boss while Ben, with 2 lives, is in the hall
- **THEN** Ana has 2 lives and Ben has 3

#### Scenario: Dead teammate
- **WHEN** Ben is dead when the boss is defeated, and is brought back later
- **THEN** he has 2 lives

### Requirement: No way out of an arena
A room with a laser boss, wave boss, charging beast or main boss is an arena. While its boss lives, teleports in it SHALL NOT take anyone to another room, and they look closed. A player next to one sees that the boss has to be defeated first. Teleports from other rooms still lead in. Once the boss is defeated, all of them work for everyone. Leaving the adventure from the menu is always possible.

#### Scenario: Trying to flee
- **WHEN** a player in an arena walks away from the teleport they came through and returns to it
- **THEN** they stay in the arena, and see that they have to defeat the boss first

#### Scenario: A teammate comes to help
- **WHEN** Ana fights in the arena, and Ben walks onto the teleport that leads there
- **THEN** he arrives in the arena, and can't leave it either

#### Scenario: Boss defeated
- **WHEN** the boss is defeated and a player walks onto the teleport
- **THEN** it takes them out

### Requirement: Arena boss
An arena's boss SHALL wake as soon as a living player is in its room, wherever they are. While it is awake it regains 5 health every second, up to its full health.

#### Scenario: Entering
- **WHEN** a player arrives in the arena behind a wall, 800 units from the boss
- **THEN** the boss wakes, and its first attack comes 2 seconds later

#### Scenario: Healing
- **WHEN** a boss with 1000 health has 900 left, and nothing hits it for 10 seconds
- **THEN** it has 950 health

#### Scenario: Full health
- **WHEN** it has 998 of 1000 health and isn't hit
- **THEN** it has 1000 health after 1 second, and never more

### Requirement: Boss health bar
Everyone who sees an arena with its boss alive SHALL see a large bar at the top of the screen with the boss's name, the health it has left and its full health in numbers. It covers neither the room's name, the time, the lives nor any button, on a desktop or a phone. The plain boss has only the small bar above it.

#### Scenario: Health left
- **WHEN** the laser boss has 640 of 1000 health
- **THEN** the players in its arena see "Laser boss", "640 / 1000" and a bar that is 64% full

#### Scenario: Another room
- **WHEN** Ben is in the hall while Ana fights in the arena
- **THEN** Ben sees no such bar

#### Scenario: The new bosses
- **WHEN** players are in the arena of the charging beast or the main boss
- **THEN** the bar says "Charging beast" or "Main boss"

### Requirement: Power-ups for damage
For every 100 damage dealt to an arena's boss, or a tenth of its full health if that is more, a power-up SHALL appear in its arena, where players can reach it and at least 60 units from any living player if possible. Damage it has healed since counts too. Half of them, by chance, are damage; the others are attack speed, movement speed, a shield or a life, each equally often. A kind that no living player there could use any more is replaced by damage. They lie there until someone takes them.

#### Scenario: First hundred
- **WHEN** the players have dealt 99 damage and one more hit deals 1
- **THEN** a power-up appears in the arena

#### Scenario: Healing doesn't take it back
- **WHEN** players deal 60 damage, the boss heals 50, and they deal 40 more
- **THEN** a power-up appears

#### Scenario: One strong hit
- **WHEN** the damage dealt goes from 195 to 301 with one hit
- **THEN** two power-ups appear

#### Scenario: A strong boss
- **WHEN** players deal 4000 damage to a boss with 4000 health that healed nothing
- **THEN** 10 power-ups have appeared

## ADDED Requirements

### Requirement: Charging beast
A charging beast SHALL move, touch and take hits like the boss, but attack only by charging. Two seconds after it wakes it stops and marks a strip as wide as itself for 1 second. The strip points at the nearest player or turret and ends at the first wall, closed door or room edge. Then the beast runs along it at 700 units per second. At its end it is stunned for 2 seconds: it doesn't move, and that can be seen. It marks its next charge 2 seconds after that.

#### Scenario: In its way
- **WHEN** a player with 2 lives stands still in the marked strip
- **THEN** the beast runs into them, and they have 1 life left

#### Scenario: Stepping out
- **WHEN** they walk out of the strip before the beast starts to run
- **THEN** it runs past them to the end of the strip

#### Scenario: Stunned
- **WHEN** the beast has reached the wall at the end of its charge
- **THEN** it stands still for 2 seconds and can be shot

#### Scenario: Turret in its way
- **WHEN** a turret with 20 health stands in the strip while the beast runs along it
- **THEN** it has 15 health left

### Requirement: Charge warning
The beast SHALL run exactly along the marked strip, even if the players move. Nobody is hurt by the strip itself, only by the beast. The strip looks different from a laser's, not only in its colour.

#### Scenario: Running around it
- **WHEN** the strip is marked toward Ana and she runs behind the beast
- **THEN** it charges where the strip was marked, away from her

#### Scenario: Behind a pillar
- **WHEN** Ana stands behind a wall that is wider than the beast
- **THEN** the strip ends at the wall, and she isn't hit

### Requirement: Main boss
A main boss SHALL have the attacks of all three others, in turn: lasers, a blast wave, a charge, with the same warnings, sizes and effects. Its first attack comes 2 seconds after it wakes, and each later one 2 seconds after the one before has ended; a blast wave ends for this when its ring sets off. With half its health or less, it also sends out a blast wave, without charging it up, at the end of every charge. It is an arena boss in everything else.

#### Scenario: All abilities
- **WHEN** a player fights the main boss for 30 seconds
- **THEN** they have seen marked lasers, a blast wave and a marked charge

#### Scenario: Half its health
- **WHEN** a main boss with 9000 of 20000 health runs into a wall at the end of a charge
- **THEN** a ring spreads from there, and players behind a wall are safe from it

#### Scenario: More than half
- **WHEN** it has 15000 of 20000 health
- **THEN** its charge ends without a ring

### Requirement: Bosses grow with each one defeated
The full health of a laser boss, wave boss or charging beast SHALL be the one its designer gave it, times 4 when one other of these three kinds has been defeated in this adventure, and times 7 when two or more have. That is decided when a player enters its arena and the fight begins, and stays so until the fight starts over. The main boss and the plain boss always have the health their designer gave them.

#### Scenario: Second boss
- **WHEN** the laser boss is defeated, and a player then enters the arena of a wave boss made with 1000 health
- **THEN** that boss has 4000 of 4000 health

#### Scenario: Any order
- **WHEN** a player enters the arenas in the order charging beast, wave boss, laser boss, each made with 1000 health
- **THEN** they have 1000, 4000 and 7000 health

#### Scenario: Two fights at once
- **WHEN** Ana defeats the laser boss while Ben is fighting the wave boss with 1000 health
- **THEN** Ben's boss keeps its 1000, and has 4000 only if the fight starts over
