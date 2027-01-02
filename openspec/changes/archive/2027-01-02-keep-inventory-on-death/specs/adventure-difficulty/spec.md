# Spec Delta

## MODIFIED Requirements

### Requirement: The three difficulties
The difficulties SHALL differ only in this. Easy: an arena's boss regains no health, and laser bots fire more often (see `adventure-weapons`). Medium: it does, it is faster, attacks more, brings a crowd and leaves fewer power-ups, the last two bosses have more health, and coins are halved (see `adventure-bosses`, `adventure-shop`). Hard: as Medium with still stronger bosses, but rooms needn't be cleared. On all three a group can continue as often as it likes (see `adventure-checkpoints`).

#### Scenario: Easy
- **WHEN** a player on Easy defeats a chaser that takes 2 hits, and then leaves the first arena's boss, which has lost 100 health, alone for 10 seconds
- **THEN** the chaser left 10 coins, and the boss has regained nothing

#### Scenario: Medium
- **WHEN** a player does the same on Medium
- **THEN** the chaser left 5 coins, and the boss has regained 10 health (see `adventure-bosses`)

#### Scenario: Fights on Medium
- **WHEN** a player on Easy or Medium is in a fight room that isn't won
- **THEN** its teleports are closed

#### Scenario: Told in the lobby
- **WHEN** a player selects Medium or Hard in the lobby
- **THEN** the line below says that bosses are stronger there, and all of it can be read on a phone
