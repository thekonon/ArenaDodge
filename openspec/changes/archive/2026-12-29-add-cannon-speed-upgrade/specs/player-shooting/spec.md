## MODIFIED Requirements

### Requirement: Cannons fire
While Space is held, every Nth main-gun shot of a run SHALL also fire one normal bullet from each owned cannon, all at the same moment, each along the aim turned clockwise by that cannon's angle. N is 5 at Cannon Speed level 0, then 4, 3, 2 and 1 at levels 1 to 4. Cannon bullets move and hit like normal bullets, and are never piercing. During a run, each owned cannon SHALL have a faint aim line showing its direction.

#### Scenario: Behind the player
- **WHEN** cannon 1 is at 180°, Cannon Speed is at level 0, the player aims right, and the 5th main-gun shot of the run is fired
- **THEN** a second bullet is fired to the left at the same moment

#### Scenario: Several cannons fire together
- **WHEN** 3 cannons are owned at 90°, 180° and 270°, Cannon Speed is at level 0, and the 5th main-gun shot is fired
- **THEN** 3 cannon bullets are fired at the same moment, to the right of, behind and to the left of the aim

#### Scenario: One side shot per five main shots
- **WHEN** 2 cannons are owned, Cannon Speed is at level 0, and the player fires 10 main-gun shots in a run
- **THEN** exactly 4 cannon bullets are fired

#### Scenario: Faster cannons
- **WHEN** 1 cannon is owned, Cannon Speed is at level 2, and the player fires 6 main-gun shots in a run
- **THEN** the cannon fires with shots 3 and 6

#### Scenario: Cannons on every shot
- **WHEN** 2 cannons are owned, Cannon Speed is at level 4, and the player fires 3 main-gun shots
- **THEN** exactly 6 cannon bullets are fired, 2 with each shot

#### Scenario: Not owned
- **WHEN** no cannon is owned
- **THEN** only main-gun bullets are fired
