# adventure-classes Specification

## Purpose

Defines the three classes of an adventure, the weapons each of them can use, what an attack with each weapon does, and how players upgrade a weapon.

## Requirements

### Requirement: Three classes
Every player of an adventure SHALL be a Hunter, a Mage or a Warrior from its start to its end. A Hunter shoots bullets, a Mage magic balls, which deal more damage but come less often, and a Warrior stabs, which deal huge damage but only close up. A Warrior has 2 lives more than the others whenever they get 2: at the start, when continuing and when brought back. Everyone begins with the first weapon of their class. In all else classes are alike.

#### Scenario: Three in a group
- **WHEN** Ana plays as a Mage, Ben as a Warrior and Cy as a Hunter
- **THEN** Ana has a Magic wand, Ben a Knife and 4 lives, Cy a Pistol, and Ana and Cy have 2 lives

#### Scenario: Starting again
- **WHEN** a lost or completed adventure starts again
- **THEN** everyone still has their class, and only its first weapon

#### Scenario: Coming back
- **WHEN** a Mage loses the connection, chooses Hunter in the lobby and joins the same group again
- **THEN** they are the Mage they were

#### Scenario: Survival
- **WHEN** a player who has chosen Warrior plays Survival
- **THEN** they shoot as always

### Requirement: Weapons of each class
Each class SHALL have three weapons: Hunters the Pistol, Shotgun and Sniper rifle, Mages the Magic wand, Storm staff and Fire staff, Warriors the Knife, Sword and Spear. Without upgrades they deal per hit, and come every: Pistol 1, 1/6 s; Shotgun 5 bullets of 2, 1 s; Sniper rifle 10, 5/6 s; Magic wand 4, 1/2 s; Storm staff 3 balls of 3, 2/3 s; Fire staff 7, 3/4 s; Knife 8, 1/3 s; Sword 14 and Spear 18, 1/2 s. All that makes a player shoot more often counts for each of them.

#### Scenario: Pistol
- **WHEN** a Hunter in a group without buffs holds Space for 1 second with the Pistol
- **THEN** exactly 6 bullets are fired, and each deals 1 damage

#### Scenario: Wand
- **WHEN** a Mage without buffs holds Space for 10 seconds
- **THEN** 20 or 21 balls are fired, and a boss loses 4 health to each

#### Scenario: Attack speed
- **WHEN** a Warrior with 5 attack speed buffs holds Space for 10 seconds with the Knife
- **THEN** they stab 60 times, give or take one, instead of 30

#### Scenario: Through a row
- **WHEN** a ball of the Magic wand flies at five red chasers in a row
- **THEN** the first four are defeated, and the fifth isn't hit

### Requirement: Stabs
A stab SHALL hit every enemy and boss at once whose edge is within its reach and in front of the player: 100 units and 90° with the Knife, 110 units and 150° with the Sword, 150 units and 50° with the Spear. Walls and closed doors protect what is behind them, and shields stop it as they stop bullets. It also removes enemies' shots that it reaches. It hurts nobody further away. Frost rounds and the Power core work for stabs too; Ricochet doesn't.

#### Scenario: Two in front, one behind
- **WHEN** two chasers with 3 hits each are 50 units in front of a Warrior, one is 50 units behind, and they stab with the Knife
- **THEN** the two in front are defeated, and the one behind isn't hurt

#### Scenario: Too far
- **WHEN** a boss's edge is 130 units away
- **THEN** the Knife doesn't hurt it, and the Spear does

#### Scenario: Behind a wall
- **WHEN** a thin wall is between a Warrior and an enemy 40 units away
- **THEN** a stab doesn't hurt it

#### Scenario: A shot
- **WHEN** a shooter's shot is 50 units in front of a Warrior who stabs towards it
- **THEN** the shot is gone

### Requirement: Warriors and targets
In a room with puzzle targets, each stab SHALL also send a gust of wind along the aim that flies like a bullet. It lights targets, hurts nobody, and nobody stops it but walls. So Warriors can solve every puzzle alone.

#### Scenario: Target across the room
- **WHEN** a Warrior stabs towards a target 400 units away with no wall in between
- **THEN** the target lights up

#### Scenario: Enemy in between
- **WHEN** an enemy stands 300 units away on the gust's way
- **THEN** it isn't hurt, and the target behind it lights up

### Requirement: Fire staff
Where a ball of the Fire staff hits an enemy, a boss, a target or a wall, it SHALL burst: a wave grows to 70 units around that point within a quarter of a second and deals 2 damage, plus 2 for each level of the staff, to every enemy and boss it reaches, each once. The ball itself ends there. Walls protect what is behind them.

#### Scenario: A group of enemies
- **WHEN** a ball hits one of three chasers with 2 hits that stand within 40 units of each other
- **THEN** all three are defeated

