# adventure-bosses Specification

## Purpose

Defines the two special bosses of an adventure, the laser boss and the wave boss: how their attacks work and are announced, the enemies they call, and what players get for defeating them.

## Requirements

### Requirement: Laser boss
A laser boss SHALL move, touch and take hits like the boss, but attack only with lasers. Two seconds after it wakes, and every 4 seconds from then on, it stops and marks three strips for 1 second. Then it fires lasers along them for half a second. Each strip is 60 units wide and begins at the boss. The middle one points at the player or turret nearest to it when the marking begins; the other two are turned 30 degrees to each side.

#### Scenario: Standing in a strip
- **WHEN** a player with 2 lives stands in a marked strip and doesn't move
- **THEN** they lose exactly one life when the lasers are fired

#### Scenario: Stepping out
- **WHEN** the player walks out of the marked strip, so that no part of their character is in one
- **THEN** the lasers do nothing to them

#### Scenario: Turret in a strip
- **WHEN** a turret with 20 health stands in a strip when the lasers are fired
- **THEN** it has 15 health left

### Requirement: Laser warning
The marked strips SHALL cover exactly the area that the lasers then hit, and stay where they are even if the players or the boss's target move. A strip and its laser end at the first wall, closed door or room edge. Marked strips and fired lasers differ in more than their colour.

#### Scenario: Running around the boss
- **WHEN** the middle strip is marked toward Ana and she runs a quarter circle around the boss
- **THEN** the lasers are fired where the strips were marked

#### Scenario: Behind a pillar
- **WHEN** a strip points at a player who stands behind a pillar wider than the strip
- **THEN** the strip ends at the pillar, and the player isn't hit

### Requirement: Wave boss
A wave boss SHALL move, touch and take hits like the boss, but attack only with blast waves. Two seconds after it wakes, and every 5 seconds from then on, it stops and visibly charges for 1 second. Then a ring spreads from it in all directions at 160 units per second until it has passed every corner of the room. It costs a player it touches a life. A turret it touches loses 5 health. Other enemies aren't affected.

#### Scenario: In the open
- **WHEN** the ring reaches a player with 2 lives, and there is no wall between them and the place where it began
- **THEN** they have 1 life left

#### Scenario: Walking through it
- **WHEN** a player walks toward the boss through the ring
- **THEN** they lose a life

#### Scenario: Running away
- **WHEN** a player runs from the ring to the teleport they came through
- **THEN** it doesn't take them out of the arena, and the ring costs them a life unless a wall covers them

### Requirement: Cover from a blast wave
A blast wave SHALL NOT hurt a player when a wall or a closed door crosses the straight line from the place where the ring began to the centre of their character. The ring is drawn only where it would hurt, so the safe areas behind walls can be seen.

#### Scenario: Behind a wall
- **WHEN** a player stands behind a wall, seen from where the ring began, until it has passed
- **THEN** they lose no life, and the ring isn't drawn over them

#### Scenario: The boss moves on
- **WHEN** the boss has walked 100 units since the ring began
- **THEN** a player is safe behind a wall seen from where the ring began, not from where the boss is now

#### Scenario: Leaving cover too early
- **WHEN** the player steps out from behind the wall while the ring is just passing
- **THEN** they lose a life

### Requirement: End of an attack
When a laser or wave boss is defeated, or no living player is left in its room, its strips, lasers and rings SHALL be gone at once and hurt nobody. When it wakes again, its first attack comes 2 seconds later.

#### Scenario: Last hit during a wave
- **WHEN** a player defeats the wave boss while a ring is spreading toward them
- **THEN** the ring disappears and they lose no life

#### Scenario: Coming back
- **WHEN** the only living player in the room leaves the group while strips are marked, and a teammate enters a minute later
- **THEN** there are no strips, and the boss is at its place

### Requirement: Called enemies
A room's designer SHALL be able to place chasers and shooters that aren't there at first. When their room's boss, of any kind, has half its health or less for the first time, or the plain boss is defeated, a mark shows each of their places for 1 second. Then they stand there, awake. This happens once in an adventure. Until they appear they can't be hit or touched. A door that opens when the room is cleared stays closed until they are defeated too.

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
When a laser or wave boss is defeated, every living player of the adventure SHALL get 1 extra life at once, in whatever room they are, and see that they did. Lives above 2 are kept until they are lost. Dead players get none. The other kind of boss gives none.

#### Scenario: Two rooms
- **WHEN** Ana, with 1 life, defeats the laser boss while Ben, with 2 lives, is in the hall
- **THEN** Ana has 2 lives and Ben has 3

