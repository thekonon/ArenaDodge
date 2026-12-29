# Design

## Context

See proposal.md for why we're doing this. Today `src/render/render.ts` is about 430 lines of immediate-mode Canvas 2D code.
- Every frame it clears the canvas and draws the arena, the world, the HUD, the shop and the popup straight from `GameState`.
- It works in arena units (960×640) under one `setTransform` that fits the window with a 4% margin, sharp on high-DPI screens.
- `src/input/mouse.ts` maps the cursor to arena units through `canvas.getBoundingClientRect()`, so it already works at any CSS size.
- `main.ts` creates the renderer synchronously and hands `renderer.draw(state)` to the fixed-step loop.

The game logic never touches rendering, and no tests cover rendering.

## Goals / Non-Goals

**Goals:**
- The interface stays `draw(state: GameState)` on every frame, so the game logic, the loop and the input code don't change.
- The pixels are true pixels. Everything is drawn into a 480×320 render target, and the browser enlarges the canvas with nearest-neighbour sampling.
- The art lives in one PNG the user can edit, with a stable atlas, so editing art never needs code changes.
- What can be tested without a browser is tested: the zoom function, the atlas against the sprite size table, and the generator's overwrite protection.

**Non-Goals:**
- Unit-testing the PixiJS scene. It's checked by looking at it, using a headless preview and the play-test, the same way the shop layout was checked.
- Asset hot-reload beyond what Vite already gives on a page reload.

## Decisions

### 1. PixiJS 8 with a retained scene, synced from state every frame
`createRenderer(canvas)` becomes `async`.
- **Startup:** it runs `await app.init({ canvas, width: 480, height: 320, resolution: 1, antialias: false, roundPixels: true, background: … })`. The existing `<canvas id="game">` is reused, so `mouse.ts` keeps working as it is.
- **Layers:** `floor`, `world` and `player` in PixiJS. The HUD, the shop, the start screen and the popup are on the UI canvas (§2).
- **Each frame:** `draw(state)` brings the scene up to date with the state and then calls `app.render()`. Pixi's own ticker is turned off (`autoStart: false`), so the game's fixed-step loop stays the only clock.
- **Sprite pools:** enemies, bullets and boss shots each get a pool. When the list in the state gets longer, new `Sprite`s are created. When it gets shorter, the spare sprites are hidden. The textures are swapped each frame, which also covers a tier change.
- **Shapes:** rings, aim lines, bars and the popup ring go in a `Graphics` that is cleared and redrawn every frame (`clear()`, then `circle()`/`rect()` with `fill()`/`stroke()`).
- **Alternative rejected:** keep Canvas 2D and draw images with `drawImage`. That's possible, but the user asked for PixiJS, and a scene graph makes layers, tiling and nearest-neighbour scaling simple.

### 2. The world in PixiJS, the UI on a sharp Canvas 2D layer on top
- **The world:** PixiJS draws only the floor, the sprites, and the world's shapes: the pickup ring, the boss's own bar, aim lines, the aura and the shield ring. Sprites are placed in game pixels (arena units ÷ 2) at one texture pixel per game pixel. Shapes sit in a `Graphics` scaled by 0.5, so they can use arena units.
- **The UI:** the HUD, start screen, shop and cannon layout popup are drawn on a second canvas, `#ui`, placed exactly over the game canvas. It's transparent, ignores the mouse (`pointer-events: none`), and its drawing buffer is the CSS size × `devicePixelRatio`. The UI code is the original Canvas 2D code under one `setTransform` from arena units, so font, sizes and positions are exactly as before, with no minimum text size.
- **Why:** text drawn into the 480×320 target came out blurry in the play-test. A second canvas is the simplest way to get full-resolution text and keep the old UI code unchanged. Because the shop overlay, the popup panel and their text all live on the same UI canvas, the popup still covers the shop text the way it did before.
- **Alternative rejected:** PixiJS `Text` at a high resolution inside the 480×320 target. The target itself is low-resolution, so text can't be sharper than its pixels.

### 3. Scaling to the window: CSS size only, with a pure, tested `fitZoom`
`src/render/scale.ts` exports `fitZoom(windowW, windowH)`:
- if 480×320 fits, it returns `max(1, floor(min(windowW/480, windowH/320)))`;
- if it doesn't fit, it returns the exact fit `min(windowW/480, windowH/320)`.

On load and on every resize, the canvas CSS size is set to `480×zoom` by `320×zoom`, centred by the existing flex body. The drawing buffer always stays 480×320.

