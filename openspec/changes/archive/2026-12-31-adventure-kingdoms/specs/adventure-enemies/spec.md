# Spec Delta

## MODIFIED Requirements

### Requirement: Kinds of enemies
An adventure SHALL have the enemies its designer placed, the same for every group size. Chasers, shooters and the plain boss look, touch, take hits and shoot as in Survival; the other bosses are described in `adventure-bosses`, and sentries, bombers and runners below. Chasers move at 120 units per second, shooters at 72 and bosses at 45. A chaser's hits left are its tier. A shooter's first shot comes 1 to 3 seconds after it wakes, a boss's first attack after 2.

#### Scenario: Chaser with 3 hits
- **WHEN** a normal bullet hits a chaser that takes 3 hits
- **THEN** it turns from green to yellow and takes 2 more

#### Scenario: Group of four
- **WHEN** four players enter a room with 5 enemies
- **THEN** there are 5 enemies in it, and the boss has the health its designer gave it

### Requirement: Enemies wait until they notice someone
An enemy SHALL stand still, drawn darker, until a living player in its room is within 400 units with no wall or closed door between them, or until it is hit. From then on it goes for the nearest living player or turret in its room, around walls. An arena's boss, the enemies it brings (see `adventure-bosses`) and those of a fight room (see `adventure-fights`) never wait while a living player is in their room.

#### Scenario: Coming close
- **WHEN** a player walks to 390 units from a waiting chaser, with nothing in between
- **THEN** it starts to run at them

#### Scenario: Behind a wall
- **WHEN** a player stands 100 units from a waiting chaser on the other side of a wall
- **THEN** it stays where it is

#### Scenario: Shot from far away
- **WHEN** a bullet hits a waiting enemy 700 units away and doesn't defeat it
- **THEN** it wakes and goes for the nearest player

### Requirement: Rooms without players
When no living player is left in a room, its enemies SHALL be back at their places at once and wait again, still with the hits they have taken. Called ones wait there too. Shots, lasers and blast waves in the room are gone, and turrets in it don't shoot until a living player is there again. An arena's boss regains all its health, and the enemies it brought are gone (see `adventure-bosses`). A fight that isn't won starts over (see `adventure-fights`), and a practice room is as new.

#### Scenario: Leaving a fight
- **WHEN** the only player in a room leaves it with a chaser close behind, and returns 10 seconds later
- **THEN** the chaser is waiting at its first place

#### Scenario: Wounded boss
- **WHEN** a player takes 20 of the plain boss's 50 health, leaves the room and comes back
- **THEN** the boss is at its place with 30 health

#### Scenario: Called enemies
- **WHEN** the players leave a room after its boss has called two chasers, and come back
- **THEN** the boss and the two chasers wait at their places

### Requirement: Defeated enemies stay defeated
A defeated enemy SHALL be gone for the whole group until the adventure starts again, except in a practice room. An enemy that disappears by touching a player or a turret counts as defeated.

#### Scenario: Coming back later
- **WHEN** a group defeats every enemy in a room and returns to it 5 minutes later
- **THEN** the room has no enemies

#### Scenario: Playing again
- **WHEN** an adventure starts again
- **THEN** every enemy is at its first place with full health

### Requirement: Two lives
Every player SHALL begin an adventure with 2 lives, whatever their upgrades. Touching an enemy, its shot, a laser or a blast wave costs one, except in a practice room, and the player can't be hurt for the next 2 seconds. If a life is left, an enemy or shot that touched them disappears; bosses, lasers and blast waves stay. In a group a player can also be hurt with the menu or inventory open. Only defeating an arena's boss, and power-ups in its arena, give more lives.

#### Scenario: First hit
- **WHEN** a chaser touches a player with 2 lives
- **THEN** the player has 1 life, and the chaser is gone

#### Scenario: Safety
- **WHEN** a shot touches them 1 second later
- **THEN** they still have 1 life

#### Scenario: Extra Life level
- **WHEN** a solo player with Extra Life level 3 starts an adventure
- **THEN** they have 2 lives

#### Scenario: Two lasers at once
- **WHEN** a player with 2 lives stands where two lasers meet
- **THEN** they have 1 life

