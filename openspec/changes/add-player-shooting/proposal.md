# Proposal

## Why

Right now the player can only dodge, and the shield is the one way to deal with an enemy. Letting the player shoot back gives them something to do besides run. It also rewards skill, since each kill is worth points, and it makes the later, crowded waves winnable instead of just survivable.

## What Changes

- **Aiming:** the player aims with the mouse. The aim direction runs from the character toward the cursor.
- **Firing:** holding Space fires bullets in the aim direction at a fixed rate (6 per second).
- **Bullets:** they travel in a straight line and disappear when they leave the arena.
- **Hits:** a bullet that touches an enemy destroys that enemy and disappears.
- **Score:** each enemy destroyed by a bullet is worth +25 points. This changes the `game-session` scoring rule.
- **Restart:** a restart also clears any bullets still flying.
- **Space keeps its current job:** on the start and game-over screens it still starts a run. While playing it fires. Enter still starts and restarts, but does not fire.

### Out of scope

- Ammo, reloading or overheating. Fire is unlimited, limited only by the fire rate.
- Different weapons, spread shots or upgrades. A power-up that improves the gun can come in a later change.
- Firing with the mouse button, gamepad aim, or touch controls.
- Enemies with more than one hit point, and enemies that shoot back.
- A drawn crosshair beyond a simple aim marker, plus sound and hit effects.
- Changes to wave timing, enemy counts or speeds. Waves still end on their 15-second timer, even if every enemy has been shot.

## Capabilities

### New Capabilities
- `player-shooting`: aiming with the mouse, firing while Space is held, bullet movement and lifetime, and bullets destroying enemies.

### Modified Capabilities
- `game-session`: **Scoring** adds +25 points for each enemy destroyed by a bullet. **Game over and restart** also clears in-flight bullets.

## Impact

- `src/game/`:
  - New bullet state and firing/bullet logic.
  - `InputState` gains a "fire held" flag and an aim point.
  - Scoring counts kills.
  - `startRun` clears bullets.
- `src/input/`:
  - New mouse tracking on the canvas, converted to arena units.
  - The keyboard reports whether Space is held.
- `src/render/`: draws the bullets and an aim marker.
- The arena itself, enemy waves, player movement and power-ups don't change.
- No new dependencies.
