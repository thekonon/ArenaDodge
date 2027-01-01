# Spec Delta

## MODIFIED Requirements

### Requirement: Laser bot
A laser bot SHALL fly around its owner, over walls and out of reach of everything. Every second on Easy, and every 3 seconds on Medium and Hard, it fires a laser at the enemy or boss nearest to its owner that is within 400 units of them with no wall in between. That deals 5 damage plus the extra damage of the owner's bullets, all to this one target. With nothing to shoot at it waits, and fires as soon as something is there. Its description names both times.

#### Scenario: Every 3 seconds
- **WHEN** a player on Medium or Hard with a bot and no damage bonuses stands still for 9 seconds, 200 units from a boss that they don't shoot at
- **THEN** the bot has fired 3 or 4 times, and each shot took 5 health

#### Scenario: Every second on Easy
- **WHEN** a player does the same on Easy
- **THEN** the bot has fired 9 or 10 times, and each shot took 5 health

#### Scenario: With bonuses
- **WHEN** the owner has the piercing power and 2 damage power-ups, and the bot hits a boss
- **THEN** the boss loses 8 health

#### Scenario: Nearest first
- **WHEN** a chaser with 4 health is 150 units away and a shooter 300 units
- **THEN** the chaser is defeated by the next shot, and the shooter isn't hit by it

#### Scenario: Behind a wall
- **WHEN** the only enemy within 400 units is behind a wall
- **THEN** the bot doesn't fire, and does so at once when the owner steps out and can see it

#### Scenario: Changing rooms
- **WHEN** the owner walks onto a teleport
- **THEN** the bot is with them in the next room

#### Scenario: Slow connection
- **WHEN** a player on Easy whose round trip to the server takes 200 ms fights with a bot for 10 seconds
- **THEN** their screen shows about as many of its shots as the server counts, none of them twice
