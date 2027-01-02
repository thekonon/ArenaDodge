# Spec Delta

## MODIFIED Requirements

### Requirement: Finding weapons
Weapons SHALL lie on the ground like items. Only a player of their class picks one up, and only the first of its kind; it then still lies there for the others. In the sample world the second weapon of each class lies in the third level of each kingdom, the third one in the Workshop, and the Google blaster at the Ice Throne once the Frost King is defeated. Weapons stay with their owner until the adventure ends, also after death, unless they drop them (see `adventure-items`).

#### Scenario: Other class
- **WHEN** a Mage walks over a Shotgun
- **THEN** it stays there, and the Mage doesn't have it

#### Scenario: Two Hunters
- **WHEN** Ana and Ben, both Hunters, walk over the same Shotgun one after the other
- **THEN** both have one

#### Scenario: In another kingdom
- **WHEN** a Hunter with a Shotgun walks over another one
- **THEN** nothing happens, and it looks faded to them
