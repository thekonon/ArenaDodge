## ADDED Requirements

### Requirement: Loading older saves
A save made before Piercing and the Side Gun existed, with no fields for them, SHALL keep its coins and levels, and load with Piercing at level 0 and the Side Gun not owned at 180°.

#### Scenario: Save from before the new upgrades
- **WHEN** the saved progress holds 900 coins and Movement Speed level 2, with no Piercing or Side Gun fields
- **THEN** the game loads 900 coins and Movement Speed level 2, with Piercing at level 0 and the Side Gun not owned

## MODIFIED Requirements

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
