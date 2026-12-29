# Design

## Context

Everything about input today assumes a keyboard and mouse:
- **Keyboard:** `src/input/keyboard.ts` turns keys into `InputState` flags.
- **Mouse:** `src/input/mouse.ts` listens to `pointermove` on the window and `pointerdown` on the game canvas. Touches are pointer events too, so today a finger would move the mouse aim.
- **Rules:** the simulation reads only booleans for movement (`up`/`down`/`left`/`right`, normalised in `movePlayer`), a cursor point `aim`, and `fire`.
- **Group play:** the client sends the same `InputState` to the server, `sanitizeInput` checks it, and `GroupSession.setInput` merges held and one-tick fields.
- **Drawing:** the shop is drawn on the `#ui` canvas from hard-coded positions in `ui.ts`: rows at y = 256 + 42 × i, the Cannon Speed row 50 below the Cannons row, the "C: cannon layout" hint 23 below Cannons, the start or ready prompt at 500, and the reset hint or ready names at 540. The cannon popup panel is 500×540 centred on `LAYOUT_CENTER` (480, 330).
- **Scaling:** `render.ts` sizes the canvases from `window.innerWidth/innerHeight` with `fitZoom`, which picks the largest whole number zoom.

## Goals / Non-Goals

**Goals:**
- Analog movement and twin-stick aim that run through the same `step()`, in solo and in groups.
- Keyboard and mouse behaviour unchanged. The recorded solo replay test keeps passing.
- Everything that can be tested without a browser lives in pure functions: stick maths, shop tap targets, fit, input checks, and touch-mode switching.

**Non-Goals:**
- Prediction, so touch players have the same small LAN delay as everyone else.
- Remapping controls.
- Any balance change.

## Decisions

### 1. Two optional analog inputs in `InputState`
- `move: Vec | null`: the movement stick, length 0–1.
  - When it is non-null with length > 0, `movePlayer` moves along it at `currentPlayerSpeed × min(1, length)` and ignores the direction keys.
  - Otherwise the keys work as now.
- `aimDir: Vec | null`: the aim stick's direction.
  - When it is non-null, `updateAim` uses it, normalised, instead of the cursor.
  - Firing stays the existing `fire` flag; the touch layer sets `fire = true` while the aim stick is beyond its dead zone.
- **Defaults:** `NO_INPUT` has both null, so every existing caller and test behaves exactly as before.

