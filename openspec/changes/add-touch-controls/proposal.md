# Proposal

## Why

Phones and tablets on the home network can already open the game from `npm run server`, but they can't play it: moving needs WASD, aiming needs a mouse, firing needs Space held down, and the shop only reacts to keys. The screen doesn't suit a phone either, because the integer zoom shows the 480×320 game at 1× on an 844×390 phone. Touch support lets the whole family join a group from whatever device they're holding.

## What Changes

- **Touch mode.** It turns on when the screen is touched, or when the page opens on a device whose main pointer is a finger. Keyboard or mouse use switches it back, so tablets with keyboards and touch laptops work either way. The game rules don't change.
- **Twin-stick controls during a run:**
  - **Left thumb:** a floating movement stick that appears where the thumb lands on the left half of the screen. Movement is smooth and analog: speed follows how far the stick is pushed, up to the usual full speed.
  - **Right thumb:** a floating aim stick on the right half. Pushing it aims in that direction and fires, as if Space were held. Releasing it stops firing and keeps the aim.
  - Both sticks work at once, and they are drawn faintly under the thumbs.
- **Tapping instead of keys** on the other screens:
  - the shop rows buy, like keys 1–5;
  - "C: cannon layout" opens the popup, and a tap outside the popup closes it (dragging cannons already works by touch);
  - the start prompt starts the next run in solo, or marks you ready in a group;
  - the reset hint, tapped twice, resets progress in solo.

  Mouse clicks do the same on desktop. Prompts in touch mode say "Tap…" instead of "Press Space…".
- **Fullscreen in landscape.** On the first tap that starts play (Play solo, Create group, Join, or a shop start or ready tap), the game asks for fullscreen and locks to landscape where the browser allows it. It asks again on a later tap if you left fullscreen. Browsers only allow fullscreen after a tap, so it can't happen the moment the page opens. iPhone Safari has no fullscreen for web pages, so the game also gets a web app manifest: added to the home screen, it opens fullscreen in landscape.
- **Landscape only.** Held upright, a touch device shows "Turn your device sideways". A solo run pauses meanwhile; a group run goes on with you standing still.
- **Fitting the screen.** In touch mode the game fills the screen (an exact fit instead of whole-number zoom). It keeps clear of notches and rounded corners, never scrolls, zooms or opens the long-press menu, and small text stays readable (at least 10 screen pixels).
- **Phones and tablets** of any size in landscape.

Out of scope:
- auto-aim, portrait layout, game controllers, vibration and sound;
- swapping the sticks for left-handed play, or moving and resizing them;
- an installable offline app (service worker), app stores;
- changing the game balance for touch;
- making `npm run dev` reachable from phones (use `npm run server`).

## Capabilities

### New Capabilities

- `touch-controls`: touch mode, the movement and aim sticks, tapping on screens, touch wording, fullscreen and landscape, and fitting and protecting the page on touch screens.

### Modified Capabilities

- `player-shooting`: "Aiming with the mouse" also follows the aim stick, and "Holding Space fires" also fires while the aim stick is pushed.
- `graphics`: "Low-resolution pixel look" uses the exact fit in touch mode.
- `game-session`: "Start screen" shows the touch prompt in touch mode.

## Impact

- **Game rules (`src/game`):**
  - `InputState` gets two optional analog fields, `move` and `aimDir`. `movePlayer` and `updateAim` use them when present.
  - With both empty, everything is exactly as today. The recorded solo replay test must keep passing.
- **Protocol and server:** `sanitizeInput` checks and clamps the new fields. `GroupSession.setInput` treats them as held values. No new messages, and old clients still work.
- **Input:** a new `src/input/touch.ts` for the sticks and taps. `mouse.ts` ignores touch pointers.
- **Shop tap targets:** a new pure `shopTapAction` in `src/render/shopLayout.ts`, which shares the shop's layout numbers with `ui.ts` so drawing and tapping can't drift apart.
- **Rendering:**
  - `ui.ts`: touch prompts and a minimum text size;
  - a new full-screen `#touch` canvas for the sticks, which may sit in the bars beside the game;
  - `scale.ts`: an exact fit in touch mode, minus the safe-area insets.
- **Page:**
  - `index.html`: viewport-fit, touch CSS, and the rotate overlay;
  - `public/manifest.webmanifest`;
  - the server's content type for `.webmanifest`.
- **`main.ts`:** touch mode, fullscreen requests, and pausing solo while the device is upright.
- No new dependencies.
