## ADDED Requirements

### Requirement: Faster bosses on Medium and Hard
An arena's boss SHALL walk at 45 units per second on Easy, 70 on Medium and 95 on Hard. A charge runs at 700, 850 and 1000 units per second. The speed of rings, the 1 second for which every attack is marked, and the 2 seconds for which a boss is stunned are the same on all three. The first attack comes 2 seconds after the boss wakes on all three.

#### Scenario: Walking
- **WHEN** nobody is in the way and a boss walks towards a player for 1 second between two attacks
- **THEN** it has come 45 units closer on Easy, 70 on Medium and 95 on Hard

#### Scenario: Still slower than a player
- **WHEN** a player on Hard walks away from a boss that isn't charging
- **THEN** the distance between them grows

### Requirement: More attacks on Medium and Hard
Arena bosses SHALL attack more often and with more on Medium and Hard:

- Lasers: 5 strips, turned by 0, 30 and 60 degrees to each side, every 3 seconds on Medium and 2.25 on Hard.
- Blast wave: 2 rings from the same place, the second 0.75 seconds after the first, every 4 and 3.25 seconds.
- Charge: 2 in a row on Medium and 3 on Hard, each marked for 1 second, with the boss stunned only after the last. The next series is marked 1.25 and 0.75 seconds after that.

#### Scenario: Five lasers
- **WHEN** a laser boss on Medium attacks a player in the open
- **THEN** 5 strips are marked for 1 second, 30 degrees apart, and lasers are fired along exactly those

#### Scenario: Two rings, one cover
- **WHEN** a player stands behind a wall, seen from a wave boss on Hard that is sending out its rings, until both have passed
- **THEN** they lose no life

#### Scenario: Three charges
- **WHEN** a charging beast on Hard has reached the end of its first charge
- **THEN** it marks the next one towards the nearest player at once, and is stunned only after the third

#### Scenario: Easy
- **WHEN** the same bosses attack on Easy
- **THEN** there are 3 strips every 4 seconds, 1 ring every 5 seconds, and the beast is stunned after each charge

### Requirement: The main boss on Medium and Hard
On Medium and Hard the main boss SHALL use its attacks as the other bosses do on that difficulty, with 1.25 and 0.75 seconds from the end of one to the next. With half its health or less it also fires lasers, marked for 1 second like all others, from where it stands: together with each blast wave it charges up, and each time it is stunned. A wall that covers a player from the ring covers them from these lasers too.

#### Scenario: Second half
- **WHEN** a main boss on Medium with 14000 of 30000 health charges up a blast wave
- **THEN** 5 strips are marked at the same moment, and 1 second later the lasers are fired and the first ring sets off

#### Scenario: Behind a wall
- **WHEN** a player stands behind a wall, seen from the boss, during all of that
- **THEN** they lose no life

#### Scenario: First half
- **WHEN** it has 16000 of 30000 health
- **THEN** it makes one attack at a time

#### Scenario: Easy
- **WHEN** a main boss on Easy has half its health or less
- **THEN** it never marks lasers during another attack or while it is stunned

### Requirement: A crowd at half health
When an arena's boss on Medium or Hard has half its health or less for the first time in a fight, it SHALL bring 20 enemies at once on Medium and 30 on Hard, the main boss 30 and 40. They are chasers (at least half), runners, shooters, bombers and sentries that take 1 hit each. They come on top of called enemies and of the 10 every 10 seconds, and in everything else are like those 10. Fewer come only when more than 200 would be alive or marked in the whole world.

#### Scenario: Medium
- **WHEN** a laser boss on Medium falls to 500 of 1000 health
- **THEN** 20 marks appear besides those of its called enemies, and 1 second later 20 enemies that attack at once

#### Scenario: Once per fight
- **WHEN** the boss heals to more than half its health and falls below it again
- **THEN** no second crowd comes

#### Scenario: The fight starts over
- **WHEN** everyone in the arena dies after the crowd has come, and a teammate begins the fight again
- **THEN** the old crowd is gone, and a new one comes at half health

#### Scenario: Not next to anyone
- **WHEN** the crowd is marked while two players are in the arena
- **THEN** no mark is closer than 200 units to either of them, as far as the arena allows

### Requirement: Fewer power-ups on Medium and Hard
On Medium and Hard an arena's boss SHALL leave exactly 6 and exactly 3 power-ups in a fight that it loses: one for each sixth or third of its full health that it is dealt in damage, never more than that, and those still missing when it is defeated. Their kinds and places are chosen as on Easy. What lies in the arena after the fight by its designer's choice comes on top.

#### Scenario: Medium
- **WHEN** players on Medium defeat a boss with 1000 health
- **THEN** 6 power-ups have appeared, the first at 167 damage

#### Scenario: Hard
- **WHEN** players on Hard defeat a boss with 7000 health that healed 2000 during the fight
- **THEN** 3 power-ups have appeared

#### Scenario: Strong last hit
- **WHEN** a boss on Hard that has left 2 power-ups is defeated
- **THEN** the third one appears at that moment

## MODIFIED Requirements

