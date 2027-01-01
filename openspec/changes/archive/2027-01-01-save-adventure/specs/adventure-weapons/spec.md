## MODIFIED Requirements

### Requirement: Weapons that exist once
The laser bot, the blast wave and the ring cannon SHALL be picked up like items: the first living player there gets it, and it works for them from then on. A player can have all three. When its owner dies, the weapon lies where they were, for anyone to take; an owner who leaves the group or loses the connection keeps it. A player who already has one doesn't pick up a second of its kind. When the adventure starts again, all three are back at their first places.

#### Scenario: First one there
- **WHEN** Ana walks into an open cell and takes the laser bot, and Ben walks in after her
- **THEN** only Ana has the bot, and the cell is empty for Ben

#### Scenario: All three
- **WHEN** a solo player has taken all three weapons
- **THEN** all three work at the same time

#### Scenario: The owner dies
- **WHEN** Ana dies with the blast wave, and Ben walks to her body
- **THEN** Ben has the blast wave, and Ana doesn't have it when she is brought back

#### Scenario: The owner leaves
- **WHEN** Ana leaves the group with the ring cannon and joins again
- **THEN** she still has it, and it lay nowhere for Ben to take

#### Scenario: A second one
- **WHEN** a player with a laser bot walks over another one that a teammate left
- **THEN** it stays on the ground
