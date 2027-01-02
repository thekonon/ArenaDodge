# adventure-shop Specification

## Purpose

Defines the money of an adventure: the coins that defeated enemies leave, and the shops where players spend them on a few basic levels.

## Requirements

### Requirement: Enemies leave coins
An enemy defeated by a player's weapon or a turret SHALL leave coins where it was: a chaser, runner or snowball 5 and any other 10 for each hit it takes at full health, but a fire hound 20, a fire spitter 30 and a golem 50, a plain boss 100, an arena's boss 200. Bosses spread theirs over piles. One that touches a player or turret, explodes, is in a practice room, was brought by a boss, is a small snowball, or is gone because its boss fell, leaves none. Medium and Hard halve this, see below.

#### Scenario: Yellow chaser
- **WHEN** on Easy a player's bullets defeat a chaser that takes 2 hits
- **THEN** 10 coins lie where it was

#### Scenario: Shooter
- **WHEN** on Easy a turret defeats a shooter that takes 1 hit
- **THEN** 10 coins lie where it was

#### Scenario: Touched
- **WHEN** a chaser touches a player and disappears
- **THEN** it leaves no coins

#### Scenario: Brought by a boss
- **WHEN** a player defeats 10 enemies that the laser boss brought
- **THEN** none of them leaves coins

#### Scenario: Boss defeated
- **WHEN** on Easy the wave boss is defeated
- **THEN** several piles, 200 coins together, lie around its place, where players can walk to all of them

#### Scenario: Exploded
- **WHEN** a bomber explodes
- **THEN** it leaves no coins

#### Scenario: Other weapons
- **WHEN** on Easy a laser bot's laser or a blast wave defeats a chaser that took 1 hit at full health
- **THEN** 5 coins lie where it was

#### Scenario: Snowball
- **WHEN** on Easy a player's bullets defeat a snowball that takes 1 hit, and then both small ones
- **THEN** 5 coins lie where it was, and none where they were

#### Scenario: Golem
- **WHEN** on Easy a player defeats a magma golem with 400 hits
- **THEN** 50 coins lie where it was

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

### Requirement: Coins belong to the adventure
Everyone SHALL begin an adventure with 0 coins, also when it starts again. Coins never change the coins, wallet or total score of Survival, nor the other way round. A player who dies keeps their coins, and nobody can take them. One who leaves the group or loses the connection has their coins again when they join again.

#### Scenario: Survival wallet
- **WHEN** a player with 900 coins in Survival starts a solo adventure, earns 200 and leaves
- **THEN** they began it with 0 coins, and have 900 in Survival

#### Scenario: Dying
- **WHEN** Ben dies with 80 coins, and Ana walks over his body
- **THEN** Ana gets nothing, and Ben has 80 when he is brought back

#### Scenario: Playing again
- **WHEN** a group that has lost starts the adventure again
- **THEN** everyone has 0 coins, and none lie on the ground

#### Scenario: Leaving with coins
- **WHEN** Ana leaves with 120 coins and joins again
- **THEN** she has 120 coins, and nobody could pick them up meanwhile

### Requirement: Visiting a shop
A shop SHALL be a place in a room that looks different from everything else. A living player within 60 units of it sees how to open it, and does so with E or the touch Shop button. E, Esc or Close close it; P closes it and opens the menu. While it is open, a solo adventure stands still. In a group only the player's own character stands still, the others play on, and several players can be in the same shop at once. When a player dies with it open, it closes.

#### Scenario: Opening
- **WHEN** a player stands 50 units from a shop and presses E
- **THEN** the shop opens with its goods and their coins

#### Scenario: Too far away
- **WHEN** a player presses E 200 units from the nearest shop
- **THEN** nothing happens

#### Scenario: Two at once
- **WHEN** Ana and Ben both have the shop open
- **THEN** each sees their own coins and levels, and can buy without waiting

#### Scenario: Not in Survival
- **WHEN** a player presses E in Survival
- **THEN** nothing happens

### Requirement: What a shop sells
Every shop SHALL sell the same goods, with a click, a tap or the number keys, in this order:

- attack speed: 2 levels, 60 and 120 coins
- movement speed: 2 levels, 40 and 80 coins
- damage: 2 levels, 80 and 160 coins
- a heart, in groups only: 60 coins, as often as wanted
- restore lives: 100 coins per missing life

A level is the same buff or power-up that bosses or rooms have, only for its buyer. The 2 levels count per player in all shops together, whatever they found.

#### Scenario: First level
- **WHEN** a player with 100 coins buys attack speed
- **THEN** they have 40 coins, fire 20% more often from then on, and its next level costs 120

#### Scenario: Teammate
- **WHEN** Ana, a Hunter with a Pistol, has bought both levels of damage and put them in, and Ben has bought none
- **THEN** each of Ana's bullets deals 2 more damage, Ben's deal as much as before, and Ben can buy both levels

#### Scenario: The other shop
- **WHEN** a player who bought both levels of movement speed in one shop opens another one
- **THEN** movement speed is sold out for them there too

#### Scenario: Found ones don't count
- **WHEN** a player who has found 2 movement speed buffs opens a shop
- **THEN** they can still buy both levels, and with them walk 40% faster

