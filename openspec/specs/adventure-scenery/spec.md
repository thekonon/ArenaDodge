# adventure-scenery Specification

## Purpose

Defines what makes the rooms of an adventure look like places: floors and walls of each theme, small things lying around and quiet movement, without getting in the way of a fight or slowing the game down.

## Requirements

### Requirement: Floor and walls of each theme
Each theme SHALL have a floor and walls of its own material, told apart also without colours: metal for `laser`, sooty cobbles and banded bricks for `blast`, grass and hedges for `grass`, frozen stone and ice blocks for `frost`, flagstones and mossy sandstone for `fort`, and basalt for `lava`. A room without a theme has slate slabs and today's bricks. The textures repeat without visible seams.

#### Scenario: Side by side in grey
- **WHEN** a screenshot shows the floors and walls of all themes next to each other in grey
- **THEN** each floor differs from the others, and so does each wall

#### Scenario: Cracked walls, doors and gates
- **WHEN** a cracked wall, a locked door, a gate and a player's own wall stand next to the walls of any theme
- **THEN** all look as they did before, and can be told from the theme's walls

#### Scenario: Survival
- **WHEN** a player plays Survival, or sees the start screen
- **THEN** its floor and walls look as they did before

### Requirement: Scenery
Small things that fit the theme SHALL lie on the floor of every room of an adventure, at least four kinds per theme. Their places follow from the room alone, so they are the same on every visit and for everyone in a group. They don't touch walls, doors, special ground, teleports, the start, the exit, shops, craftsmen, signs, puzzles or the places of items. A room made by the user gets them without doing anything.

#### Scenario: Same for everyone
- **WHEN** two players of a group look at the same room, and one leaves it and comes back
- **THEN** both see the same things at the same places every time

#### Scenario: Only to look at
- **WHEN** a player, an enemy, a shot or a block moves over a thing that lies there
- **THEN** it moves on as if nothing was there, and is drawn on top

#### Scenario: Reading a sign
- **WHEN** a player reads any sign of the sample world
- **THEN** nothing lies under its text

### Requirement: Movement in a room
In every room some of the scenery SHALL move a little, such as swaying grass or blinking lamps, lava and water flow slowly, and a few small particles that fit the theme drift through the air. None of it moves in step, and it stands still while the game is paused. With the system setting for reduced motion, scenery, lava and water stand still and there are no particles.

#### Scenario: Meadow
- **WHEN** a player stands still in a room with the theme `grass`
- **THEN** tufts of grass sway and pollen drifts by

#### Scenario: Paused
- **WHEN** a player pauses a solo adventure
- **THEN** nothing of it moves until the game goes on

#### Scenario: Reduced motion
- **WHEN** the system asks for reduced motion
- **THEN** the textures and things are there, and nothing of them moves

### Requirement: Fights stay readable
Floors and scenery SHALL be darker and calmer than everything that matters: players, enemies, shots, marks of attacks, coins, items, teleports and puzzles stand out on them in every theme, also in grey. No scenery looks like an item, a shot or a mark. Particles are faint, are drawn below characters and shots, and never look like snowballs, fireballs or sparks that hurt. Special ground is still told from the floor at a glance.

#### Scenario: Busy fight
- **WHEN** a screenshot in grey shows a fight with shots, marks and coins in any theme
- **THEN** each of them can be found at once

#### Scenario: Volcano
- **WHEN** embers rise in a room where fireballs fly
- **THEN** the fireballs are clearly bigger and brighter than the embers

#### Scenario: Snow on the floor
- **WHEN** deep snow lies next to the floor of the `frost` theme
- **THEN** it is clear which of them slows players

### Requirement: Scenery costs little
Textures, scenery and movement SHALL add less than 1 millisecond to the average time that drawing a frame takes the processor, in the largest room of the sample world. At most 24 particles are on the screen, and 12 in touch mode. Nothing about them is sent between server and browsers or saved.

#### Scenario: Largest room
- **WHEN** drawing a frame in a fortress room is measured before and after on the same computer
- **THEN** the average is less than 1 millisecond higher

#### Scenario: Phone
- **WHEN** the game runs in touch mode
- **THEN** at most 12 particles are on the screen

#### Scenario: Group
- **WHEN** four players play the same fight with and without scenery
- **THEN** the updates from the server are equally big
