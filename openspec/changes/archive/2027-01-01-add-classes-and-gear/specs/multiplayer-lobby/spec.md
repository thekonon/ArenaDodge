## ADDED Requirements

### Requirement: Choosing a class
With Adventure selected, the lobby SHALL offer Hunter, Mage and Warrior with a short line about the selected one: Hunter at first, and later the one last selected in this browser. The choice applies to Play solo, Create group and Join of an Adventure group. Members of a group may have the same class. An adventure that is continued goes on with the class it was played with.

#### Scenario: First visit
- **WHEN** a player selects Adventure for the first time
- **THEN** Hunter is selected

#### Scenario: Remembered
- **WHEN** a player selects Mage and reloads the page
- **THEN** Mage is still selected

#### Scenario: Joining
- **WHEN** Ben selects Warrior and joins Ana's Adventure group
- **THEN** he plays as a Warrior there, whatever Ana has chosen

#### Scenario: Old page
- **WHEN** a page that knows no classes joins, or a message names an unknown one
- **THEN** the player is a Hunter
