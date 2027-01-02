# Spec Delta

## MODIFIED Requirements

### Requirement: Respawning a player
Typing `respawn <player>` into the running server's window SHALL bring that dead player of an Adventure group back at once, where their body is. They have as many lives as they had at most, and can't be hurt for 2 seconds. They keep all they had; hearts that lay at their body are still there. No heart is used up, and nobody else changes. The window prints who is back, in which room and with how many lives. Capital letters make no difference.

#### Scenario: Dead teammate
- **WHEN** Ben, who had 2 lives at most, is dead in the barracks, and the host types `respawn ben`
- **THEN** Ben stands there with 2 lives and can play, and the window says so

#### Scenario: Extra lives
- **WHEN** Ben gained 3 extra lives before he died, and is respawned
- **THEN** he has 5 lives

#### Scenario: Their things
- **WHEN** Ben died with the Laser key, 40 coins and a heart that nobody picked up, and he is respawned
- **THEN** he has the key and the coins, and picks up the heart where he stands

#### Scenario: In an arena
- **WHEN** Ben died in an arena where Ana still fights, and is respawned
- **THEN** he stands in the arena, loses no life for 2 seconds, and the boss goes on as it was

#### Scenario: Help
- **WHEN** the host types `help`
- **THEN** `respawn <player>` is named
