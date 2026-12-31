# Spec Delta

## MODIFIED Requirements

### Requirement: Kinds of enemies
An adventure SHALL have the chasers, shooters and bosses its designer placed, the same for every group size. Chasers, shooters and the plain boss look, touch, take hits and shoot as in Survival; the laser boss and the wave boss are described in `adventure-bosses`. Chasers move at 120 units per second, shooters at 72 and bosses at 45. A chaser's hits left are its tier. A shooter's first shot comes 1 to 3 seconds after it wakes, a boss's first attack after 2.

#### Scenario: Chaser with 3 hits
- **WHEN** a normal bullet hits a chaser that takes 3 hits
- **THEN** it turns from green to yellow and takes 2 more

#### Scenario: Group of four
- **WHEN** four players enter a room with 5 enemies
- **THEN** there are 5 enemies in it, and the boss has the health its designer gave it

### Requirement: Rooms without players
When no living player is left in a room, its enemies SHALL be back at their places at once and wait again, still with the hits they have taken. Enemies that a boss has already called wait there too. Shots, lasers and blast waves in the room are gone, and turrets in it don't shoot until a living player is there again.

#### Scenario: Leaving a fight
- **WHEN** the only player in a room leaves it with a chaser close behind, and returns 10 seconds later
- **THEN** the chaser is waiting at its first place

#### Scenario: Wounded boss
- **WHEN** a player takes 20 of the boss's 50 health, leaves the room and comes back
- **THEN** the boss is at its place with 30 health

#### Scenario: Called enemies
- **WHEN** the players leave a room after its boss has called two chasers, and come back
- **THEN** the boss and the two chasers wait at their places

### Requirement: Two lives
Every player SHALL begin an adventure with 2 lives, whatever their upgrades. Touching an enemy, its shot, a laser or a blast wave costs one, and the player can't be hurt for the next 2 seconds. If a life is left, a chaser, shooter or shot that touched them disappears; bosses, lasers and blast waves stay. In a group a player can also be hurt with the menu or inventory open. Only defeating a laser or wave boss gives more lives.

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

### Requirement: Dying
A player who loses their last life SHALL be dead. Their body stays where they died, and all they carry except buffs and powers lies there for anyone to pick up. They can't do anything in the world, enemies ignore them, and they see the view of a living teammate. Everyone sees for 3 seconds who died.

#### Scenario: Dying with the key
- **WHEN** Ben dies while he carries the Cellar key and 2 movement speed buffs
- **THEN** the key lies at his body, and he still has the buffs if he is brought back

#### Scenario: Watching
- **WHEN** Ben is dead and Ana goes to another room
- **THEN** Ben sees that room

#### Scenario: Leaving and joining again
- **WHEN** a dead player leaves the group and joins it again
- **THEN** they are at the start point with 2 lives and without buffs

### Requirement: Fighting in a group reacts at once
In a group, enemies, lasers and blast waves SHALL move smoothly on your screen, and your own bullets hit enemies as quickly as in solo. The server alone decides who is hurt, who dies or is brought back, when a boss attacks, calls enemies or gives its reward, and when a cleared room's door opens.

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
