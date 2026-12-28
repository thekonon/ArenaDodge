## MODIFIED Requirements

### Requirement: Shield absorbs one hit
When a shielded player touches an enemy, the shield SHALL be used up instead of the run ending. That enemy is removed, whatever its tier, and the player can't be hurt for the next 1 second.

#### Scenario: Shield saves the player
- **WHEN** a shielded player touches an enemy
- **THEN** the run continues, the player is no longer shielded, and that enemy is removed

#### Scenario: Shield removes a strong enemy outright
- **WHEN** a shielded player touches a tier-4 enemy
- **THEN** that enemy is removed from the arena rather than dropping a tier

#### Scenario: Brief safety after the shield breaks
- **WHEN** another enemy touches the player within 1 second of the shield breaking
- **THEN** the run does not end

#### Scenario: Unshielded again after the safety window
- **WHEN** an enemy touches the player more than 1 second after the shield broke, with no new shield collected
- **THEN** the run ends
