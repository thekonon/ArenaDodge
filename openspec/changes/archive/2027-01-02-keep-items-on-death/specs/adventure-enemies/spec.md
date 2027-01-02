# Spec Delta

## MODIFIED Requirements

### Requirement: Dying
A player who loses their last life SHALL be dead. Their body stays where they died, and everything they have stays theirs: items, coins, weapons, gear and powers. Nobody can take any of it, except for their hearts, which lie at the body for anyone to pick up. They can't do anything in the world, enemies ignore them, and they see the view of a living teammate. Everyone sees for 3 seconds who died. A solo player with a heart is brought back instead (see "A heart when playing alone").

#### Scenario: Dying with the key
- **WHEN** Ben dies while he carries the Cellar key and 2 movement speed buffs
- **THEN** nothing lies at his body, and he still has the key and the buffs when he is brought back

#### Scenario: Dying with a heart
- **WHEN** Ben dies with 2 hearts, 80 coins and the laser bot, and Ana walks to his body
- **THEN** she picks up both hearts and nothing else, and one of them brings him back with his coins and the laser bot

#### Scenario: Watching
- **WHEN** Ben is dead and Ana goes to another room
- **THEN** Ben sees that room

#### Scenario: Leaving and joining again
- **WHEN** a dead player leaves the group and joins it again
- **THEN** they are still dead, and a teammate can bring them back at their body
