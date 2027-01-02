# Spec Delta

## MODIFIED Requirements

### Requirement: Crafted items stay
Crafted items SHALL stay with who made them until the adventure ends: also when they die, are brought back or continue. Their owner can drop them (see `adventure-items`), but not make the same one again. They are in the bag, in a slot or in a weapon, with a description, and are gone when the adventure starts over.

#### Scenario: Dying
- **WHEN** a player with Winged boots dies and is brought back
- **THEN** they still have them, and nothing of it lay on the ground

#### Scenario: Dropped
- **WHEN** a player drops the Winged boots they made and goes to the craftsman, with enough material for new ones
- **THEN** he says that they have made them already

#### Scenario: In the bag
- **WHEN** they open the bag
- **THEN** Winged boots are there with what they do
