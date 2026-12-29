# Proposal

## Why

On a phone, the right thumb has to aim and fire the whole run, so both thumbs are always busy. Some players, especially those new to twin-stick games or playing one-handed, would rather only steer and let the gun do the rest. An auto-fire option lets them play with the left thumb alone, while still allowing manual aiming when they want it.

## What Changes

- **Auto-fire option in touch mode.** An "Auto-fire: off" / "Auto-fire: on" button appears on the start screen and in the shop (solo and group) while the game is in touch mode. Tapping it switches the option. The choice is saved on the device and remembered between visits.
- **Auto-aim and fire.** While auto-fire is on and the aim stick is not in use, the character aims at the nearest enemy or the boss and fires at the normal fire rate. With nothing to shoot at, it holds fire and keeps its aim.
- **Manual aim takes over.** Pushing the aim stick aims and fires exactly as today. Releasing it hands the aim back to auto-aim.
- **Group play.** Each member's option is their own and goes to the server with their input. The server's simulation does the aiming, so it targets what is really in the arena.
- **Help line.** With auto-fire on, the start screen's touch help line says "Left thumb: move  ·  Auto-fire on: right thumb to aim yourself".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `touch-controls`: adds the Auto-fire requirement and changes the touch help line (Touch wording).
- `player-shooting`: firing also happens while auto-fire has a target ("Holding Space fires").

## Out of scope

- Auto-fire on desktop, with a keyboard and mouse: the button shows only in touch mode, and auto-fire never applies outside it.
- Leading moving targets, choosing targets by threat, or limiting auto-aim to a range: it aims at the nearest one's current position, anywhere in the arena.
- A button or indicator during a run.
- Changes to the fire rate, upgrades, cannons or piercing: auto-fire shots are ordinary shots.
