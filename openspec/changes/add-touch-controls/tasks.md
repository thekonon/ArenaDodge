# Tasks

## 1. Analog input in the rules and protocol

- [x] 1.1 Add `move` and `aimDir` (both `Vec | null`, null in `NO_INPUT`) to `InputState`, and use them in `movePlayer` and `updateAim` (design §1). Verify with unit tests:
  - a full push right moves 240 units in 1 s, a half push 120, and a 2× diagonal push 240 in total;
  - Speed Boost with a full push gives 360 units per second;
  - a non-zero `move` overrides held keys;
  - `aimDir` sets the aim whatever the cursor is;
  - firing with `fire` plus `aimDir` up gives 6 bullets upward in 1 s;
  - the recorded solo replay and all existing tests still pass.
- [x] 1.2 Extend `sanitizeInput` and `GroupSession.setInput` for the new fields (design §2). Verify with unit tests:
  - `move` is rescaled to length ≤ 1, and is null when non-finite or wrongly typed;
  - an `aimDir` of zero or non-finite is null;
  - both are held values in the session;
  - an input without the fields behaves as before.

## 2. Touch input

- [x] 2.1 Add `src/input/touch.ts` (design §3): stick assignment by half, `stickVector`, the reach `max(40, innerHeight / 7)`, the dead zone, taps, the last aim kept after release, and ignoring extra fingers. Make `mouse.ts` ignore touch pointers, and let a touch on a cannon dot drag it in the popup. Verify with unit tests:
  - `stickVector`: full, half, dead zone, beyond reach;
  - a pointer sequence with fake events: left and right sticks at once, an extra finger ignored, a tap told apart from a drag;
  - the mouse ignoring a touch pointer.
- [x] 2.2 Add touch-mode switching (design §5). Verify with unit tests: a coarse pointer at the start gives touch mode, a key or a mouse movement leaves it, and a touch returns to it.

## 3. Taps on screens

- [x] 3.1 Add `src/render/shopLayout.ts` and draw the shop from it, with `shopTapAction` (design §4). Wire taps and mouse clicks in `main.ts`. Verify:
  - unit tests: each row gives its `buyN`, the C hint gives `layout`, outside the open popup gives `close`, the prompt gives `action` (solo and group), the reset hint gives `reset` in solo and nothing in a group, and empty space gives nothing;
  - the existing shop tests still pass, and the desktop shop looks unchanged in a headless screenshot.

## 4. Screen and page

- [x] 4.1 Touch wording, with a `touch` draw option, for the start screen, shop, reset hint, help line and leave label, plus the 10-screen-pixel minimum text size in touch mode (design §5, §6). Verify with a unit test for the prompt texts per mode, and a headless screenshot in phone emulation.
- [x] 4.2 Fit and page: `fitZoom(w, h, exact)`, measuring the stage's available box with safe-area padding, `viewport-fit=cover`, touch CSS, and cancelling the context menu (design §6). Verify:
  - a unit test that `fitZoom(844, 390, true)` gives an exact 1.21875 and the desktop cases are unchanged;
  - headless phone emulation at 844×390 shows the game 585×390.
- [x] 4.3 Stick overlay canvas `#touch`, drawn from `sticks` (design §6). Verify with a headless phone emulation, dispatching touch events to both halves and checking the screenshot shows both sticks while the character moves and fires.
- [x] 4.4 Fullscreen and landscape lock on the right taps, `public/manifest.webmanifest` with its icon, the meta tags, and the server's `.webmanifest` content type (design §7). Verify:
  - a unit test for the content type;
  - in headless emulation, a call to `requestFullscreen` after a tap on Play solo, using a stubbed API;
  - the manifest loads with no console errors.
- [x] 4.5 Rotate overlay and pausing solo while upright; in a group, all-off input (design §8). Verify with a headless emulation at 390×844 that the overlay shows and solo `runTicks` don't advance, then at 844×390 that play resumes.

## 5. Check

- [x] 5.1 Run `npx tsc --noEmit`, `npx vitest run` and `npm run build`, and check that the desktop solo and group play are unchanged in headless screenshots.
- [x] 5.2 Play-test on a real phone and a tablet over the home network (`npm run server`):
  - fullscreen landscape on the first tap;
  - smooth movement and twin-stick aim and fire;
  - buying, the cannon layout and ready by tap;
  - turning the device upright pauses solo;
  - a group with a desktop player and a phone player.

## Workflow follow-up

- Archive with `/openspec-archive-change` once you've play-tested it. The archive creates the `touch-controls` spec and updates `player-shooting`, `graphics` and `game-session`.
