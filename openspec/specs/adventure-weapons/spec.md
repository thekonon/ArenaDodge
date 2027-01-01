# adventure-weapons Specification

## Purpose

Defines the three weapons of an adventure that exist only once, the laser bot, the blast wave and the ring cannon: who has them, what each one does to enemies and bosses, and how players see them.

## Requirements

### Requirement: Weapons that exist once
The laser bot, the blast wave and the ring cannon SHALL be picked up like items: the first living player there gets it, and it works for them from then on. A player can have all three. When its owner dies, the weapon lies where they were, for anyone to take; an owner who leaves the group or loses the connection keeps it. A player who already has one doesn't pick up a second of its kind. When the adventure starts again, all three are back at their first places.

#### Scenario: First one there
- **WHEN** Ana walks into an open cell and takes the laser bot, and Ben walks in after her
- **THEN** only Ana has the bot, and the cell is empty for Ben

#### Scenario: All three
- **WHEN** a solo player has taken all three weapons
- **THEN** all three work at the same time

#### Scenario: The owner dies
- **WHEN** Ana dies with the blast wave, and Ben walks to her body
- **THEN** Ben has the blast wave, and Ana doesn't have it when she is brought back

#### Scenario: The owner leaves
- **WHEN** Ana leaves the group with the ring cannon and joins again
- **THEN** she still has it, and it lay nowhere for Ben to take

#### Scenario: A second one
- **WHEN** a player with a laser bot walks over another one that a teammate left
- **THEN** it stays on the ground

### Requirement: Laser bot
A laser bot SHALL fly around its owner, over walls and out of reach of everything. Every second on Easy, and every 3 seconds on Medium and Hard, it fires a laser at the enemy or boss nearest to its owner that is within 400 units of them with no wall in between. That deals 5 damage plus the extra damage of the owner's bullets, all to this one target. With nothing to shoot at it waits, and fires as soon as something is there. Its description names both times.

#### Scenario: Every 3 seconds
- **WHEN** a player on Medium or Hard with a bot and no damage bonuses stands still for 9 seconds, 200 units from a boss that they don't shoot at
- **THEN** the bot has fired 3 or 4 times, and each shot took 5 health

#### Scenario: Every second on Easy
- **WHEN** a player does the same on Easy
- **THEN** the bot has fired 9 or 10 times, and each shot took 5 health

#### Scenario: With bonuses
- **WHEN** the owner has the piercing power and 2 damage power-ups, and the bot hits a boss
- **THEN** the boss loses 8 health

#### Scenario: Nearest first
- **WHEN** a chaser with 4 health is 150 units away and a shooter 300 units
- **THEN** the chaser is defeated by the next shot, and the shooter isn't hit by it

#### Scenario: Behind a wall
- **WHEN** the only enemy within 400 units is behind a wall
- **THEN** the bot doesn't fire, and does so at once when the owner steps out and can see it

#### Scenario: Changing rooms
- **WHEN** the owner walks onto a teleport
- **THEN** the bot is with them in the next room

#### Scenario: Slow connection
- **WHEN** a player on Easy whose round trip to the server takes 200 ms fights with a bot for 10 seconds
- **THEN** their screen shows about as many of its shots as the server counts, none of them twice

### Requirement: Blast wave
A player with the blast wave SHALL send it out with key 2 or the touch button Blast. A ring grows from where they stand to 250 units within half a second. It deals exactly 1 damage to every enemy and boss it reaches, each only once, whatever bonuses the player has. Walls and closed doors protect what is behind them. Players and turrets aren't touched. Rings and shots of enemies are deflected. It is ready again 5 seconds later, and the player sees when.

#### Scenario: In a crowd
- **WHEN** 10 red chasers are within 200 units of a player with nothing in between, and they press 2
- **THEN** all 10 are defeated within half a second

#### Scenario: Strong enemy
- **WHEN** the ring reaches a chaser with 3 health
- **THEN** it has 2 left, and is pushed away

#### Scenario: Out of range
- **WHEN** an enemy is 400 units away and stands still
- **THEN** nothing happens to it

