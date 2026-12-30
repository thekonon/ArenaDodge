## MODIFIED Requirements

### Requirement: Touching an enemy ends the run
Two objects SHALL count as touching when their circles overlap; a shooter shot touches as in `shooter-enemies`. If an unshielded player touches an enemy, the boss, a boss shot or a shooter shot outside a safety window, that player SHALL lose a life if they have one to spare (see `player-lives`), and otherwise be out of the run. When no player is left in the run, the run SHALL end at once and the game SHALL switch to the shop screen. In solo the only player being out ends the run.

#### Scenario: Caught by an enemy
- **WHEN** an unshielded player on their last life overlaps an enemy's circle
- **THEN** the run ends and the shop screen appears

#### Scenario: Near miss
- **WHEN** an enemy passes close to the player without the circles overlapping
- **THEN** the run continues

#### Scenario: Hit by a boss shot
- **WHEN** a boss shot touches an unshielded player
- **THEN** the run ends and the shop screen appears

#### Scenario: Caught by the boss
- **WHEN** an unshielded player touches the boss
- **THEN** the run ends and the shop screen appears

#### Scenario: Hit by a shooter shot
- **WHEN** a shooter shot touches the only player, who is unshielded
- **THEN** the run ends and the shop screen appears

#### Scenario: Spare life
- **WHEN** an unshielded player with 2 lives touches an enemy
- **THEN** they lose a life and the run continues
