# Spec Delta

## MODIFIED Requirements

### Requirement: Saves that can't be used
A saved adventure from other rooms or from a version of the game with other rules SHALL not be continued. The start screen says "Your saved adventure is from another version of the game and can't be continued.", and a new one can be started at the first press. A damaged save counts as none, never stops the server, and doesn't affect other saves.

#### Scenario: Changed rooms
- **WHEN** the game is updated with a changed room, and Ana has a saved adventure
- **THEN** she reads that it can't be continued, and Play solo starts a new one at the first press

#### Scenario: Saved before this change
- **WHEN** Ana has an adventure saved by the version just before players could always continue, and its rooms are the same
- **THEN** she can go on with it

#### Scenario: Saved before gear could be merged
- **WHEN** Ana has an adventure saved by the version just before merging, and its rooms are the same
- **THEN** she can go on with all her gear, and nothing is merged yet

#### Scenario: Damaged
- **WHEN** one account's saved adventure can't be read
- **THEN** that player's start screen works as without one, and everyone else's adventures can be continued

### Requirement: Coming back into a group's adventure
Whoever is gone from a group's adventure, by Leave, a reload or a lost connection, and joins it again SHALL be where they were, with their lives, mana, level, skill points, items, buffs, weapons, coins, crafted items, used gems, merged gear, and safe for a moment as after a teleport; keys and dynamite as in `adventure-items`. If something stands there now, they are at the nearest free place. This holds without a time limit until the adventure starts again, and for guests as well.

#### Scenario: Reload
- **WHEN** Ana reloads in "Cellar" with 4 lives, the Laser key, 2 speed buffs and Winged boots, and joins again 20 seconds later
- **THEN** she is where she was in "Cellar" with all of it

#### Scenario: Dead before
- **WHEN** Ben is dead, reloads and joins again
- **THEN** he is still dead, and Ana can bring him back with a heart at his body

#### Scenario: Brought along
- **WHEN** Ana is away, Ben dies, and the group has continued from a checkpoint before Ana joins again
- **THEN** she is at the checkpoint with 2 lives and her things

#### Scenario: Started over meanwhile
- **WHEN** the group has started the adventure again before Ana joins again
- **THEN** she is at the start point like everyone who joins, with nothing
