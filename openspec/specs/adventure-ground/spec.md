# adventure-ground Specification

## Purpose

Defines the ground of an adventure's rooms that changes how players walk: deep snow, sliding ice and breaking ice.

## Requirements

### Requirement: Who feels the ground
A player SHALL be on the ground that their centre is on. It only changes how living players walk. Enemies, bosses, shots, bullets, rings and lasers cross every kind, holes too, as if it weren't there. Where no ground is drawn, players walk as always.

#### Scenario: Chased through snow
- **WHEN** a runner follows a player into deep snow
- **THEN** the player is slower, and the runner as fast as before

#### Scenario: Shooting across a hole
- **WHEN** a player shoots at a chaser behind a hole
- **THEN** the bullet hits it, and the chaser comes straight across

### Requirement: Deep snow
On deep snow a player SHALL walk at 60% of the speed they have elsewhere, with all their buffs. It begins and ends at once at its edge.

#### Scenario: No buffs
- **WHEN** a player without buffs walks through snow for 1 second
- **THEN** they move 144 units

#### Scenario: With buffs
- **WHEN** a player with 5 movement speed buffs does the same
- **THEN** they move 216 units

#### Scenario: Out of it
- **WHEN** they leave the snow
- **THEN** they have their full speed at once

### Requirement: Sliding ice
On sliding ice a player SHALL change their speed and direction by at most 400 units per second each second, towards where they steer, up to their walking speed. Without steering they slow down just as much until they stand. They come onto it with the speed they had, and off it they walk as always at once. A wall stops only the part of the movement that goes into it.

#### Scenario: Letting go
- **WHEN** a player without buffs walks over ice at full speed and lets go
- **THEN** they glide on for about 72 units and stand still after 0.6 seconds

#### Scenario: Turning round
- **WHEN** they steer the other way instead
- **THEN** it takes 1.2 seconds until they move back at full speed

#### Scenario: Along a wall
- **WHEN** they glide into a wall at an angle
- **THEN** they glide on along it, and are never inside it

#### Scenario: Off the ice
- **WHEN** they glide off the ice without steering
- **THEN** they stand still at once

#### Scenario: Menu open
- **WHEN** a player in a group opens the menu while gliding
- **THEN** they glide to a stop

### Requirement: Nothing carries a glide along
A player who arrives through a teleport, is moved by command, dies, is brought back or continues from a checkpoint SHALL stand still at first, also on ice.

#### Scenario: Teleport
- **WHEN** a player glides onto a teleport whose destination lies on ice
- **THEN** they stand still there until they steer

### Requirement: Breaking ice
Breaking ice SHALL consist of plates of 80 by 80 units. A plate cracks as soon as a living player touches it. It becomes a hole 1 second later, or as soon after that as no player touches it, dead or alive. 5 seconds after that it is whole again. Each plate does so on its own, also when nobody is near.

#### Scenario: Walking across
- **WHEN** a player walks over a row of 4 plates without stopping
- **THEN** each becomes a hole behind them, and is whole again 5 seconds later

#### Scenario: Standing still
- **WHEN** a player stays on a cracked plate for 10 seconds
- **THEN** it stays cracked, and becomes a hole when they step off

#### Scenario: Enemy
- **WHEN** a chaser runs across a whole plate
- **THEN** it stays whole

#### Scenario: A body
- **WHEN** a player died on a plate
- **THEN** it doesn't become a hole while the body lies there

### Requirement: Holes block the way
A hole SHALL stop players like a wall. Nobody falls in. If a player gets into one in any other way, such as by a command, it is whole at once. Bullets, items and everything else aren't stopped; what lies on a hole can be picked up as usual.

#### Scenario: In front of a hole
- **WHEN** a player walks against a hole
- **THEN** they stop at its edge, and can walk along it

#### Scenario: Shut in
- **WHEN** a player stands on the last whole plate with holes all around
- **THEN** after at most 5 seconds they can walk on

#### Scenario: Sent there
- **WHEN** the host moves Ben to Ana, and where he arrives is half over a hole
- **THEN** the plate is whole at once, and Ben can walk

### Requirement: Seeing the ground
Players SHALL be able to tell snow, sliding ice, breaking ice, a cracked plate and a hole from each other and from the usual floor, also without colours, in every theme. A cracked plate shows how soon it breaks. Everything else that matters in a fight stands out clearly on all of them. The map shows the ground of explored parts.

#### Scenario: Side by side
- **WHEN** a screenshot shows all five next to each other in grey
- **THEN** each looks different

#### Scenario: Marks
- **WHEN** a sentry's strip, a ring, shots, coins and items are on snow and on ice
- **THEN** all of them can be seen clearly

### Requirement: Ground in groups
In a group your own walking, gliding and the plates you crack SHALL show on your screen as quickly as in solo. Teammates glide smoothly. The server's view of a plate wins.

#### Scenario: Sliding on a slow connection
- **WHEN** a player whose round trip to the server takes 200 ms glides and turns on ice for 10 seconds without touching anything
- **THEN** their character is never moved by more than 2 units by an update

#### Scenario: Same plate
- **WHEN** Ana and Ben step onto the same plate at once
- **THEN** it cracks and breaks once, at the same time for both

### Requirement: Ground that appears
Ground can be made to appear when the boss of its room has half its health. It SHALL then be there at once for everyone, with all plates whole, and replace the ground it covers. It stays when the boss is defeated, and is gone when the fight starts over. Snow that a circle left lies on top of it.

#### Scenario: Half
- **WHEN** a boss falls to half its health, and `thin-ice` of its room waits for that
- **THEN** the plates are there, and crack under players

#### Scenario: Over snow
- **WHEN** it covers a part of a field of snow
- **THEN** players walk on ice there, and in snow on the rest

#### Scenario: The fight starts over
- **WHEN** everyone dies afterwards, the group continues and comes back
- **THEN** the floor is as it was at first
