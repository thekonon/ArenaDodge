# adventure-bosses Specification

## Purpose

Defines the special bosses of an adventure, the laser boss, the wave boss, the charging beast and the main boss: how their attacks work and are announced, the enemies they call, and what players get for defeating them.

## Requirements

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

### Requirement: Laser warning
The marked strips SHALL cover exactly the area that the lasers then hit, and stay where they are even if the players or the boss's target move. A strip and its laser end at the first wall, closed door or room edge. Marked strips and fired lasers differ in more than their colour.

#### Scenario: Running around the boss
- **WHEN** the middle strip is marked toward Ana and she runs a quarter circle around the boss
- **THEN** the lasers are fired where the strips were marked

#### Scenario: Behind a pillar
- **WHEN** a strip points at a player who stands behind a pillar wider than the strip
- **THEN** the strip ends at the pillar, and the player isn't hit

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

### Requirement: Cover from a blast wave
A blast wave SHALL NOT hurt a player when a wall or a closed door crosses the straight line from the place where the ring began to the centre of their character, or when that part of the ring has been deflected (see `adventure-weapons`). The ring is drawn only where it would hurt, so the safe areas behind walls and deflecting players can be seen.

#### Scenario: Behind a wall
- **WHEN** a player stands behind a wall, seen from where the ring began, until it has passed
- **THEN** they lose no life, and the ring isn't drawn over them

#### Scenario: The boss moves on
- **WHEN** the boss has walked 100 units since the ring began
- **THEN** a player is safe behind a wall seen from where the ring began, not from where the boss is now

#### Scenario: Leaving cover too early
- **WHEN** the player steps out from behind the wall while the ring is just passing
- **THEN** they lose a life

#### Scenario: Deflected
- **WHEN** a player stands in the gap of a ring that a teammate has deflected, with no wall near them
- **THEN** they lose no life, and the ring isn't drawn over them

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

### Requirement: What a boss leaves behind
Items can be set to appear when their room's boss is defeated. Until then they SHALL NOT be shown, described or picked up, and from then on they lie at their places like any other item.

#### Scenario: The key
- **WHEN** the last hit defeats a boss that guards a key
- **THEN** the key lies at its place for everyone, and the first player there takes it

#### Scenario: Too early
- **WHEN** a player stands at the key's place while the boss is alive
- **THEN** they see nothing there and get nothing; if they still stand there when the boss is defeated, they get the key

### Requirement: No way out of an arena
A room with a laser boss, wave boss, charging beast or main boss is an arena. While its boss lives, teleports in it SHALL NOT take anyone to another room, and they look closed. A player next to one sees that the boss has to be defeated first. Teleports from other rooms still lead in. Once the boss is defeated, all of them work for everyone. Leaving from the menu is always possible, and so is being taken out by the host (see `teleport-command`).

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
An arena's boss SHALL wake as soon as a living player is in its room, wherever they are. On Medium and Hard it regains 5 health every second while it is awake, up to its full health. A laser boss, wave boss or charging beast regains only 1 every second if none of these three was defeated when the fight began. On Easy no boss regains any (see `adventure-difficulty`).

#### Scenario: Entering
- **WHEN** a player arrives in the arena behind a wall, 800 units from the boss
- **THEN** the boss wakes, and its first attack comes 2 seconds later

#### Scenario: Healing
- **WHEN** on Medium or Hard the second of the three, with 4000 health, has 3900 left, and nothing hits it for 10 seconds
- **THEN** it has 3950 health

#### Scenario: First boss
- **WHEN** on Medium or Hard the first of the three, with 1000 health, has 900 left, and nothing hits it for 10 seconds
- **THEN** it has 910 health

#### Scenario: Two first bosses at once
- **WHEN** on Medium Ana defeats the laser boss while Ben is fighting the wave boss with 1000 health
- **THEN** Ben's boss still regains 1 health every second, and 5 only if the fight starts over

#### Scenario: Main boss
- **WHEN** on Medium or Hard nothing hits the main boss, the Frost King or the Volcano King for 10 seconds
- **THEN** it has regained 50 health, whichever bosses are defeated

#### Scenario: Full health
- **WHEN** on Medium or Hard the first boss has 998 of 1000 health and isn't hit
- **THEN** it has 1000 health after 2 seconds, and never more

#### Scenario: Easy
- **WHEN** on Easy a boss has 900 of 1000 health, and nothing hits it for 10 seconds
- **THEN** it has 900 health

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

