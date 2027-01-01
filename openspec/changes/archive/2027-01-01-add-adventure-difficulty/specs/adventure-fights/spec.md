# Spec Delta

## MODIFIED Requirements

### Requirement: Fight rooms
A room whose enemies come in waves is a fight room. While a living player is in it and its last wave isn't defeated, its teleports SHALL NOT take anyone to another room, and look closed. A player next to one sees that all waves must be defeated first. Teleports from other rooms still lead in. Once it is won, all work until the adventure starts again. On Hard they always work (see `adventure-difficulty`). Leaving from the menu, or by the host's `teleport-command`, is always possible.

#### Scenario: Trying to flee
- **WHEN** on Easy or Medium a player in a fight room walks away from the teleport they came through and returns to it during the first wave
- **THEN** they stay in the room, and see that all waves have to be defeated first

#### Scenario: A teammate comes to help
- **WHEN** Ana fights in the room, and Ben walks onto a teleport that leads there
- **THEN** he arrives in it, and on Easy or Medium can't leave it either

#### Scenario: Won
- **WHEN** the last enemy of the last wave is defeated and a player walks onto a teleport
- **THEN** it takes them out

#### Scenario: Coming back
- **WHEN** a player returns to the room 5 minutes after it was won
- **THEN** no enemies come, and the teleports work

#### Scenario: Leaving on Hard
- **WHEN** the only player in a fight room on Hard walks out during the second wave, and comes back
- **THEN** the fight has started over with the first wave

### Requirement: Cleared door in a fight room
A door that opens when its room is cleared SHALL open in a fight room when the last wave is defeated, not between waves; on Hard it is open from the start. A player next to it sees how many enemies are left, with those of waves that haven't come yet.

#### Scenario: Between two waves
- **WHEN** on Easy or Medium the first of 2 waves is defeated and the second has 8 enemies
- **THEN** the door stays closed, and a player next to it sees that 8 enemies are left
