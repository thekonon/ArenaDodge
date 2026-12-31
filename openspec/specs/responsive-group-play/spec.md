# responsive-group-play Specification

## Purpose

Makes a group run feel as direct as solo play over a network: your own character reacts at once, the server decides what counts, and teammates are shown smoothly a moment late.

## Requirements

### Requirement: Your own character reacts at once
During a group run, your own moving, aiming, shooting, throwing a grenade, firing the laser and placing a turret SHALL show on your screen as quickly as in solo, whatever the delay to the server. This holds for keyboard, mouse and touch. The same rules apply as on the server: walls block you, and speed, fire rate and upgrades are the same.

#### Scenario: Moving on a slow connection
- **WHEN** a player whose round trip to the server takes 200 ms presses D during a group run
- **THEN** their character starts moving right on their screen in the next frame

#### Scenario: Shooting on a slow connection
- **WHEN** the same player holds Space
- **THEN** bullets leave their character at once, along their current aim and at their usual fire rate

#### Scenario: Walking into a wall
- **WHEN** the same player walks into a wall
- **THEN** their character stops at the wall on their screen and does not jump back when the server's reply arrives

#### Scenario: Alone in the group
- **WHEN** a player on a steady connection runs around for a minute without being hit, and no teammate is in the run
- **THEN** their character is never moved by a correction

### Requirement: The server decides what counts
In a group run, the server alone SHALL decide hits on players, shields and lives lost or gained, who is out, collected pickups, score, coins, waves, teleports and the end of the run. A player's screen shows each of these only once the server has decided it, so nothing of this is ever shown and then taken back.

#### Scenario: Touched on your own screen
- **WHEN** an enemy touches a player on that player's screen, but not on the server
- **THEN** the player loses nothing, and no hit is shown

#### Scenario: Hit on the server
- **WHEN** the server decides that a player was hit on their last life
- **THEN** every member, that player included, sees them out, even if they had just dodged on their own screen

#### Scenario: Collecting a pickup
- **WHEN** two players reach a pickup at nearly the same time
- **THEN** both screens give it to the same player, and neither shows it collected by the other first

#### Scenario: Score
- **WHEN** a player's bullet removes an enemy on their screen
- **THEN** the score rises when the server has counted the hit, and never goes back down

### Requirement: Corrections are smooth
When the server's game differs from what your screen shows, your screen SHALL follow the server. Small differences in the position of your character and of enemies fade out within about a fifth of a second instead of jumping. A move of more than 100 units, such as a teleport, a revive or the start of a run, is shown at once.

#### Scenario: Small difference
- **WHEN** the server's reply puts a player's character 10 units from where their screen shows it
- **THEN** the character glides to the right place within about a fifth of a second, and the player keeps full control meanwhile

#### Scenario: Teleport
- **WHEN** the group is teleported to another map
- **THEN** the character and the view are at the new start point at once, without gliding across the map

#### Scenario: A shot that missed after all
- **WHEN** a player's bullet removes an enemy on their screen, but the server decides it survived
- **THEN** the enemy is shown again where the server has it

### Requirement: Teammates move smoothly
Teammates in a run SHALL be drawn moving smoothly between the positions the server sends, about a tenth of a second behind them. Their delay never affects your own character's response.

#### Scenario: Watching a teammate
- **WHEN** a teammate runs in a straight line during a run
- **THEN** they are seen moving evenly, not in steps

#### Scenario: Teammate far away
- **WHEN** a teammate's round trip to the server takes 300 ms and yours takes 30 ms
- **THEN** you see the teammate late, while your own character still reacts at once

### Requirement: Inputs are used in order
The server SHALL use each member's inputs in the order they were made, one per game tick, so no short key press or step is lost. While none has arrived, held keys stay held and single presses are not repeated. No member can move, shoot or act more often than the game's 60 ticks a second allow, however fast their browser sends.

#### Scenario: Uneven connection
- **WHEN** three inputs of a member arrive at the server together after a short stall
- **THEN** they are used on three ticks in a row, and the character ends where its player's screen shows it

#### Scenario: Sending too fast
- **WHEN** a modified browser sends 120 movement inputs in a second
- **THEN** its character moves no further than anyone else's

#### Scenario: One press, one grenade
- **WHEN** a player holding 2 grenades presses 1 once on an uneven connection
- **THEN** exactly one grenade is thrown

### Requirement: Late inputs do not pile up
Inputs waiting on the server SHALL not add lasting delay. When more than a tenth of a second of a member's inputs is waiting, or some have been waiting all through the last second, the server merges the oldest ones: the newest held keys count, and single presses are kept.

#### Scenario: After a stall
- **WHEN** a member's connection stalls for one second and all their inputs arrive at once
- **THEN** at most a tenth of a second of them is still waiting, and a grenade thrown during the stall is still thrown

#### Scenario: Back to normal
- **WHEN** the connection is steady again for two seconds
- **THEN** the member's inputs are used as soon after arriving as before the stall

### Requirement: Slow connections skip updates
A member whose browser is more than half a second behind the updates sent to it SHALL be sent at most one update a second until it has caught up, so what they see is never seconds old for long. Other members are not affected.

#### Scenario: One slow player
- **WHEN** Ben's connection can't carry the updates of a busy wave and Ana's can
- **THEN** Ben sees fewer updates but stays close to the current game, and Ana notices nothing

#### Scenario: Coming back to the tab
- **WHEN** a member hides the tab for a minute during a run and comes back
- **THEN** they see the current game within about a second, with no fast replay of what they missed

### Requirement: Lost contact stops the guessing
When no update has arrived for half a second during a run, the run on that player's screen SHALL stand still until the next one arrives, instead of going on by itself. If the connection is lost for good, the player returns to the lobby as before.

#### Scenario: Short dropout
- **WHEN** a player's network stops for two seconds during a run
- **THEN** their screen stands still after half a second, and then continues from the server's current game

#### Scenario: Not focused
- **WHEN** a player's window loses focus during a group run but stays visible
- **THEN** their character stands still, and they still see the run go on smoothly