### Requirement: Fighting in a group reacts at once
In a group, enemies, lasers and blast waves SHALL move smoothly on your screen, and your own bullets hit enemies as quickly as in solo. The server alone decides who is hurt, who dies or is brought back, when a boss, sentry or bomber attacks, when a boss calls or brings enemies, gives its reward or leaves a power-up, when an arena opens, when a wave of a fight comes and the fight is won, where coins appear, and when a cleared room's door opens.

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms shoots a chaser with 1 hit left
- **THEN** it disappears on their screen as soon as the bullet reaches it

#### Scenario: Close call
- **WHEN** a chaser touches a player only on that player's own screen, and not on the server
- **THEN** they lose no life

#### Scenario: Warning on a slow connection
- **WHEN** a laser boss marks its strips, and a player's round trip to the server takes 200 ms
- **THEN** they see the strips at least 0.8 seconds before the lasers are fired

#### Scenario: Two fights at once
- **WHEN** Ana fights the laser boss while Ben fights the wave boss in another room
- **THEN** both bosses move and attack, and each player sees only their own

## ADDED Requirements

### Requirement: Sentry
A sentry SHALL never move. While it is awake and a player or turret is within 500 units with no wall or closed door in between, it marks a strip toward the nearest one for 1 second, and then fires a laser along it for half a second. The strip is 30 units wide and ends at the first wall or closed door, or after 500 units. It does this at most every 4 seconds, the first time 1 to 3 seconds after waking. The laser costs a player a life and a turret 5 health. A sentry takes 1 to 4 hits.

#### Scenario: Stepping out
- **WHEN** a player in the marked strip walks out of it before the laser is fired
- **THEN** they lose no life

#### Scenario: Standing still
- **WHEN** a player with 2 lives stays in the strip
- **THEN** they have 1 life after the laser is fired

#### Scenario: Out of reach
- **WHEN** the nearest player is 600 units from an awake sentry
- **THEN** it marks nothing and stays where it is

#### Scenario: Defeated while aiming
- **WHEN** a sentry is defeated while its strip is marked
- **THEN** the strip is gone and no laser is fired

### Requirement: Bomber
A bomber SHALL run at the nearest player or turret at 100 units per second. Within 100 units of one, with no wall in between, it stops and visibly swells for 1 second. Then it is gone, and a ring spreads from there at 160 units per second, up to 160 units far. The ring costs a player a life and a turret 5 health, but not behind a wall or closed door, as with a wave boss. A bomber takes 1 to 4 hits. Defeated before it explodes, it does no harm.

#### Scenario: Running away
- **WHEN** a bomber stops next to a player, and they run straight away from it
- **THEN** the ring ends before it reaches them

#### Scenario: Shot in time
- **WHEN** a player defeats a bomber while it swells
- **THEN** there is no ring

#### Scenario: Behind a wall
- **WHEN** a bomber explodes on the other side of a wall from a player 80 units away
- **THEN** they lose no life

### Requirement: Runner
A runner SHALL move like a chaser, but at 210 units per second, a little slower than a player without buffs. It takes 1 to 4 hits, and looks different from a chaser. An awake runner wakes all other runners within 300 units of it in the same room.

#### Scenario: A pack
- **WHEN** a player comes close to one of 5 runners that stand together
- **THEN** all 5 run at them

#### Scenario: Running away
- **WHEN** a player without buffs runs straight away from a runner for 3 seconds
- **THEN** it doesn't catch up with them

### Requirement: Practice rooms
In a practice room, hits SHALL cost neither a life nor a shield. The player sees that it would have cost a life, and enemies and shots that touch them disappear as elsewhere. Enemies there leave no coins. When no living player is left in the room, all its enemies are back at their places with full health.

#### Scenario: Last life
- **WHEN** a player with 1 life is touched by a chaser in a practice room
- **THEN** they still have 1 life, and see that it would have cost one

#### Scenario: The next visitor
- **WHEN** Ana defeats all enemies in the practice room and leaves, and Ben enters it
- **THEN** all of them are there again

#### Scenario: No endless money
- **WHEN** a player defeats the same enemies there ten times
- **THEN** they have no more coins than before