#### Scenario: Dead teammate
- **WHEN** Ben is dead when the boss is defeated, and is brought back later
- **THEN** he has 2 lives

### Requirement: What a boss leaves behind
Items can be set to appear when their room's boss is defeated. Until then they SHALL NOT be shown, described or picked up, and from then on they lie at their places like any other item.

#### Scenario: The key
- **WHEN** the last hit defeats a boss that guards a key
- **THEN** the key lies at its place for everyone, and the first player there takes it

#### Scenario: Too early
- **WHEN** a player stands at the key's place while the boss is alive
- **THEN** they see nothing there and get nothing; if they still stand there when the boss is defeated, they get the key

### Requirement: No way out of an arena
A room with a laser boss or a wave boss is an arena. While its boss lives, teleports in it SHALL NOT take anyone to another room, and they look closed. A player next to one sees that the boss has to be defeated first. Teleports from other rooms still lead in. Once the boss is defeated, all of them work for everyone. Leaving the adventure from the menu is always possible.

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
An arena's boss SHALL wake as soon as a living player is in its room, wherever they are. While it is awake it regains 5 health every second, up to the health its designer gave it.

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
Everyone who sees an arena with its boss alive SHALL see a large bar at the top of the screen with the boss's name, the health it has left and its full health in numbers. It covers neither the room's name, the time, the lives nor any button, on a desktop or a phone. The other kind of boss has only the small bar above it.

#### Scenario: Health left
- **WHEN** the laser boss has 640 of 1000 health
- **THEN** the players in its arena see "Laser boss", "640 / 1000" and a bar that is 64% full

#### Scenario: Another room
- **WHEN** Ben is in the hall while Ana fights in the arena
- **THEN** Ben sees no such bar

### Requirement: New enemies in an arena
Every 10 seconds after it woke, an arena's boss SHALL bring 10 new enemies: 8 chasers and 2 shooters that take 1 hit each. A mark shows each place for 1 second, then the enemy stands there, awake. The places are spread over the arena, can be reached by players, and are at least 200 units from every living player when they are marked, as far as the arena allows. Fewer come when more than 150 enemies would be alive or marked in the whole world.

#### Scenario: The first ten
- **WHEN** the boss has been awake for 10 seconds
- **THEN** 10 marks appear, and 1 second later 10 enemies

#### Scenario: Only the boss is shot
- **WHEN** the players defeat none of the new enemies for 30 seconds
- **THEN** 30 of them have come

#### Scenario: World full
- **WHEN** 146 enemies are alive in the world when the next 10 are due
- **THEN** 4 come

### Requirement: Power-ups for damage
For every 100 damage dealt to an arena's boss, by anyone and including damage it has healed since, a power-up SHALL appear in its arena, where players can reach it and at least 60 units from any living player if possible. Half of them, by chance, are damage; the others are attack speed, movement speed, a shield or a life, each equally often. A kind that no living player there could use any more is replaced by damage. They lie there until someone takes them, also after the fight.

#### Scenario: First hundred
- **WHEN** the players have dealt 99 damage and one more hit deals 1
- **THEN** a power-up appears in the arena

#### Scenario: Healing doesn't take it back
- **WHEN** players deal 60 damage, the boss heals 50, and they deal 40 more
- **THEN** a power-up appears

#### Scenario: One strong hit
- **WHEN** the damage dealt goes from 195 to 301 with one hit
- **THEN** two power-ups appear

### Requirement: The fight starts over
When no living player is left in an arena while its boss lives, and someone in the adventure is still alive, the boss SHALL be back at its place with full health, and the damage counted towards its next power-up is 0. The enemies it brought are gone. Placed enemies, defeated ones and power-ups on the ground stay as they are.

#### Scenario: Second try
- **WHEN** Ana dies in the arena with the boss at 300 of 1000 health, and Ben enters it a minute later
- **THEN** the boss has 1000 health, and no enemy that it had brought is there

#### Scenario: Solo
- **WHEN** a solo player dies in the arena
- **THEN** the adventure is lost, as everywhere else

### Requirement: The arena after the fight
When an arena's boss is defeated, every other enemy in its room SHALL be defeated with it at once, with those that are only marked or not called yet, and their shots are gone. No more enemies or power-ups come.

#### Scenario: Last hit
- **WHEN** the boss is defeated while 25 enemies are alive in its arena and 10 more are marked
- **THEN** the arena has no enemies, and none appear later

#### Scenario: Cleared room
- **WHEN** the arena also has a door that opens when the room is cleared
- **THEN** it opens at that moment
