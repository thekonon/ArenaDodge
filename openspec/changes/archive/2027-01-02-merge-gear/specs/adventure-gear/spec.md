# Spec Delta

## MODIFIED Requirements

### Requirement: Five slots
Every player SHALL have five slots: head, shoulders, body, boots and weapon. Each holds one thing, or two merged ones (see `adventure-merging`). Guardian helmet and leather cap go on the head, Heat cloak and shoulder pads on the shoulders, Plate armour and leather vest on the body, all boots and Snowshoes on the feet, and class armour (see `adventure-class-armour`) on the part it is made for. Gear works only while it is worn. The weapon slot is never empty.

#### Scenario: Two pairs of boots
- **WHEN** a player who wears Winged boots puts on Obsidian boots
- **THEN** they walk no faster any more, lava heats them no more than the air, and the Winged boots are in the inventory

#### Scenario: Taken off
- **WHEN** a player takes off their Guardian helmet and has no shield power
- **THEN** they have no shield

#### Scenario: Merged
- **WHEN** a Hunter wears Hunter's boots with Obsidian boots merged into them
- **THEN** both work, and the boots slot is full
