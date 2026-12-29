# Proposal

## Why

The game is drawn with plain Canvas 2D shapes: coloured circles on a grid. It plays well but looks like a prototype. Moving the drawing to PixiJS gives a proper sprite renderer: textures, a scene graph, and sharp pixel scaling handled by the GPU. With it we can give the game a simple, consistent pixel-art look without touching the game rules.

## What Changes

- **Drawing moves to PixiJS** (`pixi.js` 8.24, the current release) in place of the hand-written Canvas 2D code. Every screen keeps its current content and layout: start screen, playing with its HUD, shop, and the cannon layout popup.
- **The whole game looks chunky.** It is drawn at a low resolution, 480×320 (one pixel per 2×2 arena units), then scaled up to fit the window with sharp, blocky pixels and no smoothing. It uses the largest whole-number zoom that fits, and only falls back to a fractional zoom on windows smaller than 480×320.
- **Text and screens stay sharp.** The HUD, the start screen, the shop and the cannon layout popup are drawn on a transparent layer over the game at the window's full resolution, in the original font and sizes. They look exactly as before. Only the game world is pixelated. (A first try drew text at 480×320 as well, but it was too blurry.)
- **Pixel-art sprites from a PNG sprite sheet:**
  - **Characters:**
    - the player;
    - the 4 enemy tiers, which keep their colours (red, yellow, green, white) and sizes;
    - the boss;
    - the 3 pickups (Shield, Rapid Fire, Speed Boost).
  - **Projectiles:** bullets, piercing bullets and boss shots.
  - **Arena:** a tiled pixel floor and border.

  Each sprite matches the size of the circle the game uses for collisions, so what you see is what can hit you.
- **The sprite sheet** is `src/render/assets/sprites.png`, with a PixiJS atlas file (`sprites.json`) that names each sprite's frame. You can edit it in any pixel-art editor. A small Node script (`npm run sprites`) draws the first version from text grids. After that, the PNG is the file to edit, and the script won't overwrite it unless told to.
- **Unchanged:** the shield ring, the Speed Boost aura, the shield-break flicker, the aim lines and the boss's own health bar. They are redrawn with PixiJS shapes at the low resolution.
- The mouse still maps exactly onto the arena, so aiming and dragging cannons in the popup work as before.

Out of scope:
- any change to the game rules, timing, collisions, input, saving or shop;
- a pixel or bitmap font, or any change to how text looks;
- animated sprites, particles, screen shake, sound;
- a canvas fallback for browsers without WebGL;
- choosing the pixel scale in a settings menu;
- an art pipeline beyond the one-off generator script.

## Capabilities

### New Capabilities
- `graphics`: how the game is drawn. It covers:
  - the low-resolution pixel look and how it scales to the window;
  - which things are sprites, how big they are and their colours;
  - the editable sprite sheet;
  - the arena floor;
  - keeping the mouse mapping exact.

### Modified Capabilities
- None. The existing specs describe gameplay. Their visual details, such as enemy colours, enemy sizes and the warning colour, still hold with sprites, so no requirement changes.

## Impact

- **New dependency:** `pixi.js` ^8.24.0. It adds about 300–500 kB minified to the bundle, which is fine for a game served locally or as static files. It needs WebGL, which every target browser has.
- **`src/render/render.ts`** is replaced by a PixiJS renderer. Its interface is still `draw(state)`, but creating it becomes async because textures have to load first.
- **New files:**
  - `src/render/assets/sprites.png` and `src/render/assets/sprites.json`;
  - `src/render/sprites.ts`, holding the sprite names and sizes;
  - `src/render/scale.ts`, a pure fit-to-window zoom function;
  - `scripts/generate-sprites.mjs`, written in plain Node with no extra dependencies, so it runs on Windows.
- **`src/main.ts`** waits for the renderer before starting the loop. If the graphics can't load, the page shows a message.
- **`index.html`** gets CSS for sharp pixel scaling.
- **`package.json`** adds the dependency and a `sprites` script.
- **No changes** to `src/game/`, `src/input/` apart from what the canvas element needs, or `src/storage/`. The game logic tests are unchanged.
