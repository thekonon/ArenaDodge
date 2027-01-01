# adventure-fights Specification

## Purpose

Defines the fight rooms of an adventure: rooms that close behind the players and open again once every wave of enemies in them is defeated.

## Requirements

### Requirement: Fight rooms
A room whose enemies come in waves is a fight room. From the moment a living player is in it until its last wave is defeated, its teleports SHALL NOT take anyone to another room, and they look closed. A player next to one sees that all waves have to be defeated first. Teleports from other rooms still lead in. Once it is won, all of them work for everyone until the adventure starts again. Leaving from the menu is always possible, and so is being taken out by the host (see `teleport-command`).

#### Scenario: Trying to flee
- **WHEN** a player in a fight room walks away from the teleport they came through and returns to it during the first wave
- **THEN** they stay in the room, and see that all waves have to be defeated first

#### Scenario: A teammate comes to help
- **WHEN** Ana fights in the room, and Ben walks onto a teleport that leads there
- **THEN** he arrives in it, and can't leave it either

#### Scenario: Won
- **WHEN** the last enemy of the last wave is defeated and a player walks onto a teleport
- **THEN** it takes them out

#### Scenario: Coming back
- **WHEN** a player returns to the room 5 minutes after it was won
- **THEN** no enemies come, and the teleports work

### Requirement: Waves of a fight
The first wave SHALL come as soon as a living player is in the room, and each later one when the wave before it is defeated. A mark shows the place of each of its enemies for 1 second, then they stand there, awake, wherever the players are. An enemy that disappears by touching a player or turret counts as defeated.

#### Scenario: First wave
- **WHEN** a player arrives in a fight room whose first wave has 6 enemies
- **THEN** 6 marks appear, and 1 second later 6 enemies that go for the player

#### Scenario: One enemy left
- **WHEN** one enemy of the first wave is still alive after a minute
- **THEN** no enemy of the second wave is there or marked

#### Scenario: Next wave
- **WHEN** that enemy is defeated
- **THEN** the second wave is marked at once, and there 1 second later

### Requirement: Progress of a fight
While a fight goes on, everyone who sees the room SHALL see at the top of the screen which wave it is, how many there are, and how many enemies of it are left. It covers neither the room's name, the time, the lives, the coins nor any button, on a desktop or a phone. When the fight is won, they see that for 3 seconds.

#### Scenario: Second wave
- **WHEN** 5 enemies of the second of 3 waves are left
- **THEN** the players in the room see "Wave 2 of 3" and "5 left"

#### Scenario: Another room
- **WHEN** Ben is in the hall while Ana fights
- **THEN** Ben sees no such line

### Requirement: A fight starts over
When no living player is left in a fight room that isn't won, and someone in the adventure is still alive, its enemies SHALL be gone, and the fight begins again with the first wave when a living player enters. Coins and items on its ground stay.

#### Scenario: Second try
- **WHEN** Ana dies during the third wave, and Ben enters the room a minute later
- **THEN** the first wave comes, and Ana's body and her coins are where she died

#### Scenario: Solo
- **WHEN** a solo player dies in a fight room
- **THEN** the adventure is lost, as everywhere else

### Requirement: Cleared door in a fight room
A door that opens when its room is cleared SHALL open in a fight room when the last wave is defeated, not between waves. A player next to it sees how many enemies are left, with those of waves that haven't come yet.

#### Scenario: Between two waves
- **WHEN** the first of 2 waves is defeated and the second has 8 enemies
- **THEN** the door stays closed, and a player next to it sees that 8 enemies are left
