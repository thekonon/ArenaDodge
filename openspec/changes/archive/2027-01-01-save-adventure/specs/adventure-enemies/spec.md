## MODIFIED Requirements

### Requirement: Dying
A player who loses their last life SHALL be dead. Their body stays where they died, and all they carry except buffs and powers lies there for anyone to pick up. They can't do anything in the world, enemies ignore them, and they see the view of a living teammate. Everyone sees for 3 seconds who died. A solo player with a heart is brought back instead (see "A heart when playing alone").

#### Scenario: Dying with the key
- **WHEN** Ben dies while he carries the Cellar key and 2 movement speed buffs
- **THEN** the key lies at his body, and he still has the buffs if he is brought back

#### Scenario: Watching
- **WHEN** Ben is dead and Ana goes to another room
- **THEN** Ben sees that room

#### Scenario: Leaving and joining again
- **WHEN** a dead player leaves the group and joins it again
- **THEN** they are still dead, and a teammate can bring them back at their body

### Requirement: Losing the adventure
When no player is alive, the adventure SHALL be lost; one who lost the connection alive counts for 2 more minutes of play (5 after a restore). Everyone sees "Adventure lost" with the time played. From half a second later the group can continue from a checkpoint (see `adventure-checkpoints`) or start again, and players can leave. A player who joins meanwhile sees this screen too. Until it is started again, a player can be respawned by command, and it goes on (see `respawn-command`).

#### Scenario: Solo
- **WHEN** a solo player loses their last life and carries no heart
- **THEN** they see "Adventure lost"

#### Scenario: Last one alive leaves
- **WHEN** Ben is dead and Ana, the only one alive, leaves the group
- **THEN** Ben sees "Adventure lost" and can start again, or continue if there is a checkpoint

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