Rejected: converting the stick into the four direction booleans (8 directions only, which you didn't want), and a separate input path for touch (two code paths in the rules).

### 2. Sending them to the server
- **Checks:** `sanitizeInput` accepts `move` only as two finite numbers, rescaled to length ≤ 1, and `aimDir` only as two finite numbers that are not both zero. Anything else becomes null.
- **Merging:** in `GroupSession.setInput` both are held values that replace the previous one, as `up` or `fire` do.
- **Keeping the aim after release:** the client keeps sending the last stick direction as `aimDir` with `fire = false`. This avoids the merge's "null keeps the previous mouse aim" rule, which could bring back a stale cursor point.
- **Compatibility:** old clients simply never send the fields.

### 3. `src/input/touch.ts`: sticks and taps
- **Listening:** `pointerdown`, `pointermove`, `pointerup` and `pointercancel` on `window`, for `pointerType === 'touch'` only. The thumbs naturally rest in the bars beside the arena on wide phones, so the listener can't be limited to the canvas.
- **Which stick:** a new pointer becomes the movement stick if it lands in the left half of the viewport and that stick is free, or the aim stick likewise on the right. Other pointers are ignored.
- **Stick maths** (pure, exported): `stickVector(origin, point, reach)` returns `{x, y}` with length `min(1, d / reach)`, or 0 when `d < 0.1 × reach`. The reach is `max(40, innerHeight / 7)` CSS pixels.
- **Taps:** a touch that ends within 300 ms and moves less than 12 px is a tap, reported in arena coordinates if it lands on the canvas. Taps only matter outside runs (decision 4).
- **Its output:** `touch.consume()` returns `{ move, aimDir, fire, taps, sticks }`. `sticks` holds base and knob positions for drawing.
- **Mouse:** `mouse.ts` ignores `pointerType === 'touch'`, so fingers never become the mouse aim or the popup drag. The popup drag then comes from the touch layer: a touch on a cannon dot sets `pointerDown` and `aim` like the mouse does, so `updateLayoutPointer` works unchanged.

### 4. Shop taps share the drawing's layout
- **One set of numbers:** a new `src/render/shopLayout.ts` holds the shop's positions (row y, row x range 100–860, prompt and reset y, the "C" hint box, the popup panel rect). `ui.ts` draws from these constants instead of literals.
- **Tap to action** (pure, tested): `shopTapAction(state, you, point): Partial<InputState>` maps a tap to the key flags it stands for:
  - a row maps to `buyN`;
  - the C hint maps to `layout`;
  - a tap outside the open popup panel maps to `close`;
  - the prompt maps to `action`;
  - the reset hint maps to `reset` (solo).
- **Feeding it in:** `main.ts` ORs those flags into that tick's input, so the shop rules, the 0.5 s guard, group ready marks and the two-step reset all apply with no rule change.
- **Mouse clicks:** a mouse click in the shop (popup closed) goes through the same function. The popup still uses the mouse for dragging.

### 5. Touch mode
- **Switching** (pure, tested): a small `touchModeReducer` works out the mode from events:
  - it starts `matchMedia('(pointer: coarse)').matches`;
  - a touch `pointerdown` sets it;
  - a `keydown`, or a mouse `pointermove` of more than a few pixels, clears it.
- **Where it applies:**
  - prompts (`ui.ts` gets `touch` in a draw option);
  - the stick overlay;
  - fit and CSS (a `touch` class on `<html>`);
  - the leave button label.

### 6. Fitting, safe areas and page behaviour
- **Fit:** `fitZoom(w, h, exact)` with `exact = touch mode` returns the exact fit.
- **Available size:** the renderer measures it from `#stage`'s parent box rather than `window.inner*`. `body` gets `padding: env(safe-area-inset-*)`, and the viewport meta gets `viewport-fit=cover`, so notches are excluded.
- **Holding still (CSS in touch mode):**
  - `touch-action: none` and `overscroll-behavior: none` on `html` and `body`;
  - `user-select: none` and `-webkit-touch-callout: none`;
  - `contextmenu` cancelled on the stage.

  Lobby fields keep normal touch behaviour so typing works.
- **Text size:** `ui.ts` `text()` raises any size below `10 / cssPixelsPerUnit` to that, only in touch mode, so only small text grows and the desktop look is unchanged.
- **Sticks overlay:** a new `#touch` canvas, `position: fixed`, full viewport, `pointer-events: none`, drawn each frame from `sticks`: a faint ring at the base and a filled knob, white at 25% opacity.

### 7. Fullscreen, landscape and the manifest
- **When:** `enterFullscreen()` runs inside the click handlers of Play solo, Create group and Join, and inside the touch `pointerup` that produced a shop start or ready tap. These are user activations, which browsers require.
- **What it does:** if in touch mode and `!document.fullscreenElement`, it calls `document.documentElement.requestFullscreen({ navigationUI: 'hide' })`, then `screen.orientation.lock('landscape')`. Both are wrapped in `.catch(() => {})`, and missing APIs are skipped.
- **Home screen:** `public/manifest.webmanifest` has `display: "fullscreen"`, `orientation: "landscape"`, a name, colours and a 192×192 icon (the player sprite enlarged, written once by a small script using the sprite generator's PNG encoder; the sprite sheet itself is not regenerated). It is linked from `index.html` with `<meta name="apple-mobile-web-app-capable" content="yes">` and `mobile-web-app-capable`. The server serves `.webmanifest` as `application/manifest+json`.

### 8. Upright devices
- **The overlay:** `#rotate` is a DOM overlay ("Turn your device sideways", with a rotate glyph), shown while touch mode is on and `innerHeight > innerWidth`.
- **Solo:** while it is shown, `main.ts` skips `step()` for solo. That pauses the game, which also keeps the start screen and shop still.
- **Group:** it sends one all-off input and then none, as a hidden tab does.

## Risks / Trade-offs

- **iPhone Safari can't go fullscreen** in the page. → Add to Home Screen uses the manifest. The game stays playable in the page with Safari's bars.
- **Thumbs cover part of the arena.** → The sticks float where the thumbs land and are drawn faintly. The arena is unchanged.
- **The exact fit gives uneven pixel blocks** at non-integer zoom (for example 1.22×). → Accepted on touch only, since filling a small screen matters more there. Desktop keeps the sharp integer zoom.
- **Touch latency in groups** is the same as keyboard (one LAN round trip).
- **Headless tests can't prove the feel** of the sticks or fullscreen. → Unit tests cover the maths, Chrome's touch emulation covers the wiring, and a real phone and tablet play-test is the last task.

## Migration Plan

No saved data changes. Old clients and old servers interoperate: the new input fields are optional and ignored when absent.
