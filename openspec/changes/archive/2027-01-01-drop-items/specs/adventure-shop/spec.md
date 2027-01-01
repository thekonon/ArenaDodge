# adventure-shop Delta

## ADDED Requirements

### Requirement: Dropping coins
In a group's adventure the inventory SHALL show the player's coins with a button that drops 50 of them, or all if they have fewer. They lie in a pile where the player stands. Coins dropped at the same place, before the player goes away, make one pile. Without coins, and in a solo adventure, there is no such button.

#### Scenario: For a teammate
- **WHEN** Ana with 130 coins drops coins once and Ben walks over them
- **THEN** Ana has 80 and Ben 50 more

#### Scenario: The rest
- **WHEN** Ana with 30 coins drops coins
- **THEN** 30 lie on the ground, she has 0, and the button is gone

#### Scenario: Three times
- **WHEN** Ana with 200 coins drops coins three times without moving
- **THEN** one pile of 150 lies there

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms drops coins
- **THEN** they lie there at once on their screen, and the number of their coins doesn't jump back

## MODIFIED Requirements

### Requirement: Taking coins
The first living player whose character's centre comes within 30 units of coins SHALL get all of that pile, and nobody else does. If two arrive in the same moment, one of them gets it. Nobody takes coins they dropped themselves before they have been further away from them. Players see their own coins on the screen during the whole adventure.

#### Scenario: First one there
- **WHEN** Ana with 20 coins walks over a pile of 10 while Ben is 100 units away
- **THEN** Ana has 30 coins, Ben has as many as before, and the pile is gone on both screens

#### Scenario: Both at once
- **WHEN** Ana and Ben reach a pile in the same moment
- **THEN** exactly one of them gets it

#### Scenario: Dropped yourself
- **WHEN** Ana drops 50 coins and stays where she is, and then Ben walks over them
- **THEN** they are Ben's