#### Scenario: Behind a wall
- **WHEN** a wall is between the player and an enemy 100 units away
- **THEN** nothing happens to it

#### Scenario: Too early
- **WHEN** they press 2 again 3 seconds later
- **THEN** nothing happens, and they see how long it still takes

#### Scenario: Without it
- **WHEN** a player who doesn't have the blast wave presses 2
- **THEN** nothing happens

### Requirement: Pushing enemies away
An enemy that survives the blast wave SHALL be pushed 120 units straight away from where the ring began, within a quarter of a second, and then go on as before. It stops early at a wall, a closed door or the edge of its room, and never ends up inside one. Bosses aren't pushed. A sentry that is pushed loses the laser it has marked. A swelling bomber goes on swelling and explodes where it was pushed to.

#### Scenario: Open floor
- **WHEN** the ring reaches a chaser with 2 health on open floor, 80 units from the player
- **THEN** a quarter of a second later it is 200 units from where the ring began, and then comes back

#### Scenario: Wall behind it
- **WHEN** a wall is 50 units behind the enemy
- **THEN** it stops at the wall, and can walk on from there

#### Scenario: A boss
- **WHEN** the ring reaches the charging beast during a charge
- **THEN** the beast loses 1 health, and its charge goes on

#### Scenario: A marked laser
- **WHEN** a sentry with 2 health has marked its laser and is pushed
- **THEN** the mark is gone, and nobody is hurt by it

#### Scenario: Any enemy, anywhere
- **WHEN** enemies are pushed 1000 times from random places in all rooms of the sample world
- **THEN** none of them is ever inside a wall or outside of its room

### Requirement: Ring cannon
While a player with the ring cannon shoots, it SHALL also fire 12 bullets, evenly in all directions, at the first shot and then every 2 seconds. The first of them flies along the aim. They are like the bullets of the player's gun: the same speed, 1 damage plus the same extra damage, and stopped by walls. Attack speed doesn't make the cannon faster. When the player doesn't shoot, it doesn't either.

#### Scenario: All around
- **WHEN** a player with the ring cannon stands between four red chasers, one on each side, and shoots to the right
- **THEN** the first ring defeats all four

#### Scenario: Holding fire
- **WHEN** they hold Space for 10 seconds
- **THEN** 5 or 6 rings have been fired, and as many bullets of the gun as without the cannon

#### Scenario: Tapping Space
- **WHEN** they press Space 5 times within 1 second
- **THEN** one ring is fired

#### Scenario: With bonuses
- **WHEN** the owner has heavy rounds, and one bullet of the ring hits a boss
- **THEN** it loses 4 health

### Requirement: Seeing the weapons
Everyone in the group SHALL see a player's bot, its laser, the blast wave and the ring cannon's bullets. The player's own wave looks different from a boss's, which hurts. On the ground, in the inventory and on the map each weapon has its own picture, and its description says what it does and which control it needs. On a touch screen the Blast button shows only while the player has the blast wave.

#### Scenario: A teammate's wave
- **WHEN** Ben sends out a blast wave next to Ana during the fight with the wave boss
- **THEN** she can tell his ring from the boss's by its colour

#### Scenario: On a phone
- **WHEN** a player on a phone takes the blast wave
- **THEN** a Blast button appears that covers no other button, and a tap on it sends the wave

#### Scenario: Description
- **WHEN** a player with a keyboard looks at the blast wave in the inventory
- **THEN** it says what it does, and that key 2 sends it out

### Requirement: Weapons in groups
In a group the blast wave, the pushing, the bot's laser and the ring cannon SHALL show on the player's own screen as quickly as in solo. The server decides what they hit.

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms presses 2 in front of a chaser
- **THEN** the ring starts at once on their screen, and the chaser doesn't jump back and forth when the server replies

