## MODIFIED Requirements

### Requirement: Shooting in an adventure
A player SHALL aim and shoot as in Survival, with the mouse and Space, the touch aim stick or auto-fire; what an attack is depends on the weapon in their hands (see `adventure-classes`). Attack Speed, Piercing, Cannon Speed and cannons work at the levels in the wallet they play with: the browser's saved progress in solo, none in a group. The rank bonus on fire rate counts, and so do the attack speed buffs they have found.

#### Scenario: Solo with upgrades
- **WHEN** a solo Hunter with the Pistol, Attack Speed level 5 and 2 cannons holds Space
- **THEN** they fire at the level-5 rate and the cannons fire too

#### Scenario: Group
- **WHEN** a Hunter with the Pistol in an Adventure group without a rank bonus or buffs holds Space for 1 second
- **THEN** exactly 6 bullets are fired

#### Scenario: Aim stick
- **WHEN** a touch player pushes the aim stick, whether auto-fire is on or off
- **THEN** their character fires in that direction

#### Scenario: Auto-fire
- **WHEN** a touch player has auto-fire on, doesn't push the aim stick, and an enemy is in their view
- **THEN** their character aims at the nearest enemy in view and fires