### Requirement: New enemies in an arena
Every 10 seconds after it woke, an arena's boss SHALL bring 10 new enemies: 8 chasers and 2 shooters that take 1 hit each. A mark shows each place for 1 second, then the enemy stands there, awake. The places are spread over the arena, can be reached by players, and are at least 200 units from every living player when they are marked, as far as the arena allows. Fewer come when more than 150 enemies would be alive or marked in the rooms where living players are.

#### Scenario: The first ten
- **WHEN** the boss has been awake for 10 seconds
- **THEN** 10 marks appear, and 1 second later 10 enemies

#### Scenario: Only the boss is shot
- **WHEN** the players defeat none of the new enemies for 30 seconds
- **THEN** 30 of them have come

#### Scenario: World full
- **WHEN** 146 enemies are alive in the rooms with players when the next 10 are due
- **THEN** 4 come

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

### Requirement: Charge warning
The beast SHALL run exactly along the marked strip, even if the players move. Nobody is hurt by the strip itself, only by the beast. The strip looks different from a laser's, not only in its colour.

#### Scenario: Running around it
- **WHEN** the strip is marked toward Ana and she runs behind the beast
- **THEN** it charges where the strip was marked, away from her

#### Scenario: Behind a pillar
- **WHEN** Ana stands behind a wall that is wider than the beast
- **THEN** the strip ends at the wall, and she isn't hit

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
When an arena's boss on Medium or Hard has half its health or less for the first time in a fight, it SHALL bring 20 enemies at once on Medium and 30 on Hard, the main boss 30 and 40. They are chasers (at least half), runners, shooters, bombers and sentries that take 1 hit each. They come on top of called enemies and of the 10 every 10 seconds, and in everything else are like those 10. Fewer come only when more than 200 would be alive or marked in the rooms where living players are.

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

### Requirement: Frost King
The Frost King SHALL be an arena's boss with two attacks in turn, ice walls and a blizzard. His first one comes 2 seconds after he wakes, and each later one 2 seconds after the one before has ended: when all walls have shattered, or the last circle has struck. Otherwise he walks at players like the others. His own walls don't stop him. His name on the health bar is "Frost King".

#### Scenario: Both attacks
- **WHEN** a player fights him for 30 seconds on Easy
- **THEN** they have seen ice walls and a blizzard at least once each

#### Scenario: Health
- **WHEN** the Frost King was made with 20000 health, and the arena is entered on Easy
- **THEN** the bar says "Frost King" and "20000 / 20000"

### Requirement: Ice walls
The king SHALL mark 4 places for 1 second and then raise a wall of 120 by 20 units at each, for 5 seconds. They stop players, enemies, bullets and shots as walls do. They stand at least 100 units from other walls and each other, so nobody is shut in. Whoever stands there is pushed aside unhurt. In their last second they glow, and then each shatters into 8 shards that fly off in all directions at the speed of a shooter's shots, and cost a life.

#### Scenario: Cover
- **WHEN** a shooter shoots at a player who stands behind an ice wall
- **THEN** the wall stops the shot

#### Scenario: Shards
- **WHEN** a player stands 100 units from a wall when it shatters, between two shards' ways
- **THEN** they aren't hit

#### Scenario: Behind a wall
- **WHEN** a shard flies at a player who stands behind one of the arena's own walls
- **THEN** it is stopped

#### Scenario: Standing on a mark
- **WHEN** a player stays where a wall is marked
- **THEN** they are next to it when it stands, and have lost no life

### Requirement: Blizzard
A blizzard SHALL be 2 rounds of circles, 1.5 seconds apart, each marked for 1 second, that hurt and leave snow as a frost mage's do. A round has 8: first one under each living player in the arena, then others around. The edges of two are at least 40 units apart, so a player who stands too close to another's circle gets none of their own. Whoever leaves theirs by the shortest way is safe. Frost mages mark nothing meanwhile.

#### Scenario: Way out
- **WHEN** a player in deep snow walks straight out of the circle under them 0.2 seconds after it is marked, for 92 units
- **THEN** they aren't hurt by any circle of that round

#### Scenario: Four players
- **WHEN** four players stand at least 300 units apart in the arena
- **THEN** each has a circle, and there are 8

#### Scenario: Close together
- **WHEN** Ana and Ben stand 50 units apart
- **THEN** one circle is marked for both

#### Scenario: With mages
- **WHEN** a blizzard goes on while two frost mages see a player
- **THEN** neither marks a circle until its last round has struck

### Requirement: The king at half his health
With half his health or less the king SHALL have a shield that works and turns like an ice guard's. A blast wave takes it down for 1.5 seconds. He isn't pushed, and his attacks go on.

#### Scenario: From the front
- **WHEN** he has 9000 of 20000 health, and bullets hit his shield
- **THEN** he loses no health

