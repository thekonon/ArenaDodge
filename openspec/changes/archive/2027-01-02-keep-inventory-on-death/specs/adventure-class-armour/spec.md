# Spec Delta

## MODIFIED Requirements

### Requirement: Pieces and recipes
For each class there SHALL be a piece for the head (1 hide, 1 iron), the shoulders (2 iron), the body (2 hide, 1 iron) and the feet (2 hide); 5 hide and 4 iron are enough for all four. They are crafted items: each player can make every piece of their class once, and they stay until the adventure ends or their owner drops them. The gems used on a piece stay with the player who used them, and count again when they have the piece again.

#### Scenario: All four
- **WHEN** a Mage with 5 hide and 4 iron makes everything at their crafter
- **THEN** they wear hat, mantle, robe and shoes, and nothing is left

#### Scenario: Dying
- **WHEN** a Warrior with Warrior's mail dies and is brought back
- **THEN** they still wear it
