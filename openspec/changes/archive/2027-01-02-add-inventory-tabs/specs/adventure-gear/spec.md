## MODIFIED Requirements

### Requirement: Slots in the inventory
The inventory's Wearable tab SHALL show the five slots with their names beside the gear and weapons, each with what is in it or empty. What is worn or held isn't among the items. Choosing a slot shows what the thing in it does and its buttons; for a weapon also its level, what it deals per hit, and a button to take its upgrades out.

#### Scenario: At the start
- **WHEN** a Mage opens the inventory right after the start
- **THEN** the weapon slot shows the Magic wand, and the other four are empty

#### Scenario: On a phone
- **WHEN** a touch player taps a slot and then "Take off"
- **THEN** the gear is among the items, and the inventory is still open