#### Scenario: Keys alone and in a group
- **WHEN** a player who misses 1 life and has 100 coins presses the key next to "Restore lives"
- **THEN** it is key 4 in a solo adventure and key 5 in a group, and they have the life back

### Requirement: When something can't be bought
A shop SHALL sell nothing that the player can't pay for, has bought twice, or has no use for: a buff of which 5 count already, or restored lives when none is missing. It shows why, and that better powers come from bosses. Hearts aren't shown to solo players at all. One press buys at most one thing, and coins never fall below 0.

#### Scenario: Too expensive
- **WHEN** a player with 50 coins presses 1 for attack speed at 60
- **THEN** they still have 50 coins and no buff, and see that they need 10 more

#### Scenario: Sold out
- **WHEN** a player has bought 2 levels of damage
- **THEN** it says that there is no more here and that bosses leave more, and pressing 3 does nothing

#### Scenario: Heart alone
- **WHEN** a solo player opens a shop
- **THEN** they see four goods numbered 1 to 4, and no heart; key 5 does nothing

#### Scenario: Opened with a finger
- **WHEN** a touch player taps the Shop button, and a good's button appears under their finger
- **THEN** the shop opens and nothing is bought

#### Scenario: No life missing
- **WHEN** a player with 3 of 3 lives and 500 coins presses the key of "Restore lives"
- **THEN** they still have 500 coins, and it says that they have all their lives

### Requirement: Keeping what was bought
What a player bought SHALL be kept and lost like the same things found on the ground: everything stays with the dead but their hearts, which lie at the body for anyone to take, and all of it stays with a player who leaves the group and joins again. Leaving never lets a player buy a level again.

#### Scenario: Brought back
- **WHEN** a player who bought 2 levels of damage dies and is brought back
- **THEN** they still have both, and damage is still sold out for them

#### Scenario: Two bought hearts
- **WHEN** a player who bought 2 hearts brings back a teammate
- **THEN** they have 1 heart left

#### Scenario: Joining again
- **WHEN** a player who bought 2 levels of damage leaves the group and joins again
- **THEN** they still have both, and damage is still sold out for them

### Requirement: Buying reacts at once in groups
In a group, taking coins and buying SHALL show on your own screen as quickly as in solo. The server alone decides where enemies leave coins, who gets them and what is bought, and corrects your screen when it differs.

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms buys damage with enough coins
- **THEN** their coins and level change at once on their screen, and stay so when the server replies

#### Scenario: Teammate was first
- **WHEN** the server gave a pile to Ben, Ana's screen showed it as hers, and she buys something that she can only pay for with it
- **THEN** nothing is bought, and a moment later she sees the coins she really has

#### Scenario: Tampered request
- **WHEN** a browser asks to buy something while its player is in a room without a shop
- **THEN** the server sells nothing

### Requirement: Restoring lives in a shop
Buying "Restore lives" SHALL give the buyer, and nobody else, all their missing lives at once, up to their full number (see `adventure-enemies`), for 100 coins per missing life. It can be bought again whenever lives are missing. The shop shows how many are missing and the price for all of them. It is no item: nothing is added to the inventory, and the player sees that their lives are restored, not that they got an extra life.

#### Scenario: Two of seven
- **WHEN** a player with 2 of 7 lives and 620 coins buys it
- **THEN** they have 7 of 7 lives and 120 coins

#### Scenario: Again later
- **WHEN** they then lose 1 life and open a shop
- **THEN** it costs 100 coins

#### Scenario: Everything fits
- **WHEN** a player without coins opens a shop in a group, on a desktop or a phone
- **THEN** the whole window with all its goods and Close is inside the screen

#### Scenario: Only the buyer
- **WHEN** Ana and Ben both have 1 of 3 lives, and Ana buys it
- **THEN** Ana has 3 lives and Ben still has 1

#### Scenario: Not enough for all
- **WHEN** a player with 2 of 7 lives and 450 coins presses its key
- **THEN** they still have 2 lives and 450 coins, and see that they need 50 more

#### Scenario: Pressed twice
- **WHEN** a player in a group with a slow connection presses 5 twice quickly
- **THEN** they pay once

### Requirement: Fewer coins on Medium and Hard
On Medium and Hard, enemies and bosses SHALL leave half the coins. Where half of an amount isn't a whole number, it is rounded up and down in turn, so that the sum is right to one coin. Coins that players drop are never halved.

#### Scenario: Two red chasers
- **WHEN** two chasers that take 1 hit are defeated one after another on Medium
- **THEN** the first leaves 3 coins and the second 2

#### Scenario: Boss on Hard
- **WHEN** an arena's boss is defeated on Hard
- **THEN** it leaves several piles, 100 coins together

#### Scenario: A player's purse
- **WHEN** Ben, who has 80 coins on Medium, drops 50 of them
- **THEN** 50 coins lie there, and he has 30

### Requirement: Coins of a fight room only once on Hard
On Hard an enemy of a fight room that has left its coins once SHALL leave none when it comes again after the fight has started over, until the adventure starts again.

#### Scenario: Out and in again
- **WHEN** a player on Hard defeats the first wave, walks out, comes back and defeats it again
- **THEN** the second time it leaves no coins

#### Scenario: The rest of the room
- **WHEN** they then defeat the second wave for the first time
- **THEN** its enemies leave coins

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