`index.html` gets `canvas { image-rendering: pixelated; image-rendering: crisp-edges; }`, so Chrome, Edge and Firefox all enlarge the canvas without smoothing.
- **Why:** this is the cheapest and most exact way to get a chunky look. The GPU draws only 480×320 pixels, and whole-number zooms make every pixel an even block.
- **Alternative rejected:** drawing at full resolution into a render texture and then scaling it in Pixi. That's more code for the same result.

### 4. The sprite sheet: a PNG plus a hand-checkable atlas, made once by a Node script
Two files are committed:
- `src/render/assets/sprites.png`;
- `src/render/assets/sprites.json`, the atlas in TexturePacker "hash" format, which Pixi's `Spritesheet` reads.

**The frames** (all sizes in pixels):

| Frame | Size |
| --- | --- |
| `player` | 14×14 |
| `enemy-1` | 12×12 |
| `enemy-2` | 14×14 |
| `enemy-3` | 16×16 |
| `enemy-4` | 18×18 |
| `boss` | 40×40 |
| `pickup-shield`, `pickup-rapidFire`, `pickup-speed` | 10×10 each |
| `bullet` | 4×4 |
| `bullet-piercing` | 6×6 |
| `boss-shot` | 5×5 |
| `floor` | 16×16 |
| `border` | 8×8 |

They are packed in rows with 1 transparent pixel between them.

**Loading:**
- the PNG URL comes from Vite's `import sheetUrl from './assets/sprites.png'` (hashed in the build);
- the JSON comes from a normal `import`;
- the renderer runs `await Assets.load(sheetUrl)`, sets `source.scaleMode = 'nearest'`, then `new Spritesheet(texture, atlas)` and `await sheet.parse()`.

This avoids the atlas needing to know the hashed file name.

**Sizes in code:** `src/render/sprites.ts` holds the frame names and expected sizes, each worked out from the game constants (diameter ÷ 2). A Vitest test reads `sprites.json`, and the PNG's IHDR header for its width and height, then checks:
- every frame exists with its size;
- no frames overlap;
- every frame fits inside the PNG.

**The generator** is `scripts/generate-sprites.mjs`, plain Node using only `zlib` with a small CRC32 helper, so it needs no dependencies and runs on Windows through `npm run sprites`.
- Each sprite is a text grid with one character per colour from a short palette, for example a round red blob with dark eyes for `enemy-1`.
- It writes the PNG (RGBA, filter 0) and the JSON.
- If `sprites.png` already exists, it prints a message and stops unless given `--force`, so it never overwrites art the user has edited.

**Floor and border:** a `TilingSprite` repeats `floor` across the arena. Four thin `TilingSprite`s along the edges repeat `border`.

### 5. Effects stay as shapes, drawn with the same rules as today
- **Shield ring:** a circle outline at radius +6 in the shield colour.
- **Speed aura:** radius +11 at 45% alpha.
- **Flicker:** the player sprite at 35% alpha every other 4-tick block.
- **Aim lines:** as now.
- **Boss bars:** violet rectangles.
- **Overlays:** semi-transparent rectangles.

All of them go in the `effects` and screen `Graphics`, with line widths at least 2 units (1 pixel), so they don't disappear at low resolution.

### 6. Startup and failure
`main.ts` runs `createRenderer(canvas).then(startGame, showGraphicsError)`.
- `startGame` builds the keyboard, the mouse and the loop exactly as today.
- `showGraphicsError` replaces the canvas with a short paragraph: "The graphics could not start (WebGL is needed). Try a current Chrome, Firefox or Edge."

The game state is created before rendering starts, so loading the save isn't affected.

## Risks / Trade-offs

- **Two canvases must stay the same size.** If the two canvases drift apart, the UI lines up badly with the world. → One `resize` sets the CSS size of both, from the same `fitZoom`, inside one wrapper.
- **Bundle size** grows from about 18 kB to several hundred kB. → Acceptable for a static game. Pixi 8 is modular, and we import only what's used (`Application`, `Sprite`, `TilingSprite`, `Graphics`, `Text`, `Assets`, `Spritesheet`, `Container`).
- **Headless preview:** WebGL in headless Chrome needs SwiftShader (`--use-angle=swiftshader`), and `toDataURL` on a WebGL canvas comes back blank unless the image is pulled through Pixi (`app.renderer.extract.base64(app.stage)`). → The preview page uses `extract`.
- **Movement looks steppy.** Movement is in 2-unit steps per pixel, and slow things (the boss at 45 units per second) step about 22 times a second. → That's part of the chunky look. `roundPixels` keeps sprites from shimmering.
- **The generator might overwrite edited art.** → It refuses without `--force`, and the PNG is committed to git.

## Migration Plan

There's no data to migrate: saved progress and the game logic are untouched. To roll back, revert the commit, which also removes the dependency.
