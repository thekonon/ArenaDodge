## ADDED Requirements

### Requirement: Tabs in the inventory
The inventory SHALL have four tabs: Wearable (the slots, gear and weapons), Materials (materials and upgrade gems), Notes (letters) and Other (everything else). Each thing is on exactly one. A tab shows how many things are on it, equal ones counted each and the slots not counted, and says so if it is empty. Changing the tab ends the choice of an item. Level, skill points, coins and Close are visible on every tab.

#### Scenario: Everything in its place
- **WHEN** a player carries a leather cap, a shotgun, a key, a health potion, a damage power-up and a letter, and 2 steel are left
- **THEN** the cap and the shotgun are on Wearable, the steel on Materials, the letter on Notes, and the key, the potion and the power-up on Other

#### Scenario: Numbers
- **WHEN** a player has 3 movement speed buffs and 1 key
- **THEN** Other shows the number 4

#### Scenario: Empty tab
- **WHEN** a player without letters clicks or taps Notes
- **THEN** it says that they have no notes yet, and the slots aren't shown

#### Scenario: Changing the tab
- **WHEN** a player has chosen a key on Other, goes to Materials and back
- **THEN** no item is chosen

#### Scenario: Something new while it is open
- **WHEN** Ben picks up 1 hide, which counts for everyone in the group, while Ana has Other open
- **THEN** the number on Materials goes up for her, and Other stays open

### Requirement: Tab that opens first
The inventory SHALL open on the tab this player chose last since the page was loaded, and on Wearable before that. Reading the newest letter with R or the Read button opens Notes with that letter, and doesn't count as a choice.

#### Scenario: First time
- **WHEN** a player opens the inventory for the first time
- **THEN** Wearable is open

#### Scenario: Opened again
- **WHEN** a player goes to Materials, closes the inventory and opens it again
- **THEN** Materials is open

#### Scenario: Newest letter
- **WHEN** a player who chose Other last presses R, closes the letter, and presses B
- **THEN** R shows the letter on Notes, and B shows Other

### Requirement: List of notes
Notes SHALL show each letter as a row with its title, the newest first. A title that is too long for its row is cut off with "…", and is seen whole once the letter is chosen.

#### Scenario: Three letters
- **WHEN** a player has found "Torn note", then "Old map", then "Warning"
- **THEN** the rows say "Warning", "Old map", "Torn note", from top to bottom

#### Scenario: Many letters
- **WHEN** a player has all 35 letters of the world
- **THEN** they can scroll to the oldest, on a desktop and on a phone

## MODIFIED Requirements

### Requirement: Inventory
B or the touch Bag button SHALL open the inventory during an adventure, and B or Esc close it. It shows the slots of this player (see `adventure-gear`) and the items they carry on its tabs, equal ones together with their number. While it is open, a solo adventure stands still. In a group only the player's own character stands still, and the others play on. P closes it and opens the menu.

#### Scenario: Group plays on
- **WHEN** Ana opens her inventory
- **THEN** her character stands still, and Ben can still move, shoot and pick up items

#### Scenario: Solo stands still
- **WHEN** a solo player has the inventory open for 10 seconds
- **THEN** the time has not gone up, and lit dynamite has not burned down

#### Scenario: Equal items
- **WHEN** a player has 3 movement speed buffs and 1 key
- **THEN** the inventory shows the buff once with "×3", and the key

#### Scenario: Not in Survival
- **WHEN** a player presses B in Survival or on the adventure's complete screen
- **THEN** nothing happens

### Requirement: Room in the inventory
Each tab of the inventory but Notes SHALL show up to 20 kinds of items at once without scrolling, in rows of 4. With more, the rows scroll up and down only, and no scrollbar covers an item. The whole window with its tabs fits on the screen.

#### Scenario: Everything
- **WHEN** a player carries 17 kinds of items of one tab and opens it
- **THEN** all 17 are seen whole, on a desktop and on a phone

#### Scenario: Even more
- **WHEN** a player carries 21 kinds of items of one tab
- **THEN** they can scroll to the last one, and the fourth item of each row is seen whole
