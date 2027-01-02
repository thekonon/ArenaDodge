# Spec Delta

## MODIFIED Requirements

### Requirement: Putting gear on
Found gear SHALL be put on at once when its slot is empty, and lie in the inventory otherwise. What a player makes at a craftsman or crafter is put on at once in any case. In the inventory gear has a button "Put on", and worn gear "Take off". Gear stays with its owner until the adventure ends, also after death, unless they drop it (see `adventure-items`).

#### Scenario: Empty slot
- **WHEN** a player without boots walks over leather boots
- **THEN** they wear them

#### Scenario: Full slot
- **WHEN** a player who wears Winged boots walks over leather boots
- **THEN** they still wear the Winged boots, and the leather ones are in the inventory

#### Scenario: Made
- **WHEN** a player who wears leather boots makes Winged boots
- **THEN** they wear the Winged boots
