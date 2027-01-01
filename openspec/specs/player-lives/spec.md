# player-lives Specification

## Purpose

Defines a player's lives: how many a run starts with, the Extra Life upgrade that raises them, what losing one does, and how lives are earned back during a run by kills and by waves.

## Requirements

### Requirement: Lives
Every player in a run SHALL have a number of lives, from 1 up to their maximum. The maximum is 1 plus the Extra Life level (0 to 3). Every run starts with full lives. A player whose lives run out is out of the run.

#### Scenario: Default
- **WHEN** Extra Life is at level 0 and a run starts
- **THEN** the player has 1 life of 1

#### Scenario: Bought lives
- **WHEN** Extra Life is at level 2 and a run starts
- **THEN** the player has 3 lives of 3

### Requirement: Losing a life
When an unshielded player with 2 or more lives is hit by an enemy, a shooter, the boss, a boss shot or a shooter shot outside a safety window, they SHALL lose one life instead of being out. Whatever hit them is removed, except the boss, which stays as it is. Then they can't be hurt for 2 seconds and are drawn blinking. A shield is always used before a life. A hit with 1 life left puts the player out, as before.

#### Scenario: Spare life
- **WHEN** a player with 3 lives and no shield touches a tier-4 enemy
- **THEN** they have 2 lives, the enemy is removed, and the run goes on

#### Scenario: Safety after a lost life
- **WHEN** another enemy touches the player 1.5 seconds after they lost a life
- **THEN** nothing happens to the player

#### Scenario: Shield first
- **WHEN** a shielded player with 2 lives is hit
- **THEN** the shield is used up and they still have 2 lives

#### Scenario: Last life
- **WHEN** a player with 1 life and no shield is hit
- **THEN** they are out of the run

### Requirement: A life for kills
Each player SHALL count their kills since their last life from kills. Reaching the number the current wave asks for (100 in waves 1–19, 200 in waves 20–30, 400 from wave 31) gives them one life, up to their maximum, and restarts the count; kills already counted carry over when the number goes up. A kill is an enemy or shooter removed completely by that player's gun, cannons, grenades, laser or turrets, or the boss when their hit defeats it. Tier drops, shield and life removals don't count.

#### Scenario: Hundredth kill
- **WHEN** a player with 1 life of 3 has 99 kills this run and shoots down a red enemy
- **THEN** they have 2 lives, and the next life comes at 200 kills

#### Scenario: Tier drop
- **WHEN** a player's bullet turns a white enemy blue
- **THEN** their kill count does not change

#### Scenario: Turret kill
- **WHEN** Ana's turret shoots down a red enemy
- **THEN** it counts as Ana's kill

#### Scenario: Full lives
- **WHEN** a player with 3 lives of 3 makes their 100th kill
- **THEN** they still have 3 lives, and the next life comes at 200 kills

#### Scenario: Waves 20 to 30
- **WHEN** a player with 1 life of 3 has 199 kills since their last life from kills during wave 24 and shoots down a red enemy
- **THEN** they have 2 lives, and the count starts again from 0

#### Scenario: Count carries over
- **WHEN** a player has 60 kills toward a life as wave 20 begins
- **THEN** they need 140 more kills for that life

#### Scenario: Wave 31 and later
- **WHEN** a player makes their 200th kill since their last life from kills during wave 33
- **THEN** they get no life yet, and the next comes at 400

#### Scenario: New run
- **WHEN** a run ends with 150 kills counted toward a life and the next run starts
- **THEN** the count starts at 0

### Requirement: A life for every 5 waves
Every player still in the run SHALL get one life, up to their maximum, each time the run reaches wave 6, 11, 16 and so on (every 5 waves passed). A refill at full lives is not kept. This is independent of kills.

#### Scenario: Wave 6
- **WHEN** a player with 1 life of 2 is still in the run as wave 6 begins
- **THEN** they have 2 lives

#### Scenario: Both counters
- **WHEN** a player with 1 life of 4 makes their 100th kill during wave 10, and wave 11 then begins
- **THEN** they have 3 lives

### Requirement: Extra Life upgrade
The shop SHALL offer Extra Life on key 1, the first row of the upgrades, with levels 0 to 3: level 1 costs 400 coins, level 2 costs 800 and level 3 costs 1,200; at level 3 it shows MAX and can't be bought. It is bought like any upgrade, saved with the progress (an older save loads at level 0) and cleared by a progress reset. Bought in the pause shop, the new life is also added at once to every player still in the run.

#### Scenario: Buying Extra Life
- **WHEN** the wallet holds 500 coins, Extra Life is at level 0, and the player presses 1
- **THEN** Extra Life becomes level 1 and the wallet holds 100 coins

#### Scenario: Bought while paused
- **WHEN** a player with 1 life of 2 pauses the run and buys Extra Life level 2
- **THEN** they resume with 2 lives of 3

#### Scenario: Tapping the row
- **WHEN** a touch player taps the Extra Life row
- **THEN** it works like pressing 1

### Requirement: Lives in a group
In a group the Extra Life level SHALL be shared like every upgrade, but each player has their own lives, their own kill count and their own refills. A player who joins during a run watches until the next run, as before.

#### Scenario: Own lives
- **WHEN** Ana and Bo both start with 2 lives and Ana is hit once
- **THEN** Ana has 1 life and Bo still has 2

#### Scenario: Own kills
- **WHEN** Ana has 60 kills and Bo has 40 kills this run
- **THEN** neither gets a life from kills

### Requirement: Lives on the HUD
While a run is in progress and the player's maximum is more than 1, the HUD SHALL show their lives as hearts (full for each life held, empty up to the maximum) and how far the next life is, as "next ♥: 37 kills · 2 waves". With a maximum of 1 nothing about lives is shown.

#### Scenario: Hearts
- **WHEN** a player with 2 lives of 4 has 63 kills this run during wave 8
- **THEN** the HUD shows 2 full and 2 empty hearts and "next ♥: 37 kills · 3 waves"

#### Scenario: No upgrade
- **WHEN** Extra Life is at level 0
- **THEN** the HUD shows no hearts

### Requirement: Restoring lives in the pause shop
In the pause shop, key 0 SHALL give the player who presses it all their missing lives, up to their maximum, for 1,000 coins per missing life from the wallet. Nothing happens if none is missing, the wallet can't pay for all of them, the player is out or only watching, or no run is paused. It can be bought in every pause. The counts toward the next life from kills and from waves stay as they are.

#### Scenario: All back
- **WHEN** a player with 1 life of 4 and 3,500 coins pauses and presses 0
- **THEN** they have 4 lives of 4 and 500 coins

#### Scenario: Not enough for all
- **WHEN** a player with 1 life of 4 and 2,999 coins presses 0 in the pause shop
- **THEN** nothing changes

#### Scenario: Full lives
- **WHEN** a player with 2 lives of 2 presses 0 in the pause shop
- **THEN** nothing changes

#### Scenario: Own lives in a group
- **WHEN** Ana has 1 life of 3, Bo has 2 of 3, the group's wallet holds 5,000 coins, and Ana presses 0
- **THEN** Ana has 3 lives, Bo still has 2, and the wallet holds 3,000 coins

#### Scenario: Out of the run
- **WHEN** Cy, who is out, presses 0 in the group's pause shop
- **THEN** nothing changes, and Cy can only come back with a revive

#### Scenario: After a run
- **WHEN** a player presses 0 in the shop after a run
- **THEN** nothing changes
