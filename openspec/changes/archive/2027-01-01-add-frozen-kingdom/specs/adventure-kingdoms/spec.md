## ADDED Requirements

### Requirement: The way into the frozen kingdom
The Throne Room SHALL have a teleport to the frozen kingdom and back. Like every one in an arena it is closed until the boss there is defeated. A sign names it. Players who continue after the main boss begin in the first frozen room. Next to the teleport lies Dash once the boss is defeated.

#### Scenario: Before
- **WHEN** a player arrives in the Throne Room for the first time
- **THEN** the teleport is closed, and there is no Dash

#### Scenario: After
- **WHEN** the main boss is defeated
- **THEN** players can take Dash, and go to the Ice Gate and back

#### Scenario: Continuing there
- **WHEN** everyone dies in the Frost Keep and the group continues
- **THEN** they are in the Ice Gate

### Requirement: Frozen kingdom
The frozen kingdom SHALL have 4 rooms in the colours of frost, one after another: the Ice Gate with sliding ice and snowballs, the Frozen Lake, a fight room with breaking ice and ice guards, the Crystal Cave with deep snow, frost mages, a shop and a heart, and the Frost Keep, a fight room with all of these. A sign explains each enemy where it first appears. Ricochet lies in the Frozen Lake and Frost rounds in the Crystal Cave.

#### Scenario: One thing at a time
- **WHEN** a player enters the Ice Gate for the first time
- **THEN** the floor around them is the usual one, and no enemy is on the ice nearest to them

#### Scenario: The way through
- **WHEN** a player goes from the Throne Room to the Frost Keep on Easy or Medium
- **THEN** they win the fight in the Frozen Lake and pass the shop

#### Scenario: Not necessary yet
- **WHEN** a player defeats the main boss and walks onto the exit in the Throne Room
- **THEN** the adventure is complete

### Requirement: A fair frozen kingdom
A player alone who has defeated the four bosses SHALL be able to get through the frozen kingdom with what they have by then. In every fight there they can reach ground without ice or snow, and no enemy's attack hits someone who leaves its mark at once, whatever ground they are on.

#### Scenario: Leaving a circle in snow
- **WHEN** a frost mage marks a circle under a player who stands in deep snow without buffs, and they walk straight out 0.2 seconds later
- **THEN** they aren't hurt

#### Scenario: Leaving a circle on ice
- **WHEN** the same happens to a player who stands still on sliding ice
- **THEN** they aren't hurt

#### Scenario: Solo
- **WHEN** a test player that hits with half its shots plays the 4 rooms 10 times on Easy, after the main boss
- **THEN** it gets to the end at least 5 times without continuing
