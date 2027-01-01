## ADDED Requirements

### Requirement: Ice Throne
The Ice Throne SHALL have some walls to hide behind, fields of deep snow with usual floor between them, and a heart near the way in. At half the king's health the ground around the middle turns into breaking ice, and 2 ice guards and 2 frost mages come. The king has 20000 health, and his attacks can be avoided everywhere in the arena.

#### Scenario: Half his health
- **WHEN** the king falls to half his health while players stand in the middle
- **THEN** the ground there is breaking ice, and all plates are whole

#### Scenario: Solo
- **WHEN** a test player that hits with half its shots fights him 10 times on each difficulty, with what it has by then
- **THEN** on Easy it takes 60 to 300 seconds in most tries, and it wins at least 5 without continuing
- **AND** on Medium and Hard a fight takes about as long as the one with the main boss there, at most a quarter longer

### Requirement: A goal that is told
Signs SHALL tell players where the adventure ends: in the starting area that the main boss guards the way into the ice and the Frost King the exit, and in the Throne Room that the way goes on.

#### Scenario: New player
- **WHEN** a player reads the sign about the goal in the starting area
- **THEN** they know that there are two great bosses, and where the exit is

## MODIFIED Requirements

### Requirement: The end of the adventure
The Frost King SHALL wait in the Ice Throne, an arena behind the Frost Keep that also has the exit. The exit appears when he is defeated (see `adventure-mode`). Defeating the main boss doesn't end the adventure: it opens the way into the frozen kingdom. Teleports lead back from both arenas after the fight, so that dead teammates elsewhere can still be brought back.

#### Scenario: Finishing
- **WHEN** the Frost King is defeated and everyone alive walks onto the exit
- **THEN** the adventure is complete

#### Scenario: A teammate died earlier
- **WHEN** Ben is dead in the Grasslands when Ana defeats the Frost King
- **THEN** she can go there with a heart, bring him back, and finish with him

#### Scenario: After the main boss
- **WHEN** the main boss is defeated
- **THEN** there is no exit in the Throne Room, and a sign there says that the way goes on through the ice

### Requirement: The way to the main boss
The portal to the main boss SHALL work from the start of the adventure, without any key. A sign in front of it says that this boss is far stronger than the others, that nobody gets out until it is defeated, and that the three weapons help.

#### Scenario: At once
- **WHEN** a player goes to that portal without having visited a kingdom
- **THEN** it takes them to the main boss, and the arena closes as every arena does

#### Scenario: Two weapons
- **WHEN** a player has defeated two kingdom bosses and defeats the main boss
- **THEN** the way into the frozen kingdom opens, and the adventure can be completed without the third kingdom

### Requirement: Frozen kingdom
The frozen kingdom SHALL have 4 rooms in the colours of frost, one after another: the Ice Gate with sliding ice and snowballs, the Frozen Lake, a fight room with breaking ice and ice guards, the Crystal Cave with deep snow, frost mages, a shop and a heart, and the Frost Keep, a fight room with all of these. A sign explains each enemy where it first appears. Ricochet lies in the Frozen Lake and Frost rounds in the Crystal Cave.

#### Scenario: One thing at a time
- **WHEN** a player enters the Ice Gate for the first time
- **THEN** the floor around them is the usual one, and no enemy is on the ice nearest to them

#### Scenario: The way through
- **WHEN** a player goes from the Throne Room to the Frost Keep on Easy or Medium
- **THEN** they win the fight in the Frozen Lake and pass the shop

#### Scenario: Not necessary yet
- **WHEN** a player has defeated the main boss but not the Frost King
- **THEN** they can't complete the adventure yet
