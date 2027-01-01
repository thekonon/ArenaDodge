## MODIFIED Requirements

### Requirement: Items start fresh
When an adventure starts, or starts again, every item SHALL lie at its first place, every door is locked, every cracked wall stands and every inventory and purse is empty. Apart from the saved adventure itself (see `adventure-save`), nothing from an adventure is kept: it never changes the saved progress, a wallet or an account's total score.

#### Scenario: Playing again
- **WHEN** a group completes the adventure and plays it again
- **THEN** nobody has buffs or items, and all of them can be found again

#### Scenario: Survival afterwards
- **WHEN** a solo player with 3 movement speed buffs leaves and starts Survival
- **THEN** they walk at the speed of their own upgrades

### Requirement: Leaving with items
When a player goes while others play on, their keys, dynamite and letters SHALL lie on the ground where they were, for anyone to pick up: at once after Leave, and after 2 minutes of play (5 after the adventure was restored) when they reloaded or lost the connection. Everything else stays theirs for when they join again. Lit dynamite and placed turrets stay in the world.

#### Scenario: Leaving with the key
- **WHEN** Ana leaves while she has the Cellar key
- **THEN** it lies where she stood, and Ben can pick it up

#### Scenario: Coming back
- **WHEN** she joins again
- **THEN** she is where she was with her other things, picks up the key if nobody has taken it, and opened doors are still open

#### Scenario: Lost connection
- **WHEN** Ana loses the connection while she has the Cellar key and a heart, and Ben plays on for 2 minutes
- **THEN** the key lies where she stood from then on, and she still has the heart when she joins again

#### Scenario: Nobody left
- **WHEN** Ana is the last connected player, leaves with the Cellar key, and joins again
- **THEN** she still has the key
