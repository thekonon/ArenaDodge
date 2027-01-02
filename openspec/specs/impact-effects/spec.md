# impact-effects Specification

## Purpose

Makes hits, defeats, explosions and lost lives visible at once, so that fights feel powerful, without getting in the way of aiming or of reading the screen.

## Requirements

### Requirement: Hit enemies light up
An enemy, shooter or boss that survives a hit SHALL light up for about 0.1 seconds, without changing its size or place. The same one lights up at most 3 times per second, and a boss less brightly than others. Marks of attacks and a guard's shield stay visible over it.

#### Scenario: One hit
- **WHEN** a white enemy is hit once
- **THEN** it lights up for a moment and then looks like the next colour

#### Scenario: Quick fire at a boss
- **WHEN** a boss is hit 12 times in a second
- **THEN** it lights up at most 3 times in that second

### Requirement: Sparks
A defeated enemy SHALL burst into 6 sparks in its colour that fly apart and are gone after 0.4 seconds, and a boss into 24 that last 0.8 seconds. There are never more than 120 sparks. They are only to look at: they hurt and stop nobody. An enemy for which no defeat is heard leaves none.

#### Scenario: Defeat
- **WHEN** a green enemy is defeated
- **THEN** 6 green sparks fly apart from where it was

#### Scenario: Many at once
- **WHEN** 30 enemies are defeated at once
- **THEN** no more than 120 sparks are on the screen

### Requirement: Shaking
The view SHALL shake when you lose a life, when something explodes on your screen, and when a boss in your room is defeated, by at most 6 units and for at most 0.4 seconds. Several reasons at once don't add up. Names, bars and texts of the screen stay still, and the aim stays exactly where the cursor points. Shots and hits don't shake it.

#### Scenario: Lost life
- **WHEN** a player loses a life
- **THEN** the view shakes by at most 6 units and is exactly at its place again 0.4 seconds later

#### Scenario: Aiming while it shakes
- **WHEN** a player shoots at the cursor while the view shakes
- **THEN** the shot goes the same way as without shaking

#### Scenario: A teammate is hit
- **WHEN** a teammate loses a life
- **THEN** your view doesn't shake

### Requirement: Red edge
When you lose a life, the edge of your screen SHALL turn red and fade within 0.5 seconds, leaving the middle clear. When only your shield is lost, it turns blue instead, less strongly.

#### Scenario: Lost life
- **WHEN** a player with three lives is hit
- **THEN** the edge is red for a moment, and enemies near the player stay clearly visible

### Requirement: Reduced motion
On a device that asks for reduced motion, the view SHALL never shake and no sparks fly. Hit enemies still light up and the edge still turns red. A change of that setting applies without a reload.

#### Scenario: Calm
- **WHEN** reduced motion is on and a boss is defeated
- **THEN** the view stays still and no sparks fly, and the sound is heard

### Requirement: Impact never changes the game
Effects SHALL change nothing about a run: the same inputs give the same run with and without them, and the server and teammates notice nothing. They stand still and are cleared when a run is paused, ends, or begins again. They don't slow the game below 60 pictures per second where it reaches that without them.

#### Scenario: Same run
- **WHEN** a recorded run is played with and without effects
- **THEN** every state of both is equal

#### Scenario: Starting again
- **WHEN** a player starts again while sparks are flying
- **THEN** none are there in the new run
