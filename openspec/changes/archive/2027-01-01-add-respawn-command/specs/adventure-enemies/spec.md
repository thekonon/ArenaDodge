# Spec Delta

## MODIFIED Requirements

### Requirement: Losing the adventure
When no player is alive, the adventure SHALL be lost. Everyone sees "Adventure lost" with the time played. From half a second later, Space, Enter or a tap starts it again from the beginning for the whole group, and players can leave. A player who joins meanwhile sees this screen too. Until it is started again, a player can be respawned by command, and it goes on (see `respawn-command`).

#### Scenario: Solo
- **WHEN** a solo player loses their last life and carries no heart
- **THEN** they see "Adventure lost"

#### Scenario: Last one alive leaves
- **WHEN** Ben is dead and Ana, the only one alive, leaves the group
- **THEN** Ben sees "Adventure lost" and can start again

#### Scenario: At the exit
- **WHEN** the last living player dies in the same moment as they reach the exit
- **THEN** the adventure is lost

#### Scenario: Rescued by command
- **WHEN** the adventure is lost, and a player is respawned before anyone starts it again
- **THEN** it goes on, and "Adventure lost" is gone
