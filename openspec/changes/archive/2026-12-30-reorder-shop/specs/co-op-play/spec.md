## MODIFIED Requirements

### Requirement: Group shop
In a group's shop, any member SHALL be able to buy from the shared wallet with keys 1 to 8, and every member sees the result at once. Each member can open their own cannon layout popup, and dragging there changes the group's shared layout. Space or Enter toggles your ready mark, shown next to your name. The next run starts when every connected member is ready, but never in the first 0.5 seconds after the shop opens.

#### Scenario: Buying for the group
- **WHEN** one member buys Movement Speed level 1 for 150 coins
- **THEN** every member sees 150 fewer coins and Movement Speed level 1

#### Scenario: Waiting for everyone
- **WHEN** 2 of 3 connected members are ready
- **THEN** the run does not start until the third presses Space

#### Scenario: Two members buying at once
- **WHEN** two members both press 2 at the same moment and the wallet only covers one Movement Speed level
- **THEN** exactly one level is bought and the wallet never goes below 0
