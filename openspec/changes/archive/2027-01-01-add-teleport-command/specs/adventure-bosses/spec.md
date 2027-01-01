## MODIFIED Requirements

### Requirement: No way out of an arena
A room with a laser boss, wave boss, charging beast or main boss is an arena. While its boss lives, teleports in it SHALL NOT take anyone to another room, and they look closed. A player next to one sees that the boss has to be defeated first. Teleports from other rooms still lead in. Once the boss is defeated, all of them work for everyone. Leaving from the menu is always possible, and so is being taken out by the host (see `teleport-command`).

#### Scenario: Trying to flee
- **WHEN** a player in an arena walks away from the teleport they came through and returns to it
- **THEN** they stay in the arena, and see that they have to defeat the boss first

#### Scenario: A teammate comes to help
- **WHEN** Ana fights in the arena, and Ben walks onto the teleport that leads there
- **THEN** he arrives in the arena, and can't leave it either

#### Scenario: Boss defeated
- **WHEN** the boss is defeated and a player walks onto the teleport
- **THEN** it takes them out
