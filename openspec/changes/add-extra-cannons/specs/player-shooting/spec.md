## RENAMED Requirements

- FROM: `### Requirement: Side Gun fires`
- TO: `### Requirement: Cannons fire`

## MODIFIED Requirements

### Requirement: Cannons fire
While Space is held, every 5th main-gun shot of a run (shots 5, 10, 15 and so on) SHALL also fire one normal bullet from each owned cannon, all at the same moment, each in its cannon's direction: the aim direction turned clockwise by that cannon's angle. Cannon bullets move and hit like normal bullets, and are never piercing. During a run, each owned cannon SHALL have a faint aim line showing its direction.

#### Scenario: Behind the player
- **WHEN** cannon 1 is at 180°, the player aims right, and the 5th main-gun shot of the run is fired
- **THEN** a second bullet is fired to the left at the same moment

#### Scenario: Several cannons fire together
- **WHEN** 3 cannons are owned at 90°, 180° and 270° and the 5th main-gun shot is fired
- **THEN** 3 cannon bullets are fired at the same moment, to the right of, behind and to the left of the aim

#### Scenario: One side shot per five main shots
- **WHEN** 2 cannons are owned and the player fires 10 main-gun shots in a run
- **THEN** exactly 4 cannon bullets are fired

#### Scenario: Not owned
- **WHEN** no cannon is owned
- **THEN** only main-gun bullets are fired
