# adventure-skills Specification

## Purpose

Defines the mana of players in an adventure, the skill of each class that uses it, and the potions that refill mana and lives.

## Requirements

### Requirement: Mana
Every player SHALL have mana: 100 at most at the start, and 20 more for each skill point put into it. It is full at the start, after being brought back and after continuing, and refills by 5 per second while the player lives. A bar on the screen shows it next to the lives. Only skills use it: Dash, the boss weapons and attacks don't.

#### Scenario: Refilling
- **WHEN** a player with 20 of 100 mana waits for 10 seconds
- **THEN** they have 70

#### Scenario: Full
- **WHEN** a player with full mana waits
- **THEN** it stays at the most they can have

#### Scenario: More mana
- **WHEN** a player with 100 of 100 mana puts a point into it
- **THEN** they have 120 at most, and the 20 more refill by themselves

#### Scenario: Bag open alone
- **WHEN** a solo player has the bag open for 10 seconds
- **THEN** their mana has not gone up

### Requirement: A skill for each class
A player SHALL use the skill of their class with key F or the touch button Skill, from the start of the adventure, for 40 mana and at most once per second. With less mana nothing happens, and the screen shows that it isn't enough. Its damage grows with the level of the weapon in hand, like that of an attack. It works in every room, doesn't interrupt shooting, and walls and closed doors protect what is behind them.

#### Scenario: Twice, then wait
- **WHEN** a player with 100 mana presses F three times, each 1 second after the last
- **THEN** two skills come, and the third needs about 2 more seconds of refilling

#### Scenario: Not enough
- **WHEN** a player with 30 mana presses F
- **THEN** nothing is used, and the mana bar shows that it isn't enough

#### Scenario: Better weapon
- **WHEN** a Mage puts 3 damage power-ups into the wand in their hand
- **THEN** their skill deals 4 times as much as before

#### Scenario: Dead
- **WHEN** a dead player presses F
- **THEN** nothing happens

#### Scenario: Not in Survival
- **WHEN** a player presses F in Survival
- **THEN** nothing happens

### Requirement: Volley
A Hunter's skill SHALL be a volley: 9 bullets at once, spread over 50° around the aim. Each flies like a bullet of the Pistol and deals twice as much. Piercing, Ricochet and Frost rounds work for them as for other bullets.

#### Scenario: A group of enemies
- **WHEN** a Hunter with an empty Pistol uses it at 9 red chasers that stand side by side in front of them
- **THEN** most of them are defeated

#### Scenario: Close to a boss
- **WHEN** all 9 bullets hit a boss
- **THEN** it loses 18 health

### Requirement: Fire nova
A Mage's skill SHALL be a ring of fire that grows from where they stand to 200 units within a quarter of a second. It deals 16 damage at weapon level 0, and 16 more for each level, to every enemy and boss it reaches, each once.

#### Scenario: Surrounded
- **WHEN** six enemies with 10 health stand around a Mage, 150 units away with nothing in between
- **THEN** all six are defeated

#### Scenario: Too far
- **WHEN** an enemy is 300 units away
- **THEN** nothing happens to it

### Requirement: Whirl
A Warrior's skill SHALL be a stab all around: it hits every enemy and boss whose edge is within 150 units, on every side, for 30 damage at weapon level 0 and 30 more for each level, each once. It stops enemies' shots as stabs do, and shields of ice stop it as they stop stabs.

#### Scenario: From behind
- **WHEN** a Warrior aims to the right, and an enemy with 20 health stands 100 units to the left
- **THEN** the whirl defeats it

#### Scenario: Shots
- **WHEN** three shots of shooters are within 100 units of them
- **THEN** all three are gone

### Requirement: Potions
Health and mana potions SHALL be carried in the bag. A health potion gives its drinker 1 lost life back, and a mana potion all their mana. One is drunk with key 4 (health) or 5 (mana), a button in the bag, or a touch button that shows only while the player has one, and is then gone. With no life missing, or full mana, none is drunk. They stay with a dead player. The screen shows how many of each the player has.

#### Scenario: In a fight
- **WHEN** a player with 1 of 3 lives and 2 health potions presses 4
- **THEN** they have 2 of 3 lives and 1 potion

#### Scenario: Nothing missing
- **WHEN** a player with all their lives presses 4
- **THEN** they keep the potion, and see that they have all their lives

#### Scenario: Mana
- **WHEN** a player with 10 of 140 mana presses 5 with a mana potion
- **THEN** they have 140

#### Scenario: In a shop
- **WHEN** a player with a shop open presses 4
- **THEN** they buy what has number 4 there, and drink nothing

#### Scenario: Tampered request
- **WHEN** a browser asks to drink a potion that its player doesn't have
- **THEN** nothing happens

### Requirement: Skills and potions in groups
Skills and potions SHALL react at once on the player's own screen, and everyone SHALL see the skills of the others. The server alone decides what a skill hits and what is drunk. No skill or potion affects teammates.

#### Scenario: Slow connection
- **WHEN** a Mage whose round trip to the server takes 200 ms presses F
- **THEN** the ring is seen at once and only once, and 40 mana are used once

#### Scenario: Teammate
- **WHEN** Ben stands inside Ana's whirl
- **THEN** nothing happens to him
