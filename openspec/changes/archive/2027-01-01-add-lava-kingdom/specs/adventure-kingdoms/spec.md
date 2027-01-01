# Spec Delta

## ADDED Requirements

### Requirement: Portal yard
The right half of the starting area SHALL be a yard with a craftsman and six portals, to the arenas of the three kingdoms, the Throne Room, the Ice Throne and the Volcano's Heart. A sign in the colour of its level names each, and another says when they open. Each of those arenas has a portal back to the yard, which works once its boss is defeated.

#### Scenario: Back to a boss
- **WHEN** a group died at the laser boss, continues at the crossroads and walks to the yard
- **THEN** its portal takes them straight into the Observatory, and the fight begins

#### Scenario: After a boss
- **WHEN** the Frost King is defeated and a player steps on the portal in his arena
- **THEN** they are in the yard, and can walk to the crossroads

#### Scenario: First look
- **WHEN** a new player opens the craftsman's window in the yard
- **THEN** they see all that can be made and what it needs

### Requirement: Early vaults
Levels 1, 2 and 3 of each of the three kingdoms SHALL have one vault with a piece of material that can be seen from outside: steel in level 1, crystal in level 2 and a feather in level 3. An easy puzzle opens it, and a sign beside it says how. Nobody has to solve one to get on. With those of the fortress, the world has one piece of each material more than all recipes need.

#### Scenario: One kingdom
- **WHEN** a player alone opens the three vaults of the kingdom they visit first
- **THEN** they have 1 steel, 1 crystal and 1 feather, enough for one of several items at the craftsman in the yard

#### Scenario: Left out
- **WHEN** a player skips the vaults of one kingdom and opens all others
- **THEN** they can still make all eight items

#### Scenario: In a fight room
- **WHEN** the last wave of a level 2 is defeated
- **THEN** players can solve its puzzle in peace

### Requirement: The way into the volcano kingdom
The Ice Throne SHALL have a teleport to the volcano kingdom and back, closed until the Frost King is defeated. A sign names it and says that the way goes on. Players who continue after the Frost King begin in the first level there.

#### Scenario: After the Frost King
- **WHEN** the Frost King is defeated
- **THEN** there is no exit in the Ice Throne, and the teleport leads to the Ember Pass

#### Scenario: Continuing there
- **WHEN** everyone dies in the Caldera and the group continues
- **THEN** they are in the Ember Pass

### Requirement: Volcano kingdom
The volcano kingdom SHALL have 4 hot levels in the colours of lava, one after another: the Ember Pass with water, lava and fire hounds, the Magma Hall, a fight room with fire spitters, the Obsidian Cave with volcanoes, magma golems, a shop, a craftsman and a heart, and the Caldera, a fight room with all of these. Signs explain heat at the way in, and each enemy and volcanoes where they first appear.

#### Scenario: One thing at a time
- **WHEN** a player enters the Ember Pass for the first time
- **THEN** water is in sight, no enemy is near, and a sign says what heat does

#### Scenario: The way through
- **WHEN** a player goes from the Ice Throne to the Volcano's Heart on Easy or Medium
- **THEN** they win two fights and pass the shop and the craftsman

### Requirement: A fair volcano kingdom
From everywhere in a hot room players SHALL reach water within 900 units of walking, without crossing lava. Nobody arrives on lava or next to an enemy. A player alone who has defeated the Frost King can get through with what they have by then.

#### Scenario: From pool to pool
- **WHEN** a player without buffs walks from any place in a hot room to the nearest water on Hard
- **THEN** they heat up by less than 15 on the way

#### Scenario: Solo
- **WHEN** a test player that hits with half its shots, steps out of marks and cools down in time plays the 4 levels 10 times on Easy
- **THEN** it gets to the end at least 5 times without continuing

#### Scenario: Much stronger
- **WHEN** the same player's fights there are compared with those in the frozen kingdom
- **THEN** a normal enemy takes several shots instead of one

### Requirement: Volcano's Heart
The Volcano's Heart SHALL be a hot arena with some walls, four pools of water, one near each corner, and a heart near the way in. At half the king's health its edges between the pools turn to lava, and 4 fire hounds and 2 magma golems come. The king has 25000 health, and all his attacks can be avoided everywhere.

#### Scenario: Half his health
- **WHEN** the king falls to half his health
- **THEN** all four pools are still there and can be reached without crossing lava

