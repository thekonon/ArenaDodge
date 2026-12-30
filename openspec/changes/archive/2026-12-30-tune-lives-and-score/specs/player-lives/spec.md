## RENAMED Requirements

- FROM: `### Requirement: A life for every 100 kills`
- TO: `### Requirement: A life for kills`

## MODIFIED Requirements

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