### Requirement: Deflecting rings
Where a player's blast wave meets a ring of a boss, that part of the ring SHALL turn round and fly back to the boss. From then on the ring has a gap there, which hurts neither players nor turrets. The rest goes on. A part that is behind a wall, seen from where the player sent out their wave, isn't met. Where the wave meets a bomber's ring, that part is gone and nothing flies back. Each ring that the wave meets in its half second is deflected.

#### Scenario: In time
- **WHEN** a player in the open, 400 units from where a boss's ring began, sends out a blast wave while the ring is 150 units away from them
- **THEN** the ring passes without costing them a life

#### Scenario: A teammate behind
- **WHEN** Ben stands 100 units behind Ana, seen from the boss, as she deflects a ring
- **THEN** he loses no life either

#### Scenario: A teammate elsewhere
- **WHEN** Cy stands in the open on the other side of the boss, 400 units away from it, as Ana deflects the ring 400 units away from it
- **THEN** the ring costs Cy a life

#### Scenario: Too late
- **WHEN** the ring has touched the player before they press 2
- **THEN** they have lost a life

#### Scenario: Next to the boss
- **WHEN** a player 120 units from the boss sends out their wave at the moment when the ring sets off
- **THEN** the whole ring is deflected, and hurts nobody in the room

#### Scenario: Behind a wall
- **WHEN** a wall is between the player's wave and a part of the ring
- **THEN** that part goes on, and hurts whoever it reaches

#### Scenario: A bomber
- **WHEN** a bomber explodes 100 units from a player who sends out their wave at that moment
- **THEN** its ring doesn't hurt them, and nothing flies back

### Requirement: A thrown back ring
The part of a boss's ring that was thrown back SHALL fly to that boss at 400 units per second, wherever it walks, over walls and past everyone else. When it arrives, the boss loses 20 health, plus 4 for each point of extra damage of the player's bullets. Each ring does that once per player who deflected it, however large the part was. It is gone when the boss is defeated or nobody is left in the room.

#### Scenario: Without bonuses
- **WHEN** a player without extra damage deflects a ring of a boss with 1000 health, and nobody shoots
- **THEN** the boss has 980 health when the part arrives

#### Scenario: With bonuses
- **WHEN** a player whose bullets deal 10 extra damage does the same
- **THEN** the boss loses 60 health

#### Scenario: Two rings
- **WHEN** one blast wave meets both rings of a boss on Hard
- **THEN** both are thrown back, and the boss is hit twice

#### Scenario: The boss walks on
- **WHEN** the boss has walked behind a wall since it sent out the ring
- **THEN** the part still reaches it

#### Scenario: Last hit
- **WHEN** a boss with 15 health is hit by a ring that was thrown back
- **THEN** it is defeated, with everything that follows from that

### Requirement: Deflecting shots
A shot of a shooter or boss that a player's blast wave reaches SHALL turn round and fly back the way it came as a bullet of that player: with the speed of their gun, 1 damage plus their extra damage, and the same effect on enemies, bosses and walls. Walls between the player and the shot protect it. Lasers and charges aren't deflected.

#### Scenario: Back to the shooter
- **WHEN** a shooter with 1 health stands still and its shot is 100 units from a player who sends out their blast wave
- **THEN** the shot flies back, and defeats the shooter

#### Scenario: Three shots of a boss
- **WHEN** the plain boss's 3 shots are within 250 units of the player as the wave passes them
- **THEN** none of them hurts the player, and all 3 fly back

#### Scenario: A laser
- **WHEN** a player in a boss's marked strip sends out their blast wave
- **THEN** the laser still costs them a life

### Requirement: Seeing what was deflected
The gap in a ring SHALL be seen: the ring is drawn only where it hurts. What was thrown back has the colour of the player's own wave, and a deflected shot looks like the player's bullets, so that it is clear that neither hurts players. Everyone in the group sees both. The description of the blast wave says that it deflects rings and shots.

#### Scenario: Gap
- **WHEN** a player has deflected a part of a ring
- **THEN** the orange ring has a gap in front of them, and a blue arc flies to the boss

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms deflects a ring
- **THEN** the gap appears at once on their screen, and the ring doesn't come back when the server replies
