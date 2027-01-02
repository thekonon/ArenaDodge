# Spec Delta

## MODIFIED Requirements

### Requirement: Two lives
Every player SHALL begin an adventure with 2 lives, whatever their upgrades. Touching an enemy, its shot, a laser or a blast wave costs one, except in a practice room, and the player can't be hurt for the next 2 seconds. If a life is left, an enemy or shot that touched them disappears; bosses, lasers and waves stay. In a group a player can also be hurt with the menu or inventory open. Extra lives come from bosses, power-ups, armour and skill points; shops and potions give back lost ones.

#### Scenario: First hit
- **WHEN** a chaser touches a player with 2 lives
- **THEN** the player has 1 life, and the chaser is gone

#### Scenario: Safety
- **WHEN** a shot touches them 1 second later
- **THEN** they still have 1 life

#### Scenario: Extra Life level
- **WHEN** a solo player with Extra Life level 3 starts an adventure
- **THEN** they have 2 lives

#### Scenario: Two lasers at once
- **WHEN** a player with 2 lives stands where two lasers meet
- **THEN** they have 1 life

### Requirement: Full number of lives
Each player of an adventure SHALL have a full number of lives: 2 when they begin it, and 1 more with every extra life they receive, from a boss, a power-up, a skill point or as a gift, also while lives are missing. Losing lives, dying and being brought back leave it unchanged. It is 2 again when the adventure starts again or the player joins again. The lives on the screen show how many they have and how many are missing.

#### Scenario: A boss's life
- **WHEN** a player with 1 of 2 lives gets the life for a defeated boss
- **THEN** they have 2 of 3 lives

#### Scenario: Losing lives
- **WHEN** a player with 4 of 4 lives is hit twice
- **THEN** they have 2 of 4 lives, and see 2 full and 2 empty hearts

#### Scenario: Many lives
- **WHEN** a player has 2 of 7 lives
- **THEN** the screen shows both numbers, without covering the room's name or a button, on a desktop or a phone

#### Scenario: Brought back
- **WHEN** a player whose full number is 5 dies and is brought back
- **THEN** they have 2 of 5 lives

#### Scenario: Playing again
- **WHEN** a player whose full number was 6 starts the adventure again
- **THEN** they have 2 of 2 lives
