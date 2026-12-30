# built-walls Specification

## Purpose

Walls are consumables a player buys while the run is paused and places on the map at once: they block movement and enemies' paths, and they soak up enemy shots until destroyed.

## Requirements

### Requirement: Buying a wall places it at once
In the pause shop, buying a wall (key 8, 200 coins) SHALL open a placement view over the frozen run. The wall, 160 × 20 units, follows the cursor (the finger on touch). R or a right-click turns it between lying and standing, a click places it, and Esc cancels and refunds the 200 coins. Afterwards the pause shop is shown again. If the run resumes during placement, it is cancelled and refunded too.

#### Scenario: Placing
- **WHEN** a player buys a wall in the pause shop and clicks on open floor
- **THEN** the wall stands there, 200 coins were paid, and the pause shop is shown again

#### Scenario: Rotating
- **WHEN** the player presses R during placement
- **THEN** the ghost turns from 160 × 20 to 20 × 160

#### Scenario: Cancelling
- **WHEN** the player presses Esc during placement
- **THEN** no wall is placed and the 200 coins are back in the wallet

#### Scenario: Run resumes during placement
- **WHEN** a player who is out is placing a wall and the players in the run are all ready
- **THEN** the run resumes, no wall is placed, and the 200 coins are back in the wallet

### Requirement: Where a wall can stand
A wall SHALL be placed only inside the map, clear of every wall and turret, not touching any player, enemy, shooter or the boss. Placing it must not cut off any part of the map that enemies, including the boss, can reach. The ghost is drawn red where it can't stand, and a click there places nothing.

#### Scenario: Not on a player
- **WHEN** the ghost overlaps a player and the player clicks
- **THEN** no wall is placed and placement goes on

#### Scenario: No sealing off
- **WHEN** the ghost would close the last gap into a room
- **THEN** it is red and a click places nothing

### Requirement: Built walls block like walls
A placed wall SHALL block players, enemies, shooters and the boss like the map's walls, and enemies find their way around it.

#### Scenario: Going around
- **WHEN** a wall stands between an enemy and the only player
- **THEN** the enemy walks around it

### Requirement: Built walls take enemy shots
A placed wall SHALL have 10 HP. Each shooter or boss shot that hits it is removed and takes 1 HP, and at 0 HP the wall is removed. Players' bullets and grenades pass through it and never damage it. A damaged wall shows its HP.

#### Scenario: Soaking shots
- **WHEN** 10 shooter shots hit a wall
- **THEN** the wall is gone

#### Scenario: Shooting over your wall
- **WHEN** a player fires at an enemy behind a built wall
- **THEN** the bullet passes through the wall and can hit the enemy

### Requirement: Two walls each
Each player SHALL have at most 2 of their walls standing at once. While 2 stand, the pause shop shows the wall row as "2/2 placed" and key 8 buys nothing. Walls are only sold in the pause shop: the shop after a run shows the row as unavailable.

#### Scenario: Limit
- **WHEN** a player with 2 walls standing presses 8 in the pause shop
- **THEN** nothing is bought

#### Scenario: Room again
- **WHEN** one of their walls is destroyed
- **THEN** they can buy and place another

### Requirement: Built walls last for the run
A placed wall SHALL stay through wave changes until destroyed, the group teleports (see `teleport-mode`) or the run ends. When a new run starts, no built wall stands.

#### Scenario: New run
- **WHEN** a new run starts
- **THEN** no built walls are standing

#### Scenario: Left behind
- **WHEN** a group teleports to another map
- **THEN** no built walls are standing there
