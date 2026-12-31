# Spec Delta

## MODIFIED Requirements

### Requirement: Enemies wait until they notice someone
An enemy SHALL stand still, drawn darker, until a living player in its room is within 400 units with no wall or closed door between them, or until it is hit. From then on it goes for the nearest living player or turret in its room, around walls. A laser or wave boss, and the enemies it brings, never wait while a living player is in their arena (see `adventure-bosses`).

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
When no living player is left in a room, its enemies SHALL be back at their places at once and wait again, still with the hits they have taken. Enemies that a boss has already called wait there too. Shots, lasers and blast waves in the room are gone, and turrets in it don't shoot until a living player is there again. An arena's boss regains all its health, and the enemies it brought are gone (see `adventure-bosses`).

#### Scenario: Leaving a fight
- **WHEN** the only player in a room leaves it with a chaser close behind, and returns 10 seconds later
- **THEN** the chaser is waiting at its first place

#### Scenario: Wounded boss
- **WHEN** a player takes 20 of the plain boss's 50 health, leaves the room and comes back
- **THEN** the boss is at its place with 30 health

#### Scenario: Called enemies
- **WHEN** the players leave a room after its boss has called two chasers, and come back
- **THEN** the boss and the two chasers wait at their places

### Requirement: Two lives
Every player SHALL begin an adventure with 2 lives, whatever their upgrades. Touching an enemy, its shot, a laser or a blast wave costs one, and the player can't be hurt for the next 2 seconds. If a life is left, a chaser, shooter or shot that touched them disappears; bosses, lasers and blast waves stay. In a group a player can also be hurt with the menu or inventory open. Only defeating a laser or wave boss, and power-ups in its arena, give more lives.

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
In a group, enemies, lasers and blast waves SHALL move smoothly on your screen, and your own bullets hit enemies as quickly as in solo. The server alone decides who is hurt, who dies or is brought back, when a boss attacks, calls or brings enemies, gives its reward or leaves a power-up, when an arena opens, and when a cleared room's door opens.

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
