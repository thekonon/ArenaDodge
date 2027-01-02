# Spec Delta

## MODIFIED Requirements

### Requirement: A fight starts over
When no living player is left in a fight room that isn't won, and someone in the adventure is still alive, its enemies SHALL be gone, and the fight begins again with the first wave when a living player enters. Coins and items on its ground stay.

#### Scenario: Second try
- **WHEN** Ana dies during the third wave, and Ben enters the room a minute later
- **THEN** the first wave comes, and Ana's body is where she died, with the coins that enemies had left around it

#### Scenario: Solo
- **WHEN** a solo player dies in a fight room
- **THEN** the adventure is lost, as everywhere else
