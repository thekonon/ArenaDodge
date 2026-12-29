# Proposal

## Why

The Side Gun covers one extra direction, and turning it with Q/E one 15° step at a time is slow and hard to picture. Players who save up coins have nothing big left to buy. Letting them build up to four cannons, and arrange them visually around the character, gives a long-term goal and makes the layout easy to understand at a glance.

## What Changes

- **The Side Gun becomes cannon 1 of 4.** Key **4** in the shop buys the next cannon, one at a time:

  | Cannon | Price | Starting angle |
  |--------|-------|----------------|
  | 1 (the old Side Gun) | 500 | 180° (behind) |
  | 2 | 750 | 90° (right) |
  | 3 | 1,000 | 270° (left) |
  | 4 | 1,250 | 45° (front-right) |

  With all four owned, the shop shows the cannons as MAX.
- **Firing:** every owned cannon fires one normal bullet on every 5th main-gun shot (shots 5, 10, 15 and so on), all at the same moment, each along its own angle from the aim. That is the same rate as today's Side Gun. Cannon bullets are never piercing. During a run, each cannon has its own faint aim line.
- **New cannon layout popup:**
  - **Opening and closing:** pressing **C** in the shop, while at least one cannon is owned, opens a "Cannon layout" popup over the shop. **C** or **Esc** closes it. While it's open, the other shop keys (1–4, R, Space, Enter) do nothing, so the next run can't start by accident.
  - **The ring:** the popup shows the character in the middle of a ring, with an arrow at the top for the aim direction and a numbered dot on the ring for each owned cannon.
  - **Dragging:** pressing the mouse on a dot and dragging it moves that cannon around the ring. It snaps to 15° steps and never sits at 0°, which is the main gun's direction. The new angle is saved when the mouse button is released.
  - Cannons may share an angle; their bullets then fly together.
- **BREAKING:** Q and E no longer turn the Side Gun. The popup replaces them.
- **Saving:**
  - Progress stores the list of owned cannon angles instead of `sideGun` and `sideAngle`.
  - An older save with an owned Side Gun loads as cannon 1 at its saved angle, and one without a Side Gun loads with no cannons.
  - Resetting progress removes all cannons.

### Out of scope

- Different fire rates, damage or bullet types per cannon, or piercing cannon bullets.
- Moving where on the character a cannon sits; only its angle from the aim can be set.
- Setting angles with the keyboard, during a run, or in steps other than 15°.
- More than 4 cannons, selling cannons, or getting coins back for them.
- A browser-level popup or HTML dialog; the popup is drawn on the game canvas.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `shop`:
  - "Side Gun upgrade" is renamed "Cannons upgrade" and covers buying cannons 1–4;
  - "Turning the Side Gun" is removed;
  - adds "Opening the cannon layout" and "Placing cannons in the layout";
  - "Shop opens after every death", "Buying an upgrade" and "Resetting progress" now cover cannons.
- `player-shooting`: "Side Gun fires" is renamed "Cannons fire" and covers every owned cannon.
- `player-progress`: "Progress is saved in the browser", "Starting without saved progress" and "Loading older saves" cover the cannon list and convert old Side Gun saves.

## Impact

- `src/game/types.ts`:
  - `Progress` replaces `sideGun`/`sideAngle` with `cannons: number[]`;
  - `GameState` gains `layoutOpen` and the index of the cannon being dragged;
  - `InputState` gains `layout` (C), `close` (Esc) and `pointerDown`, and drops `turnLeft`/`turnRight`.
- `src/game/shop.ts`, `src/game/step.ts`: buying cannons, and the popup's open, close and drag logic, all pure and testable.
- `src/game/shooting.ts`: every owned cannon fires on every 5th shot.
- `src/game/progress.ts`: parsing the cannon list and converting old Side Gun saves.
- `src/input/mouse.ts`: report whether the mouse button is held. `src/input/keyboard.ts`: C and Esc instead of Q and E.
- `src/render/render.ts`: the shop's cannon row, the popup, and one aim line per cannon.
- The storage key stays `arena-dodge.progress.v1`.
