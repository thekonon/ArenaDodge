# Spec Delta

## ADDED Requirements

### Requirement: Heavy rounds
Heavy rounds are ammunition that only bosses leave behind. A player who has them SHALL deal 3 more damage with every bullet of their gun and cannons until the adventure ends, on top of the piercing power and all damage levels. A bullet with damage left after defeating an enemy flies on. They are kept and lost like powers. A player who already has them doesn't pick up more, so that a teammate can.

#### Scenario: On a boss
- **WHEN** a group member with heavy rounds and nothing else hits a boss once
- **THEN** it loses 4 health

#### Scenario: Through several enemies
- **WHEN** their bullet flies at four red chasers standing in a row, and a fifth behind them
- **THEN** the first four are defeated, and the fifth isn't hit

#### Scenario: Together with others
- **WHEN** a group member with heavy rounds, the piercing power and 2 damage levels hits a boss once
- **THEN** it loses 7 health

#### Scenario: Teammate
- **WHEN** Ana has heavy rounds
- **THEN** the bullets of Ben and of turrets deal as much damage as before

#### Scenario: The second ones
- **WHEN** Ana has heavy rounds and walks over those of the other boss, and then Ben does
- **THEN** they stay on the ground for Ana, and Ben gets them

## MODIFIED Requirements

### Requirement: Items start fresh
When an adventure starts, or starts again, every item SHALL lie at its first place, every door is locked, every cracked wall stands and every inventory and purse is empty. Nothing from an adventure is kept in the saved progress, a wallet or an account.

#### Scenario: Playing again
- **WHEN** a group completes the adventure and plays it again
- **THEN** nobody has buffs or items, and all of them can be found again

#### Scenario: Survival afterwards
- **WHEN** a solo player with 3 movement speed buffs leaves and starts Survival
- **THEN** they walk at the speed of their own upgrades