### Requirement: Google blaster
The Google blaster SHALL be a weapon for every class. Every 2 seconds it shoots a big green ball that deals 500 damage, plus 5 for each level, to the enemy or boss it hits, and ends there or at a wall. Where it ends, a green blast wave grows to 130 units within a quarter of a second and deals 100 damage to every enemy and boss it reaches, each once, also the one that was hit. Walls protect what is behind them. It hurts no player and no turret, and pushes nobody.

#### Scenario: A boss
- **WHEN** a player without upgrades hits a boss with a ball
- **THEN** it loses 600 health in all

#### Scenario: Golems next to each other
- **WHEN** a ball hits a golem with 400 hits, and another golem and a hound with 120 hits stand within 100 units of it
- **THEN** the first golem is defeated, the other one has 300 hits left and the hound 20

#### Scenario: Into a wall
- **WHEN** a ball hits a wall 60 units from an enemy, with no wall between that point and the enemy
- **THEN** the wave deals 100 damage to it

#### Scenario: Teammates
- **WHEN** Ben stands where Ana's ball bursts
- **THEN** he loses no life

### Requirement: Finding weapons
Weapons SHALL lie on the ground like items. Only a player of their class picks one up, and only the first of its kind; it then still lies there for the others. In the sample world the second weapon of each class lies in the third level of each kingdom, the third one in the Workshop, and the Google blaster at the Ice Throne once the Frost King is defeated. Weapons stay with their owner until the adventure ends, also after death, unless they drop them (see `adventure-items`).

#### Scenario: Other class
- **WHEN** a Mage walks over a Shotgun
- **THEN** it stays there, and the Mage doesn't have it

#### Scenario: Two Hunters
- **WHEN** Ana and Ben, both Hunters, walk over the same Shotgun one after the other
- **THEN** both have one

#### Scenario: In another kingdom
- **WHEN** a Hunter with a Shotgun walks over another one
- **THEN** nothing happens, and it looks faded to them

### Requirement: Changing weapons
A player SHALL choose the weapon in their hands in the inventory, or go on to their next one with X. A newly found weapon goes into the inventory. The time until the next attack goes on while changing. Everyone sees which weapon a player holds.

#### Scenario: In the inventory
- **WHEN** a Hunter chooses the Shotgun in the inventory and presses "Take in hand"
- **THEN** it is in the weapon slot, the Pistol is among the items, and they shoot with the Shotgun

#### Scenario: With X
- **WHEN** a Warrior with Knife and Sword holds the Sword and presses X twice
- **THEN** they hold the Knife and then the Sword

#### Scenario: No shortcut
- **WHEN** a player fires the Google blaster and changes to the Pistol at once
- **THEN** the first bullet comes when the blaster would have been ready again

### Requirement: Upgrading a weapon
Damage power-ups, the piercing power, heavy rounds, Master rounds and the Power core SHALL be upgrades: they work only in a weapon. U or the Upgrade button puts all that a player carries into the weapon in their hands, and the inventory those of one kind. They raise its level by 1, 1, 3, 6 and 0. Each level adds as much damage as the weapon deals without upgrades, except the Google blaster. Upgrades can be taken out at any time, all at once, and work again in any weapon.

#### Scenario: Three damage power-ups
- **WHEN** a Mage with the Magic wand and 3 damage power-ups presses U and hits a boss
- **THEN** it loses 16 health instead of 4, and the inventory holds no damage power-ups any more

#### Scenario: Not put in yet
- **WHEN** a player has picked up 3 damage power-ups and doesn't press U
- **THEN** their weapon deals as much as before, and the screen says that 3 upgrades are waiting and which key uses them

#### Scenario: Another weapon
- **WHEN** a Hunter takes the upgrades out of the Pistol, takes the Shotgun in hand and presses U
- **THEN** the Shotgun has the level that the Pistol had, and the Pistol is at 0

#### Scenario: Weapon level
- **WHEN** a player holds a Pistol with 2 damage power-ups and heavy rounds in it
- **THEN** the screen says "Pistol +5"

#### Scenario: After death
- **WHEN** a player dies and is brought back
- **THEN** their weapons have all the upgrades they had

#### Scenario: Tampered request
- **WHEN** a browser asks to put in, take out, put on or hold something that its player doesn't have
- **THEN** nothing happens

### Requirement: Classes in groups
Attacks, changing weapons and upgrades SHALL show on the player's own screen as quickly as in solo, and the server decides what is hit. Everyone sees the balls, stabs and waves of the others.

#### Scenario: Slow connection
- **WHEN** a Warrior whose round trip to the server takes 200 ms presses Space
- **THEN** the stab is seen at once, and only once
