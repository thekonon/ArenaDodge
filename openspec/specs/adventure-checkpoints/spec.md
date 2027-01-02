# adventure-checkpoints Specification

## Purpose

Defines the checkpoints of an adventure: when a group reaches one, what happens when they continue from it after everyone has died, and how often they can.

## Requirements

### Requirement: A checkpoint after each arena
Defeating the boss of an arena SHALL be a checkpoint for everyone in the adventure, wherever they are, also for those who are dead or join later. They see "Checkpoint reached" for 3 seconds. The last one counts. The plain boss and fight rooms are none.

#### Scenario: First boss
- **WHEN** Ana defeats the laser boss while Ben is in the Grasslands
- **THEN** both see "Checkpoint reached"

#### Scenario: Two bosses
- **WHEN** a group has defeated the laser boss and then the wave boss, and everyone dies
- **THEN** they continue from the wave boss's checkpoint

#### Scenario: Plain boss
- **WHEN** a player defeats the plain boss in the Old Orchard and no other boss
- **THEN** there is no checkpoint

### Requirement: Continuing
While the adventure is lost, there is a checkpoint and the group may still continue, one press SHALL bring everyone in it back to life at the checkpoint with 2 lives (a Warrior with 4), safe as after a teleport. The adventure's time goes on from when it was lost. Whoever had more lives at most can get them back in a shop.

#### Scenario: Solo
- **WHEN** a solo player who has defeated the laser boss dies in the Blast kingdom and continues
- **THEN** they are at the crossroads with 2 lives

#### Scenario: Group
- **WHEN** Ana and Ben are dead and Ana continues
- **THEN** both are at the crossroads with 2 lives

#### Scenario: More lives before
- **WHEN** a player who had 5 lives at most continues and visits a shop
- **THEN** they have 2 lives, and the shop says that 3 are missing and sells them one by one

#### Scenario: Time
- **WHEN** the adventure was lost at 12:30, and someone continues a minute later
- **THEN** its time goes on from 12:30

### Requirement: What players keep
After continuing, every player SHALL have the buffs, powers, weapons, keys, other items and coins they had when they died last; only hearts are gone if somebody else has picked them up since. A heart that lay at the body of someone who has left the group stays on the ground.

#### Scenario: Everything back
- **WHEN** a player dies with the Laser key, the laser bot, 4 damage power-ups and 120 coins, and continues
- **THEN** they have all of it, and nothing lies where they died

#### Scenario: Taken by a teammate
- **WHEN** Ben dies with the Laser key and a heart, Ana picks up the heart and dies too before she reaches him, and they continue
- **THEN** Ana has the heart, and Ben has the key but no heart

#### Scenario: Left the group
- **WHEN** Ben dies with a heart and leaves, then Ana dies and continues
- **THEN** the heart still lies where Ben died, and she can fetch it

### Requirement: What stays and what starts over
After continuing, defeated enemies and bosses, won fights, opened doors, taken items, placed turrets and the explored map SHALL be as they were. Arena bosses that were not defeated have their full health, fight rooms that were not won begin with wave 1, and enemies go back to their places. Shots, lasers, rings and everything a boss brought are gone.

#### Scenario: The boss again
- **WHEN** everyone dies while the main boss has 400 of 20000 health, and they continue and go back
- **THEN** it has 20000 health, and its first attack comes 2 seconds after they arrive

#### Scenario: Won fight
- **WHEN** the Guard Room was won before everyone died
- **THEN** its teleports are open after continuing

#### Scenario: Lost fight
- **WHEN** a player dies in the second wave of the Furnace, continues and goes back
- **THEN** the fight begins with wave 1

### Requirement: How often
A group SHALL be able to continue without limit on Easy, 3 times on Medium and once on Hard in one adventure, all its players together. Starting over gives all of them back. Being respawned by command uses none.

#### Scenario: Medium
- **WHEN** a group on Medium has continued 3 times and everyone dies again
- **THEN** they can only start over

#### Scenario: Hard
- **WHEN** a solo player on Hard dies for the first time after defeating a boss
- **THEN** they can continue, and after that not again

#### Scenario: By command
- **WHEN** on Hard the adventure is lost and a player is respawned by command, and later it is lost again
- **THEN** they can still continue once

### Requirement: Choosing on the lost screen
When the group can continue, the lost screen SHALL offer "Continue" and "Start over", and say in which room the checkpoint was reached and, on Medium and Hard, how often they can still continue. Space, Enter or a tap on the button continues; R or its button starts over; a tap elsewhere does nothing. Both work from half a second after the loss. When they can't, the screen is as before, and says so if all continues are used up.

#### Scenario: Keyboard
- **WHEN** a player on Medium who has defeated the laser boss dies and presses Space a second later
- **THEN** they continue, and were told "Observatory" and that 3 are left

#### Scenario: Starting over
- **WHEN** they press R instead
- **THEN** the adventure starts from the beginning for the whole group

#### Scenario: Still shooting
- **WHEN** a player holds Space while they die
- **THEN** nothing is chosen for the first half second

#### Scenario: No checkpoint
- **WHEN** a player dies before any boss is defeated
- **THEN** Space starts again, as before, and "Continue" isn't there

#### Scenario: On a phone
- **WHEN** the screen is open on a phone held sideways
- **THEN** "Continue", "Start over" and "Leave" can all be read and tapped, and none covers another

### Requirement: Continuing in groups
Any member SHALL be able to choose, alive or not before, and the first choice counts for everyone. The server alone decides it. Nobody's screen shows a player gliding from where they died to the checkpoint.

#### Scenario: Both at once
- **WHEN** Ana continues and Ben starts over within the same moment
- **THEN** exactly one of the two happens, for both of them, and at most one continue is used

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms continues
- **THEN** they are at the checkpoint a moment later, and not moved back

### Requirement: Checkpoints reached by arriving
A room without an arena's boss SHALL be able to have a checkpoint too: the teleport its designer marked. The first time a living player arrives on it, it is the last checkpoint for everyone in the adventure, as after a boss, and they see "Checkpoint reached". Arriving there again changes nothing, and arriving by command counts like a teleport. Players who continue begin on that teleport.

#### Scenario: Half-way
- **WHEN** Ana arrives in the fourth level of the fortress for the first time, and everyone dies later
- **THEN** they continue there, and see "Checkpoint reached" when she arrived

#### Scenario: After a boss
- **WHEN** players reach the Workshop, go back and defeat the last kingdom boss, and then die
- **THEN** they continue from that boss's checkpoint

#### Scenario: Coming back
- **WHEN** players defeat a boss after reaching the fourth level, and walk through that level again
- **THEN** the boss's checkpoint is still the last one

#### Scenario: The main boss again
- **WHEN** everyone dies at the main boss, and they continue after having reached the Workshop last
- **THEN** they are in the Workshop with 2 lives