#### Scenario: Running round him
- **WHEN** a player without buffs runs round him at a distance of 120 units in deep snow
- **THEN** they can hit his back within 8 seconds

#### Scenario: Healed
- **WHEN** on Medium he has less than half and then heals to more
- **THEN** the shield stays

### Requirement: The Frost King on Medium and Hard
On Medium and Hard the king SHALL have 1.5 times the health, and heal, walk, bring a crowd at half his health and leave power-ups as the main boss does there. He raises 5 walls on Medium and 6 on Hard, his blizzard has 3 and 4 rounds with 10 and 12 circles, and the next attack comes after 1.25 and 0.75 seconds. All marks last as long as on Easy.

#### Scenario: Hard
- **WHEN** the king attacks twice on Hard
- **THEN** 6 walls rise, and 4 rounds of 12 circles come

#### Scenario: Health
- **WHEN** he was made with 20000 health, and the arena is entered on Medium
- **THEN** he has 30000

### Requirement: The Frost King in groups
The server alone SHALL decide where walls and circles come and who is hurt. Walls stop your own character and bullets on your screen at once. On a slow connection players see every mark for at least 0.8 seconds.

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms walks against an ice wall
- **THEN** they stop there and aren't moved back

### Requirement: Volcano King
The Volcano King SHALL be an arena's boss with four attacks in turn: volcanoes, fissures, a rain of rocks, and charges. The first one comes 2 seconds after he wakes, each later one 2 seconds after the one before has ended. Otherwise he walks at players like the others. His name on the health bar is "Volcano King". Each attack is marked for 1 second before it hurts anyone.

#### Scenario: All attacks
- **WHEN** a player fights him for 40 seconds on Easy
- **THEN** they have seen each of the four at least once

#### Scenario: Health
- **WHEN** he was made with 25000 health, and the arena is entered on Easy
- **THEN** the bar says "Volcano King" and "25000 / 25000"

### Requirement: Volcanoes under players
For this attack the king SHALL mark a circle of radius 90 under each player who isn't in or next to another, and more near them, 3 in all on Easy. One second later a volcano breaks out of each: it hits whoever is in the circle, and its circle is lava for 8 seconds. Every 2 seconds it throws 8 fireballs, one in each direction. The attack ends when they have broken out.

#### Scenario: Under the player
- **WHEN** a player alone stands still in the arena when the attack begins
- **THEN** a circle is marked right under them

#### Scenario: Walking away
- **WHEN** they walk straight out 0.2 seconds later
- **THEN** they are not hurt

#### Scenario: Fireballs
- **WHEN** a volcano has stood for 2 seconds
- **THEN** 8 fireballs fly from it, and a player between two of them is not hit

### Requirement: Fissures and rain of rocks
Fissures SHALL be strips like a laser boss's, in the same number on each difficulty, that burst into flames after 1 second and hit whoever is on them. The rain of rocks is like a Frost King's blizzard, with as many rounds and circles, always with a way out, and leaves lava for 4 seconds instead of snow.

#### Scenario: Fissures
- **WHEN** the king tears open fissures on Easy
- **THEN** 3 strips are marked, one of them towards the nearest player, and burn 1 second later up to the first wall

#### Scenario: Way out
- **WHEN** a player is marked by a rock and walks straight out 0.2 seconds later
- **THEN** no rock hits them

### Requirement: The volcano awakens
When the king has half his health or less for the first time in a fight, his arena SHALL get 1.5 times as hot until he is defeated or the fight starts over. Ground that waits for this moment appears, and his called enemies come. From then on his last charge in a row also ends with 12 fireballs in all directions.

#### Scenario: Hotter
- **WHEN** the king has less than half his health on Easy, and a player stands on the usual floor
- **THEN** they heat up by 3 each second

#### Scenario: Fight starts over
- **WHEN** everyone in the arena dies and someone begins the fight again
- **THEN** it is as hot as at first, and the ground is as at first

### Requirement: The Volcano King on Medium and Hard
On Medium and Hard he SHALL have 1.5 times the health, and heal, walk, bring a crowd at half his health, pause, charge and leave power-ups as the main boss does there. He raises 4 volcanoes on Medium and 5 on Hard. With half his health left, he also raises a volcano under each player whenever his fissures burn. All marks last as long as on Easy.

#### Scenario: Hard
- **WHEN** he raises volcanoes on Hard against one player
- **THEN** 5 circles are marked

#### Scenario: Medium
- **WHEN** he was made with 25000 health, and the arena is entered on Medium
- **THEN** he has 37500
