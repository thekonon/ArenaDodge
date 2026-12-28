# player-progress Specification

## Purpose
Defines the player's long-term progress (the coin wallet and upgrade levels): how it grows from runs, and how it is kept in the browser between visits.

## Requirements
### Requirement: Banking the score
When a run ends, its final score SHALL be added to the coin wallet exactly once. Coins that are not spent stay in the wallet for later shop visits.

#### Scenario: Score becomes coins
- **WHEN** the wallet holds 200 coins and a run ends with a score of 640
- **THEN** the wallet holds 840 coins

#### Scenario: Unspent coins carry over
- **WHEN** the player leaves the shop without buying anything and the next run ends with a score of 300
- **THEN** the wallet holds its previous total plus 300

### Requirement: Progress is saved in the browser
The wallet, every upgrade level, whether the Side Gun is owned, and the Side Gun angle SHALL be saved in the browser's local storage whenever they change, and SHALL be loaded when the page opens, so they survive a page reload.

#### Scenario: Surviving a reload
- **WHEN** the player buys Movement Speed level 1 and then reloads the page
- **THEN** Movement Speed is still level 1 and the wallet holds the same coins as before the reload

#### Scenario: Side Gun angle survives a reload
- **WHEN** the player turns the Side Gun to 90° and then reloads the page
- **THEN** the Side Gun is still owned and its angle is 90°

### Requirement: Starting without saved progress
If there is no saved progress, or the saved data is unreadable or invalid, the game SHALL start with 0 coins, every upgrade at level 0, and the Side Gun not owned at 180°. Invalid means: negative coins, Movement Speed or Attack Speed outside 0 to 5, Piercing outside 0 to 3, or a Side Gun angle that is not a multiple of 15 from 15 to 345.

#### Scenario: First visit
- **WHEN** the game is opened for the first time in a browser
- **THEN** the wallet holds 0 coins, every upgrade is at level 0, and the Side Gun is not owned

#### Scenario: Corrupted save
- **WHEN** the saved progress is not valid data
- **THEN** the game starts with 0 coins, every upgrade at level 0, and the Side Gun not owned, and keeps working

### Requirement: Playing when saving is not possible
If the browser refuses access to local storage, the game SHALL still be fully playable, with progress kept only until the page is closed or reloaded.

#### Scenario: Storage blocked
- **WHEN** the browser throws an error on every local storage access
- **THEN** runs, the shop and purchases all work, and no error stops the game

### Requirement: Loading older saves
A save made before Piercing and the Side Gun existed, with no fields for them, SHALL keep its coins and levels, and load with Piercing at level 0 and the Side Gun not owned at 180°.

#### Scenario: Save from before the new upgrades
- **WHEN** the saved progress holds 900 coins and Movement Speed level 2, with no Piercing or Side Gun fields
- **THEN** the game loads 900 coins and Movement Speed level 2, with Piercing at level 0 and the Side Gun not owned
