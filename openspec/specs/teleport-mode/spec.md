# teleport-mode Specification

## Purpose

Lets a group choose a run that moves to another random map each time they defeat a boss, instead of staying on one map from start to end.

## Requirements

### Requirement: Switching teleport mode
A group's shop after a run, and a new group's shop before its first run, SHALL show whether teleport mode is on or off, next to the map. Any member switches it with T, or a click or tap on it. Every member sees the change, and it clears every ready mark. It is off for a new group. It can't be switched while a run is paused or while the member's cannon layout or map popup is open.

#### Scenario: Switching on
- **WHEN** Ben presses T in the group shop while teleport mode is off and Ana is marked ready
- **THEN** both see "Teleport: on", and Ana is no longer ready

#### Scenario: Switching with a tap
- **WHEN** a member taps "Teleport: on" in the group shop
- **THEN** it becomes "Teleport: off"

#### Scenario: Not while paused
- **WHEN** a member presses T in the pause shop
- **THEN** nothing changes, and the setting is not shown there

#### Scenario: Not in solo
- **WHEN** a solo player presses T in the shop
- **THEN** nothing changes, and no teleport setting is shown

### Requirement: A defeated boss picks the next map
With teleport mode on, defeating a boss SHALL pick one of the maps other than the current one at random, each equally likely. With it off, or in solo, no map is picked and the run stays where it is.

#### Scenario: Always another map
- **WHEN** a group on Ruins defeats a boss with teleport mode on, over many runs
- **THEN** the picked map is Arena, Divide, Canyon or Fortress, each about equally often, and never Ruins

#### Scenario: Mode off
- **WHEN** a group defeats a boss with teleport mode off
- **THEN** the next wave starts on the same map

### Requirement: Teleport countdown
From the moment the boss is defeated until the next wave starts, 3 seconds later, every member SHALL see where the group is going and how many seconds are left, such as "Teleporting to Ruins in 3". The game goes on as usual meanwhile: enemies still attack, and pickups can still be collected. Pausing stops the countdown too.

#### Scenario: Message
- **WHEN** the boss is defeated and Ruins is picked
- **THEN** every member, including those who are out, sees "Teleporting to Ruins in 3", then 2, then 1

#### Scenario: Paused countdown
- **WHEN** a member pauses the run with 2 seconds left and the group resumes a minute later
- **THEN** 2 seconds are still left before the teleport

#### Scenario: Everyone hit during the countdown
- **WHEN** the last player still in the run is hit for good with 1 second left
- **THEN** the run ends as usual and no teleport happens

### Requirement: The teleport
When the wave after a defeated boss starts, the group SHALL be on the picked map: every player still in the run stands spread around its start point, and the new wave spawns there by that map's rules. Wave number, score, lives, shields, boosts, upgrades and everything players carry are unchanged. Players who are out stay out and watch the group on the new map.

#### Scenario: Next wave on the new map
- **WHEN** wave 5's boss is defeated on Divide and Canyon is picked
- **THEN** 3 seconds later wave 6 starts on Canyon with every player still in the run near its start point

#### Scenario: Carried items
- **WHEN** a player with 2 lives, a shield, 1 grenade and 1 turret not yet placed is teleported
- **THEN** they still have all of them

#### Scenario: Not on top of the group
- **WHEN** the new wave spawns after a teleport
- **THEN** no enemy appears within 200 units of a player

#### Scenario: Again after the next boss
- **WHEN** the group defeats wave 10's boss on Canyon
- **THEN** they are teleported again, to a map other than Canyon

### Requirement: What stays behind
A teleport SHALL leave behind everything on the old map: placed turrets, built walls, the pickup, enemies, and every bullet, shot, thrown grenade and blast. Turrets and walls left behind are not paid back.

#### Scenario: Placed items are lost
- **WHEN** a group with 2 placed turrets and 1 built wall teleports with 500 coins
- **THEN** none of them stand on the new map, nobody holds an extra turret, and the wallet still holds 500 coins

#### Scenario: Shots do not follow
- **WHEN** boss shots and bullets are in flight as the group teleports
- **THEN** none of them are on the new map

### Requirement: The group's chosen map stays
A teleport SHALL NOT change the map the group chose. The shop after the run shows the chosen map, and the next run starts on it.

#### Scenario: Next run
- **WHEN** a group that chose Divide ends its run on Fortress and starts another
- **THEN** the shop shows Divide, and the new run starts on Divide
