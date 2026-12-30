## MODIFIED Requirements

### Requirement: Auto-fire option
In touch mode, the start screen and the shop SHALL show a button reading "Auto-fire: off" or "Auto-fire: on". Tapping it switches the option, which is saved on the device. During a run in touch mode with auto-fire on and the aim stick not pushed, the character aims at the nearest enemy, shooter or boss on that player's screen and fires as if Space were held; with none on screen it holds fire, even if some are elsewhere on the map. Pushing the aim stick aims and fires as usual.

#### Scenario: Turning it on
- **WHEN** a touch player taps "Auto-fire: off" on the start screen
- **THEN** the button reads "Auto-fire: on", and still does after the page is reloaded

#### Scenario: Shooting the nearest enemy
- **WHEN** auto-fire is on and two enemies are in the arena, one 100 units right of the character and one 300 units above it, for 1 second of game time with no upgrades
- **THEN** the aim points right and exactly 6 bullets are fired

#### Scenario: Nothing to shoot
- **WHEN** auto-fire is on and no enemy or boss is in the arena
- **THEN** no bullet is fired and the aim stays as it was

#### Scenario: Aiming yourself
- **WHEN** auto-fire is on and the aim stick is pushed straight up while an enemy is to the right
- **THEN** the aim points up and bullets fire upward; after the stick is released the aim returns to the enemy

#### Scenario: Each member's own choice
- **WHEN** one group member has auto-fire on and another has it off, with neither touching the aim stick
- **THEN** only the first member fires

#### Scenario: Not on desktop
- **WHEN** the game leaves touch mode after a key press
- **THEN** the button is hidden and the character fires only while Space is held

#### Scenario: Off-screen enemies are ignored
- **WHEN** auto-fire is on and the only enemy is outside the player's view
- **THEN** no bullet is fired
