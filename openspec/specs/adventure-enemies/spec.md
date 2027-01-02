# adventure-enemies Specification

## Purpose

Defines the enemies in the rooms of an adventure, the two lives each player has, how dead players are brought back, how an adventure is lost, and the doors that open when a room is cleared.

## Requirements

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

### Requirement: Enemies stay in their room
An enemy SHALL never leave its room, use a teleport or open a door, and walls and closed doors stop it. While it can't get to any player or turret by walking at most 1500 units, or 4000 in an arena on Medium and Hard, it stands still. Enemy shots end at walls, closed doors and the room's edges, and never reach another room.

#### Scenario: Through a teleport
- **WHEN** a chased player goes through a teleport
- **THEN** no enemy follows them

#### Scenario: Shot at the edge
- **WHEN** a shooter's shot reaches the edge of the room
- **THEN** it is gone and never appears in another room

#### Scenario: Far corner of an arena
- **WHEN** a player on Medium stands in a corner of an arena, with a way of 2000 units to its boss and a chaser
- **THEN** both come closer, and on Easy both stand still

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
Every player SHALL begin an adventure with 2 lives, whatever their upgrades. Touching an enemy, its shot, a laser or a blast wave costs one, except in a practice room, and the player can't be hurt for the next 2 seconds. If a life is left, an enemy or shot that touched them disappears; bosses, lasers and waves stay. In a group a player can also be hurt with the menu or inventory open. Extra lives come from bosses, power-ups, armour and skill points; shops and potions give back lost ones.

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

### Requirement: Safe arrival
A player SHALL be safe from enemies for 1 second after going through a teleport, and after starting or joining an adventure.

#### Scenario: Into a fight
- **WHEN** Ben arrives on a teleport where a chaser that follows Ana is standing
- **THEN** he loses no life during the first second

### Requirement: Dying
A player who loses their last life SHALL be dead. Their body stays where they died, and everything they have stays theirs: items, coins, weapons, gear and powers. Nobody can take any of it, except for their hearts, which lie at the body for anyone to pick up. They can't do anything in the world, enemies ignore them, and they see the view of a living teammate. Everyone sees for 3 seconds who died. A solo player with a heart is brought back instead (see "A heart when playing alone").

#### Scenario: Dying with the key
- **WHEN** Ben dies while he carries the Cellar key and 2 movement speed buffs
- **THEN** nothing lies at his body, and he still has the key and the buffs when he is brought back

#### Scenario: Dying with a heart
- **WHEN** Ben dies with 2 hearts, 80 coins and the laser bot, and Ana walks to his body
- **THEN** she picks up both hearts and nothing else, and one of them brings him back with his coins and the laser bot

#### Scenario: Watching
- **WHEN** Ben is dead and Ana goes to another room
- **THEN** Ben sees that room

#### Scenario: Leaving and joining again
- **WHEN** a dead player leaves the group and joins it again
- **THEN** they are still dead, and a teammate can bring them back at their body

### Requirement: Bringing back a dead teammate
A living player who carries a heart and whose centre comes within 30 units of a dead teammate's body SHALL bring them back there with 2 lives (a Warrior with 4), and safe for 2 seconds. That uses up one heart, which stays gone until the adventure starts again. The number of times a player can be brought back is not limited.

#### Scenario: With a heart
- **WHEN** Ana carries 2 hearts and walks onto Ben's body
- **THEN** Ben stands there with 2 lives and can play, and Ana has 1 heart

#### Scenario: Without a heart
- **WHEN** Ana walks onto Ben's body without a heart
- **THEN** Ben stays dead, and she sees that she needs a heart

#### Scenario: Two bodies, one heart
- **WHEN** Ana carries 1 heart and comes within 30 units of two bodies at once
- **THEN** exactly one of the two is brought back

### Requirement: Losing the adventure
When no player is alive, the adventure SHALL be lost; one who lost the connection alive counts for 2 more minutes of play (5 after a restore). Everyone sees "Adventure lost" with the time played. From half a second later the group can continue from a checkpoint (see `adventure-checkpoints`) or start again, and players can leave. A player who joins meanwhile sees this screen too. Until it is started again, a player can be respawned by command, and it goes on (see `respawn-command`).

#### Scenario: Solo
- **WHEN** a solo player loses their last life and carries no heart
- **THEN** they see "Adventure lost"

#### Scenario: Last one alive leaves
- **WHEN** Ben is dead and Ana, the only one alive, leaves the group
- **THEN** Ben sees "Adventure lost" and can start again, or continue if there is a checkpoint

#### Scenario: Last one alive reloads
- **WHEN** Ben is dead and Ana, the only one alive, reloads and joins again after 20 seconds
- **THEN** the adventure wasn't lost, and both go on

#### Scenario: Last one alive stays away
- **WHEN** Ben is dead and Ana, the only one alive, loses the connection and doesn't come back for 2 minutes
- **THEN** Ben sees "Adventure lost"

