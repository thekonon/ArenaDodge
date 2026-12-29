# Tasks

## 1. Setup

- [x] 1.1 Add `pixi.js` ^8.24.0 and an `npm run sprites` script to `package.json`. In `index.html`, add the pixelated canvas CSS. Verify: `npm install` succeeds, and `npm run build` still passes before any renderer code changes.
- [x] 1.2 Add `src/render/scale.ts` with `fitZoom` (design §3). Verify with unit tests:
  - 1920×1080 gives 3;
  - 1280×720 gives 2;
  - 960×640 gives 2;
  - 500×400 gives 1;
  - 400×300 gives 400/480 (about 0.833);
  - 480×320 gives exactly 1.

## 2. Sprite sheet

- [x] 2.1 Add `src/render/sprites.ts` with the frame names and expected pixel sizes worked out from the game constants (design §4). Write `scripts/generate-sprites.mjs`, which draws every frame from text grids, packs them with 1-pixel gaps, and writes `src/render/assets/sprites.png` and `sprites.json`. It must refuse to overwrite an existing PNG without `--force`. Run it once and commit the output. Check:
  - **unit tests:** every frame in `sprites.ts` is in the atlas with the right size, frames don't overlap and fit inside the PNG's size (read from its IHDR), and enemy frames 1–4 are mostly red, yellow, green and white pixels;
  - **by hand:** running `npm run sprites` a second time leaves the PNG unchanged and prints how to force it;
  - **by eye:** the PNG opens in an image viewer and every sprite reads clearly.

## 3. Renderer

- [x] 3.1 Rewrite `src/render/render.ts` as the async PixiJS renderer (design §1, §2, §5):
  - layers;
  - the floor and border built with `TilingSprite`s;
  - sprite pools for enemies, bullets and boss shots;
  - single sprites for the player, the boss and the pickup;
  - the effects `Graphics`;
  - the HUD with the boss bar;
  - the start screen, the shop and the cannon layout popup, with the same content and positions as today and every text at least 16 units.

  Update `main.ts` to wait for it and show the error message on failure (design §6). Verify:
  - `npx tsc --noEmit` and `npm run build` pass;
  - with the sprite sheet renamed temporarily, the page shows the "graphics could not start" message.
  - Done differently: Vite inlines the 1 kB PNG into the bundle, so renaming it breaks the build instead of the page. The runtime path was checked instead by forcing the sprite-sheet load to fail, which showed the message. With WebGL turned off, PixiJS falls back to WebGPU and the game still runs.
- [x] 3.2 Visual check with a headless preview page that uses `app.renderer.extract`. Render the start screen, a wave-5 run (enemies of every tier, the boss, bullets, piercing bullets, boss shots, a pickup, a shielded player with Speed Boost), the shop, and the cannon layout popup. Verify by looking at the screenshots:
  - sprites are sharp and match their circle sizes;
  - the floor is tiled under everything;
  - no text is cut off or overlapping;
  - the HUD, shop and popup hold the same information as before.

- [x] 3.3 After the play-test feedback (text too blurry): move the HUD, start screen, shop and popup to a transparent full-resolution `#ui` canvas over the game, using the original Canvas 2D code, font and sizes (design §2). PixiJS keeps only the world. Verify:
  - `npx tsc --noEmit`, `npm test` and `npm run build` pass;
  - headless screenshots at zoom 2 show sharp text that matches the old UI, with the popup covering the shop text;
  - the mouse still reaches the game canvas (aiming and dragging work in the play-test).

## 4. Integration check

- [x] 4.1 In the browser, play a run past wave 5 and check that:
  - the pixels stay sharp at full screen and after resizing the window;
  - aiming follows the cursor exactly at different window sizes;
  - dragging cannons in the popup still works;
  - every tier, the pickups, the boss and its shots are easy to tell apart;
  - recolouring a sprite in `sprites.png` and reloading shows the change.

  Also check that `npm test` (all game logic tests unchanged) and `npm run build` pass.

## Workflow follow-up

- Archive with `/openspec-archive-change` once you've play-tested it. The archive creates the new `graphics` spec.
