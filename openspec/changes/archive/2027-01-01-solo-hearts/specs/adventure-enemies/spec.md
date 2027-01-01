## ADDED Requirements

### Requirement: A heart when playing alone
When a solo player who carries a heart loses their last life, they SHALL stand up again where they are, with 1 life and safe for 2 seconds. That uses up one heart, which stays gone until the adventure starts again. They keep everything else they carry, and enemies and bosses go on as they were. Their full number of lives stays the same. They see for 3 seconds that a heart brought them back. In a group a heart never does this.

#### Scenario: Last life
- **WHEN** a solo player with 1 of 3 lives, 2 hearts and the Laser key is hit
- **THEN** they stand at the same place with 1 of 3 lives, 1 heart and the key, and see that a heart brought them back

#### Scenario: Safe for a moment
- **WHEN** a shot touches them 1 second later, and another one 3 seconds later
- **THEN** the first one does nothing, and the second one costs their life

#### Scenario: In a boss fight
- **WHEN** it happens in an arena in which the boss has 400 of 1000 health
- **THEN** the fight goes on with the boss at 400, and the arena stays closed

#### Scenario: Not the last life
- **WHEN** a solo player with 2 lives and a heart is hit
- **THEN** they have 1 life and still the heart

#### Scenario: Last one alive in a group
- **WHEN** the only living player of a group carries a heart and loses their last life
- **THEN** the adventure is lost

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
- **THEN** they are at the start point with 2 lives and without buffs

### Requirement: Losing the adventure
When no player is alive, the adventure SHALL be lost. Everyone sees "Adventure lost" with the time played. From half a second later, Space, Enter or a tap starts it again from the beginning for the whole group, and players can leave. A player who joins meanwhile sees this screen too.

#### Scenario: Solo
- **WHEN** a solo player loses their last life and carries no heart
- **THEN** they see "Adventure lost"

#### Scenario: Last one alive leaves
- **WHEN** Ben is dead and Ana, the only one alive, leaves the group
- **THEN** Ben sees "Adventure lost" and can start again

#### Scenario: At the exit
- **WHEN** the last living player dies in the same moment as they reach the exit
- **THEN** the adventure is lost
