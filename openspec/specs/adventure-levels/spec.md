# adventure-levels Specification

## Purpose

Defines the level of a character in an adventure: how players buy levels with coins, and the skill points they spend in their bag to become better.

## Requirements

### Requirement: Character level
Every player SHALL begin an adventure at level 1 and can buy the next level in any shop, up to level 16. Level 2 costs 50 coins, and each further one 25 more than the one before. Each level gives one skill point. Level and points belong to one player: they stay after dying, being brought back, continuing, and leaving and joining again, and are gone when the adventure starts again.

#### Scenario: First level
- **WHEN** a player of level 1 with 130 coins buys a level
- **THEN** they are level 2, have 80 coins and 1 skill point, and the next level costs 75

#### Scenario: Highest level
- **WHEN** a player of level 16 opens a shop
- **THEN** it says that this is the highest level, and pressing its key does nothing

#### Scenario: Teammate
- **WHEN** Ana buys 3 levels and Ben none
- **THEN** Ana is level 4 with 3 points, and Ben level 1

#### Scenario: After death
- **WHEN** a player of level 5 with 2 unused points dies and continues
- **THEN** they are level 5 and still have both points

### Requirement: Spending skill points
The bag SHALL show the level, the unused points and four things to improve, each with what it is now, what a point brings, and a button while there is a point to spend: attack speed (10% more often), movement speed (5% faster), mana (20 more at most) and lives (1 more at most, there at once). Each takes at most 5 points. They add up with buffs and gear, beyond the 5 buffs that count. A spent point can't be taken back.

#### Scenario: Attack speed
- **WHEN** a Hunter without buffs holding a Pistol puts 5 points into attack speed and shoots for 10 seconds
- **THEN** they fire 90 bullets, give or take one, instead of 60

#### Scenario: A life
- **WHEN** a player with 1 of 2 lives puts a point into lives
- **THEN** they have 2 of 3 lives

#### Scenario: At the most
- **WHEN** a player has put 5 points into mana
- **THEN** it says so, has no button, and their other points can go elsewhere

#### Scenario: Buffs on top
- **WHEN** a player with 5 movement speed buffs puts 5 points into movement speed
- **THEN** they walk 75% faster than at the start

#### Scenario: On a phone
- **WHEN** a touch player opens the bag on a phone of 844 × 390 with a point to spend
- **THEN** all four can be read and tapped without covering the items or Close

#### Scenario: Tampered request
- **WHEN** a browser asks to spend a point that its player doesn't have, or a sixth one on one thing
- **THEN** nothing happens

### Requirement: Noticing points
A player with unused skill points SHALL see on the screen how many they have and how to spend them: B, or the Bag button. Right after buying a level the shop says the same. The player list of a group shows each player's level.

#### Scenario: After buying
- **WHEN** a player with a keyboard buys a level and closes the shop
- **THEN** the screen says that they have 1 skill point and that B spends it, until it is spent

#### Scenario: In a group
- **WHEN** Ben reaches level 4
- **THEN** Ana's player list shows level 4 next to his name

### Requirement: Levels react at once in groups
In a group, buying a level and spending a point SHALL show on the player's own screen as quickly as in solo. The server alone decides, and corrects the screen when it differs.

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms puts a point into movement speed
- **THEN** they are faster at once, and don't jump back when the server replies
