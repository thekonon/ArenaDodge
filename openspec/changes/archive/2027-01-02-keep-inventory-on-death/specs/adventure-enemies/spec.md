# Spec Delta

## MODIFIED Requirements

### Requirement: Losing the adventure
When no player is alive, the adventure SHALL be lost; one who lost the connection alive counts for 2 more minutes of play (5 after a restore). Everyone sees "Adventure lost" with the time played. From half a second later the group can continue with what everyone carries (see `adventure-checkpoints`) or start again, and players can leave. A player who joins meanwhile sees this screen too. Until it is started again, a player can be respawned by command, and it goes on (see `respawn-command`).

#### Scenario: Solo
- **WHEN** a solo player loses their last life and carries no heart
- **THEN** they see "Adventure lost"

#### Scenario: Last one alive leaves
- **WHEN** Ben is dead and Ana, the only one alive, leaves the group
- **THEN** Ben sees "Adventure lost" and can continue or start again

#### Scenario: Last one alive reloads
- **WHEN** Ben is dead and Ana, the only one alive, reloads and joins again after 20 seconds
- **THEN** the adventure wasn't lost, and both go on

#### Scenario: Last one alive stays away
- **WHEN** Ben is dead and Ana, the only one alive, loses the connection and doesn't come back for 2 minutes
- **THEN** Ben sees "Adventure lost"

#### Scenario: The living one returns
- **WHEN** the adventure was lost because Ana, the only one alive, had left, and Ana joins again before anyone starts it again
- **THEN** it goes on, and "Adventure lost" is gone

#### Scenario: At the exit
- **WHEN** the last living player dies in the same moment as they reach the exit
- **THEN** the adventure is lost

#### Scenario: Rescued by command
- **WHEN** the adventure is lost, and a player is respawned before anyone starts it again
- **THEN** it goes on, and "Adventure lost" is gone
