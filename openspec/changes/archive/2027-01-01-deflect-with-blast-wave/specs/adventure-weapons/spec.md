## ADDED Requirements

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

## MODIFIED Requirements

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
