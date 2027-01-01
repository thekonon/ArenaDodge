## MODIFIED Requirements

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