### Requirement: Laser boss
A laser boss SHALL move, touch and take hits like the boss, but attack only with lasers. Two seconds after it wakes, and every 4 seconds from then on, it stops and marks three strips for 1 second. Then it fires lasers along them for half a second. Each strip is 60 units wide and begins at the boss. The middle one points at the player or turret nearest to it when the marking begins; the others are turned 30 degrees to each side. Medium and Hard differ.

#### Scenario: Standing in a strip
- **WHEN** a player with 2 lives stands in a marked strip and doesn't move
- **THEN** they lose exactly one life when the lasers are fired

#### Scenario: Stepping out
- **WHEN** the player walks out of the marked strip, so that no part of their character is in one
- **THEN** the lasers do nothing to them

#### Scenario: Turret in a strip
- **WHEN** a turret with 20 health stands in a strip when the lasers are fired
- **THEN** it has 15 health left

### Requirement: Wave boss
A wave boss SHALL move, touch and take hits like the boss, but attack only with blast waves. Two seconds after it wakes, and every 5 seconds from then on, it stops and visibly charges for 1 second. Then a ring spreads from it in all directions at 160 units per second until it has passed every corner of the room. It costs a player it touches a life. A turret it touches loses 5 health. Other enemies aren't affected. On Medium and Hard it attacks more often.

#### Scenario: In the open
- **WHEN** the ring reaches a player with 2 lives, and there is no wall between them and the place where it began
- **THEN** they have 1 life left

#### Scenario: Walking through it
- **WHEN** a player walks toward the boss through the ring
- **THEN** they lose a life

#### Scenario: Running away
- **WHEN** a player runs from the ring to the teleport they came through
- **THEN** it doesn't take them out of the arena, and the ring costs them a life unless a wall covers them

### Requirement: Charging beast
A charging beast SHALL move, touch and take hits like the boss, but attack only by charging. Two seconds after it wakes it stops and marks a strip as wide as itself for 1 second. The strip points at the nearest player or turret and ends at the first wall, closed door or room edge. Then the beast runs along it at 700 units per second. At its end it is stunned for 2 seconds: it doesn't move, and that can be seen. It marks its next charge 2 seconds after that. Medium and Hard differ.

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

### Requirement: Main boss
A main boss SHALL have the attacks of all three others, in turn: lasers, a blast wave, a charge, with the same warnings, sizes and effects. Its first attack comes 2 seconds after it wakes, and each later one 2 seconds after the one before has ended; a blast wave ends for this when its ring sets off. With half its health or less, it also sends out a blast wave, without charging it up, when a charge ends in being stunned. Medium and Hard differ.

#### Scenario: All abilities
- **WHEN** a player fights the main boss for 30 seconds
- **THEN** they have seen marked lasers, a blast wave and a marked charge

#### Scenario: Half its health
- **WHEN** a main boss with 9000 of 20000 health runs into a wall at the end of a charge
- **THEN** a ring spreads from there, and players behind a wall are safe from it

#### Scenario: More than half
- **WHEN** it has 15000 of 20000 health
- **THEN** its charge ends without a ring

### Requirement: Power-ups for damage
On Easy, for every 100 damage dealt to an arena's boss, or a tenth of its full health if that is more, a power-up SHALL appear in its arena, where players can reach it and at least 60 units from any living player if possible. Damage it has healed since counts too. Half of them, by chance, are damage; the others are attack speed, movement speed, a shield or a life, each equally often. A kind that no living player there can use is replaced by damage. They lie there until taken.

#### Scenario: First hundred
- **WHEN** on Easy the players have dealt 99 damage and one more hit deals 1
- **THEN** a power-up appears in the arena

#### Scenario: Healing doesn't take it back
- **WHEN** on Medium players deal 3000 damage to a boss with 6000 health, it heals 50, and they deal 50 more
- **THEN** 3 power-ups have appeared, and the next one comes at 4000 damage

#### Scenario: One strong hit
- **WHEN** on Easy the damage dealt goes from 195 to 301 with one hit
- **THEN** two power-ups appear

#### Scenario: A strong boss
- **WHEN** on Easy players deal 4000 damage to a boss with 4000 health that healed nothing
- **THEN** 10 power-ups have appeared

### Requirement: Bosses grow with each one defeated
The full health of a laser boss, wave boss or charging beast SHALL be the one its designer gave it, times 4 when one other of these three kinds has been defeated in this adventure, and times 7 when two or more have. That is decided when a player enters its arena and the fight begins, and stays so until the fight starts over. The plain boss always has the health its designer gave it, and so has the main boss on Easy; on Medium and Hard it has 1.5 times as much.

#### Scenario: Second boss
- **WHEN** the laser boss is defeated, and a player then enters the arena of a wave boss made with 1000 health
- **THEN** that boss has 4000 of 4000 health

#### Scenario: Any order
- **WHEN** a player enters the arenas in the order charging beast, wave boss, laser boss, each made with 1000 health
- **THEN** they have 1000, 4000 and 7000 health

#### Scenario: Two fights at once
- **WHEN** Ana defeats the laser boss while Ben is fighting the wave boss with 1000 health
- **THEN** Ben's boss keeps its 1000, and has 4000 only if the fight starts over
