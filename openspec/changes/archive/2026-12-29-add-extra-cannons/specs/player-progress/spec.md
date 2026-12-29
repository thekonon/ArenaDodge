## MODIFIED Requirements

### Requirement: Progress is saved in the browser
The wallet, every upgrade level, and the angle of each owned cannon SHALL be saved in the browser's local storage whenever they change, and SHALL be loaded when the page opens, so they survive a page reload.

#### Scenario: Surviving a reload
- **WHEN** the player buys Movement Speed level 1 and then reloads the page
- **THEN** Movement Speed is still level 1 and the wallet holds the same coins as before the reload

#### Scenario: Side Gun angle survives a reload
- **WHEN** the player owns 2 cannons, drags them to 90° and 270°, and then reloads the page
- **THEN** both cannons are still owned at 90° and 270°

### Requirement: Starting without saved progress
If there is no saved progress, or the saved data is unreadable or invalid, the game SHALL start with 0 coins, every upgrade at level 0, and no cannons. Invalid means: negative coins, Movement Speed or Attack Speed outside 0 to 5, Piercing outside 0 to 3, more than 4 cannons, or a cannon angle that is not a multiple of 15 from 15 to 345.

#### Scenario: First visit
- **WHEN** the game is opened for the first time in a browser
- **THEN** the wallet holds 0 coins, every upgrade is at level 0, and no cannon is owned

#### Scenario: Corrupted save
- **WHEN** the saved progress is not valid data
- **THEN** the game starts with 0 coins, every upgrade at level 0, and no cannons, and keeps working

### Requirement: Loading older saves
A save without cannon data SHALL keep its coins and levels. If it holds an owned Side Gun, that becomes cannon 1 at the Side Gun's saved angle; otherwise no cannon is owned. A save made before Piercing existed loads with Piercing at level 0.

#### Scenario: Save from before the new upgrades
- **WHEN** the saved progress holds 900 coins and Movement Speed level 2, with no Piercing, Side Gun or cannon fields
- **THEN** the game loads 900 coins and Movement Speed level 2, with Piercing at level 0 and no cannons

#### Scenario: Save with a Side Gun
- **WHEN** the saved progress holds an owned Side Gun at 90° and no cannon list
- **THEN** the game loads with cannon 1 owned at 90°
