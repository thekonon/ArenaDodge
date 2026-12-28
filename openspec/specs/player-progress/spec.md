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
The wallet and both upgrade levels SHALL be saved in the browser's local storage whenever they change, and SHALL be loaded when the page opens, so they survive a page reload.

#### Scenario: Surviving a reload
- **WHEN** the player buys Movement Speed level 1 and then reloads the page
- **THEN** Movement Speed is still level 1 and the wallet holds the same coins as before the reload

### Requirement: Starting without saved progress
If there is no saved progress, or the saved data is unreadable or invalid, the game SHALL start with 0 coins and both upgrades at level 0. Saved levels outside 0 to 5, or negative coin values, count as invalid.

#### Scenario: First visit
- **WHEN** the game is opened for the first time in a browser
- **THEN** the wallet holds 0 coins and both upgrades are at level 0

#### Scenario: Corrupted save
- **WHEN** the saved progress is not valid data
- **THEN** the game starts with 0 coins and both upgrades at level 0, and keeps working

### Requirement: Playing when saving is not possible
If the browser refuses access to local storage, the game SHALL still be fully playable, with progress kept only until the page is closed or reloaded.

#### Scenario: Storage blocked
- **WHEN** the browser throws an error on every local storage access
- **THEN** runs, the shop and purchases all work, and no error stops the game