#### Scenario: The living one returns
- **WHEN** the adventure was lost because Ana, the only one alive, had left, and Ana joins again before anyone starts it again
- **THEN** it goes on, and "Adventure lost" is gone

#### Scenario: At the exit
- **WHEN** the last living player dies in the same moment as they reach the exit
- **THEN** the adventure is lost

#### Scenario: Rescued by command
- **WHEN** the adventure is lost, and a player is respawned before anyone starts it again
- **THEN** it goes on, and "Adventure lost" is gone

### Requirement: Doors that open when a room is cleared
A door can be made to open when every enemy in its room is defeated. It SHALL then open at once for everyone and stay open. No key opens it. On Hard it is open from the start, unless it is in an arena (see `adventure-difficulty`). A living player within 20 units of touching it while it is closed sees how many enemies are left.

#### Scenario: Last enemy
- **WHEN** the last of 4 enemies in the room is defeated
- **THEN** the door is gone for the whole group

#### Scenario: Still closed
- **WHEN** on Easy or Medium a player stands at the door while 2 enemies are left in the room
- **THEN** they see that 2 enemies are left

#### Scenario: Hard
- **WHEN** an adventure on Hard starts
- **THEN** the door is open although 4 enemies are in the room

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

### Requirement: Full number of lives
Each player of an adventure SHALL have a full number of lives: 2 when they begin it, and 1 more with every extra life they receive, from a boss, a power-up, a skill point or as a gift, also while lives are missing. Losing lives, dying and being brought back leave it unchanged. It is 2 again when the adventure starts again or the player joins again. The lives on the screen show how many they have and how many are missing.

#### Scenario: A boss's life
- **WHEN** a player with 1 of 2 lives gets the life for a defeated boss
- **THEN** they have 2 of 3 lives

#### Scenario: Losing lives
- **WHEN** a player with 4 of 4 lives is hit twice
- **THEN** they have 2 of 4 lives, and see 2 full and 2 empty hearts

#### Scenario: Many lives
- **WHEN** a player has 2 of 7 lives
- **THEN** the screen shows both numbers, without covering the room's name or a button, on a desktop or a phone

#### Scenario: Brought back
- **WHEN** a player whose full number is 5 dies and is brought back
- **THEN** they have 2 of 5 lives

#### Scenario: Playing again
- **WHEN** a player whose full number was 6 starts the adventure again
- **THEN** they have 2 of 2 lives

### Requirement: A heart when playing alone
When a solo player who carries a heart loses their last life, they SHALL stand up again where they are, with 1 life and safe for 2 seconds. That uses up one heart, which stays gone until the adventure starts again. They keep everything else they carry, and enemies and bosses go on as they were. Their full number of lives stays the same. They see for 3 seconds that a heart brought them back. In a group a heart never does this.

#### Scenario: Last life
- **WHEN** a solo player with 1 of 3 lives, 2 hearts and the Laser key is hit
- **THEN** they stand at the same place with 1 of 3 lives, 1 heart and the key, and see that a heart brought them back

#### Scenario: Safe for a moment
- **WHEN** a shot touches them 1 second later, and another one 3 seconds later
- **THEN** the first one does nothing, and the second one costs their life

#### Scenario: In a boss fight
- **WHEN** it happens in an arena in which the boss has 400 of 1000 health
- **THEN** the fight goes on with the boss at 400, and the arena stays closed

#### Scenario: Not the last life
- **WHEN** a solo player with 2 lives and a heart is hit
- **THEN** they have 1 life and still the heart

#### Scenario: Last one alive in a group
- **WHEN** the only living player of a group carries a heart and loses their last life
- **THEN** the adventure is lost

### Requirement: Snowball
A snowball SHALL roll at players at 150 units per second and hurt like a chaser. When a weapon or a turret defeats it, two small ones appear at its sides, that run at 200 units per second, take 1 hit, and can't hurt anyone for their first half second. One that touches a player is gone without splitting. Small ones count for the room being cleared, and are gone when nobody is left in it.

#### Scenario: Splitting
- **WHEN** a bullet defeats a snowball
- **THEN** two small ones are there, 40 units apart, and come at the nearest player

#### Scenario: From close up
- **WHEN** a player shoots one 30 units away and walks back at once
- **THEN** the small ones don't hurt them in the first half second

#### Scenario: Touching
- **WHEN** a snowball touches a player
- **THEN** they lose a life, and no small ones appear

#### Scenario: Fight room
- **WHEN** the last snowball of a wave is defeated
- **THEN** the next wave comes only when its small ones are defeated too

### Requirement: Ice guard
An ice guard SHALL walk at players at 90 units per second behind a shield that covers 60 degrees to both sides of where it looks. It turns towards the nearest player it sees, by at most 45 degrees per second. Bullets of every gun, cannon and turret and the laser bot's laser that come from there are stopped, and do nothing. From elsewhere it takes hits as others do. Touching it costs a life.

