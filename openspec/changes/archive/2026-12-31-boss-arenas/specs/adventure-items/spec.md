# Spec Delta

## ADDED Requirements

### Requirement: Arena power-ups
The power-ups of an arena (see `adventure-bosses`) SHALL be picked up like items, look different from each other, and work until the adventure ends. Damage makes each bullet of its owner's gun and cannons deal 1 more, adding up without limit, also with the piercing power. Attack speed and movement speed are the same buffs as elsewhere, and the shield is the shield power. A life is used at once: its owner has 1 more. The others are kept and lost like buffs.

#### Scenario: Three damage power-ups
- **WHEN** a group member with 3 damage power-ups and the piercing power hits a boss once
- **THEN** it loses 5 health

#### Scenario: Teammate
- **WHEN** Ana takes a damage power-up
- **THEN** Ben's bullets and those of turrets deal as much damage as before

#### Scenario: A life
- **WHEN** a player with 1 life takes a life power-up
- **THEN** they have 2 lives, and nothing is added to their inventory

#### Scenario: Dying and leaving
- **WHEN** a player with 2 damage power-ups dies and is brought back
- **THEN** they still have them; after leaving the group and joining again they don't

#### Scenario: In the inventory
- **WHEN** a player with 3 damage power-ups opens the inventory
- **THEN** it shows damage once with "×3", and what it does

#### Scenario: Two of the same kind
- **WHEN** two damage power-ups lie apart and Ana takes one
- **THEN** the other one is still there
