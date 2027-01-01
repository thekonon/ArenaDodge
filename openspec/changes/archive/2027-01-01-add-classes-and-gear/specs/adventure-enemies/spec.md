## MODIFIED Requirements

### Requirement: Bringing back a dead teammate
A living player who carries a heart and whose centre comes within 30 units of a dead teammate's body SHALL bring them back there with 2 lives (a Warrior with 4), and safe for 2 seconds. That uses up one heart, which stays gone until the adventure starts again. The number of times a player can be brought back is not limited.

#### Scenario: With a heart
- **WHEN** Ana carries 2 hearts and walks onto Ben's body
- **THEN** Ben stands there with 2 lives and can play, and Ana has 1 heart

#### Scenario: Without a heart
- **WHEN** Ana walks onto Ben's body without a heart
- **THEN** Ben stays dead, and she sees that she needs a heart

#### Scenario: Two bodies, one heart
- **WHEN** Ana carries 1 heart and comes within 30 units of two bodies at once
- **THEN** exactly one of the two is brought back
