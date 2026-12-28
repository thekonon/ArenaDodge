# Spec Delta

## MODIFIED Requirements

### Requirement: Touching an enemy ends the run
Two objects SHALL count as touching when their circles overlap. If an unshielded player touches an enemy outside the post-shield safety window, the run SHALL end at once and the game SHALL switch to the shop screen.

#### Scenario: Caught by an enemy
- **WHEN** an unshielded player's circle overlaps an enemy's circle
- **THEN** the run ends and the shop screen appears

#### Scenario: Near miss
- **WHEN** an enemy passes close to the player without the circles overlapping
- **THEN** the run continues

## REMOVED Requirements

### Requirement: Game over and restart
**Reason**: The game-over screen is replaced by the shop, which now opens after every death and is where the next run is started.
**Migration**: The final score and wave are shown by the shop (see `shop` requirement "Shop opens after every death"). Restarting with a full reset, except the wallet and upgrades, is covered by `shop` requirement "Starting the next run from the shop".