#### Scenario: Solo
- **WHEN** a test player that hits with half its shots fights him 10 times on Easy with what it has by then
- **THEN** it takes 60 to 300 seconds in most tries, and it wins at least 5 without continuing

## MODIFIED Requirements

### Requirement: Starting area
The adventure SHALL begin on the left half of a room of two screens without enemies. Signs on its floor say which controls there are (moving, aiming, shooting, bag, map, shop, using items, menu), what the goal is, and how teleports work. All of them can be read from the start point, on a desktop and a phone, and nothing covers them. A teleport on the right of that half leads to the crossroads and back, and one at the bottom to the combat guide and back. The portal yard is on the right half.

#### Scenario: Reading the controls
- **WHEN** a player starts an adventure and doesn't move
- **THEN** they can read all signs, and the controls named are those of their device

#### Scenario: Skipping the guide
- **WHEN** a player walks straight to the teleport to the crossroads
- **THEN** they are at the crossroads, without having been in the combat guide

### Requirement: The end of the adventure
The Volcano King SHALL wait in the Volcano's Heart, an arena behind the Caldera that also has the exit. The exit appears when he is defeated (see `adventure-mode`). Defeating the main boss opens the way into the frozen kingdom, and defeating the Frost King the way into the volcano kingdom. Teleports lead back from all three arenas after the fight, so that dead teammates elsewhere can still be brought back.

#### Scenario: Finishing
- **WHEN** the Volcano King is defeated and everyone alive walks onto the exit
- **THEN** the adventure is complete

#### Scenario: A teammate died earlier
- **WHEN** Ben is dead in the Grasslands when Ana defeats the Volcano King
- **THEN** she can go there with a heart, bring him back, and finish with him

#### Scenario: After the main boss
- **WHEN** the main boss is defeated
- **THEN** there is no exit in the Throne Room, and a sign there says that the way goes on through the ice

### Requirement: A goal that is told
Signs SHALL tell players where the adventure ends: in the starting area that the main boss guards the way into the ice, the Frost King the way into the volcano and the Volcano King the exit, and in the Throne Room and the Ice Throne that the way goes on.

#### Scenario: New player
- **WHEN** a player reads the sign about the goal in the starting area
- **THEN** they know that there are three great bosses, and where the exit is

### Requirement: Vaults of the fortress
The fortress SHALL have 8 vaults with 2 pieces of material each, together 6 steel, 5 crystals and 5 feathers. Level 1 has one behind floor plates, level 2 one behind targets, level 3 one behind blocks and one behind plates, level 4 one behind levers, level 5 one behind targets, and level 6 one behind levers and one that needs blocks and targets. Players can see what lies in a vault from outside. Each puzzle has a hint in its own room or the one before.

#### Scenario: Every vault
- **WHEN** a player alone solves all puzzles of the fortress and no others
- **THEN** they have 6 steel, 5 crystals and 5 feathers

#### Scenario: One thing at a time
- **WHEN** a player meets a kind of puzzle for the first time
- **THEN** it is an easy one, and a sign next to it says how that kind works

#### Scenario: The order of plates
- **WHEN** a player who doesn't know the order reads the hint for the plates of level 3
- **THEN** they know the order without trying

#### Scenario: After a fight
- **WHEN** the last wave of level 2 is defeated
- **THEN** players can solve its puzzle in peace

### Requirement: Frozen kingdom
The frozen kingdom SHALL have 4 rooms in the colours of frost, one after another: the Ice Gate with sliding ice and snowballs, the Frozen Lake, a fight room with breaking ice and ice guards, the Crystal Cave with deep snow, frost mages, a shop and a heart, and the Frost Keep, a fight room with all of these. A sign explains each enemy where it first appears. Ricochet lies in the Frozen Lake and Frost rounds in the Crystal Cave.

#### Scenario: One thing at a time
- **WHEN** a player enters the Ice Gate for the first time
- **THEN** the floor around them is the usual one, and no enemy is on the ice nearest to them

#### Scenario: The way through
- **WHEN** a player goes from the Throne Room to the Frost Keep on Easy or Medium
- **THEN** they win the fight in the Frozen Lake and pass the shop

#### Scenario: Not necessary yet
- **WHEN** a player has defeated the Frost King but not the Volcano King
- **THEN** they can't complete the adventure yet