#### Scenario: From the front
- **WHEN** a bullet with 30 extra damage hits its shield
- **THEN** the guard loses no health, and the bullet is gone

#### Scenario: From behind
- **WHEN** the same bullet hits it from behind
- **THEN** it is defeated

#### Scenario: Running round it
- **WHEN** a player without buffs runs round it at a distance of 120 units, in deep snow
- **THEN** they get behind its shield within 5 seconds

#### Scenario: Two players
- **WHEN** Ana stands in front of it and Ben behind it
- **THEN** Ben's bullets hurt it

### Requirement: A guard without its shield
A blast wave SHALL reach an ice guard from every side. One that survives it is pushed as others are, and its shield is down for 1.5 seconds, so that it can be hit from everywhere. Players can see whether the shield is up.

#### Scenario: Blast wave
- **WHEN** a blast wave reaches a guard with 2 health from the front
- **THEN** it has 1 health left, and bullets from the front hurt it for 1.5 seconds

#### Scenario: Shield up again
- **WHEN** 2 seconds have passed
- **THEN** bullets from the front are stopped again

### Requirement: Frost mage
A frost mage SHALL keep walking towards players at 72 units per second until one that it sees is within 350 units. Every 4 seconds it marks a circle with a radius of 90 where the nearest player within 500 units that it sees stands. 1 second later everyone whose centre is in it is hurt once, and deep snow lies there for 6 seconds. The circle stays where it was marked, also when the mage is defeated. Walls don't stop it.

#### Scenario: Stepping out
- **WHEN** a player leaves the circle before the second is over
- **THEN** they aren't hurt

#### Scenario: Snow left behind
- **WHEN** a player walks through the same place 3 seconds later
- **THEN** they walk as slowly as in deep snow

#### Scenario: Without a mage
- **WHEN** the mage is defeated half a second after marking
- **THEN** the circle still hurts whoever is in it

#### Scenario: Behind a wall
- **WHEN** a player has been behind a wall for 5 seconds, out of the mage's sight
- **THEN** it marks no circle for them

### Requirement: Frost closes holes
Where a circle is marked, all holes within 130 units of its centre SHALL be whole at once, and no plate there breaks until the circle has struck. So nobody is caught between a circle and a hole.

#### Scenario: Among holes
- **WHEN** a circle is marked under a player with holes on all sides
- **THEN** they can walk out of it in every direction

### Requirement: New enemies in groups
The server alone SHALL decide when a mage marks a circle, who is hurt by it, and when small snowballs appear. On a slow connection players still have at least 0.8 seconds to see a circle, and a bullet that a shield stops disappears at the shield at once.

#### Scenario: Slow connection
- **WHEN** a mage marks a circle under a player whose round trip to the server takes 200 ms
- **THEN** they see it for at least 0.8 seconds before it strikes

### Requirement: Enemies of the volcano
Fire hounds, fire spitters and magma golems SHALL take as much damage as their `hits` say before they fall, up to 1000, so that a late player needs several shots for each. One that has lost some shows a small health bar. They notice players, stay in their room, touch, are pushed and slowed like other enemies, and are put back with the health they have left.

#### Scenario: Several shots
- **WHEN** a player whose shots do 40 damage shoots a fire hound with 120 hits
- **THEN** it falls with the third shot, and showed a health bar after the first

#### Scenario: Coming back
- **WHEN** a player hurts a golem, leaves the room and returns
- **THEN** the golem is at its place with the health it had left

#### Scenario: Weak player
- **WHEN** a player whose shots do 1 damage shoots it once
- **THEN** it has 1 less

### Requirement: Fire hound
A fire hound SHALL run at players with 260 units per second, faster than a player without buffs. One that wakes takes the others within 300 along, as runners do.

#### Scenario: Pack
- **WHEN** one of four fire hounds that stand together notices a player
- **THEN** all four run at them

### Requirement: Fire spitter
A fire spitter SHALL walk at players until it sees one within 400, and then stays there. Every 2.5 seconds it swells for half a second and spits 5 fireballs in a fan towards the nearest player it sees within 600. They fly as fast as a shooter's shots, and hit in the same way. Walls stop them.

#### Scenario: Fan
- **WHEN** a player stands 300 units from a fire spitter in the open
- **THEN** it stays where it is, and 5 fireballs fly towards them every 2.5 seconds

#### Scenario: Behind a wall
- **WHEN** a wall is between them
- **THEN** it comes closer and doesn't spit

#### Scenario: Turned round
- **WHEN** a player's blast wave reaches the fireballs
- **THEN** they fly back, as other shots do

### Requirement: Magma golem
A magma golem SHALL walk at players with 80 units per second. Where a weapon or turret defeats one, lava lies in a circle of radius 90 for 6 seconds.

#### Scenario: Defeated
- **WHEN** a golem is defeated 50 units from a player
- **THEN** they stand on lava and heat up, but aren't hurt at once

#### Scenario: Touched
- **WHEN** a golem touches a player and disappears
- **THEN** it leaves no lava
