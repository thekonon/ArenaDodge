# Design

## Context

- `render.ts` draws a room from `floor`, `border` and `wall` tiles. `generate-sprites.mjs` tints one drawing of each in the colours of `THEMES`. The floor is 16×16 game pixels and the wall 10×10.
- Floor, ground and walls are containers that are rebuilt only when the room changes. All pictures come from one sheet, so they are drawn in few batches.
- Rooms, walls and everything else in them are known to the browser (`theWorld()`), so scenery needs nothing from the server.
- The sheet is 64 pixels wide and 974 high.
- Survival and the start screen also use the floor and walls without a theme.

## Goals / Non-Goals

**Goals:** kingdoms told apart at a glance, no game rule touched, a cost that can be measured and stays small.

**Non-Goals:** configurable density, scenery in the map window, a general particle engine.

## Decisions

### Own drawings for each theme, in the generator

Floors become 64×64 pixels: big enough that the repetition isn't obvious, and as wide as the sheet. They use the theme's present colours with two or three shades in between. Walls stay 10 pixels thick, in tiles of 20×20 whose halves also fit, because most walls are 20 units thick. Borders keep their drawing. Rooms of an adventure without a theme use a new `floor-hall`; the plain `floor` stays as it is for Survival and the start screen.

*Instead:* big painted pictures per room. They would look best, but every room that the user makes would need one, and they take far more memory.

### Places worked out from the room (`src/render/scenery.ts`)

A pure function `sceneryOf(world, room)` returns `{ kind, x, y, flip, phase }[]`. It lays cells of 160×160 units over the room, and a number from the room's id and the cell decides whether something lies there (about two of three), what, and where in the cell. A place too close to something from the list in the spec is skipped. Near walls it prefers heaps, rubble and tufts, so that rooms look used at their edges. The largest room gets about 200 things. It doesn't draw, so Vitest can check all 37 rooms.

*Instead:* `Math.random()` once per visit. The same room would look different to everyone. *Or* objects in Tiled: 37 rooms by hand, and none for the user's own rooms.

### Three layers

- **Still things** are sprites in a container that is rebuilt with the floor, below ground, signs and teleports.
- **Moving things** have 2 frames. Only those on the screen change their picture, each with its own `phase`.
- **Particles** are a fixed number of sprites. The place of number `i` follows from the time and `i`, so there is nothing to keep, create or remove. They lie above walls and below characters and shots.

Lava and water flow by moving the texture of their existing tiles, in whole pixels, a few times a second. Ice, snow and plates stand still: on ice, movement would say that something slides.

The clock is `state.runTicks`, as for teleports: it stands still in a pause.

### Brightness is checked, not judged

The sprite test gets limits for brightness: an upper one for all pixels of floors, a higher one for scenery, and both below the darkest enemy, shot and item. Screenshots in grey cover the rest.

### Reduced motion

`matchMedia('(prefers-reduced-motion: reduce)')` is read when drawing, so a change counts at once. There is no switch in the game: the system has one.

*Instead:* lowering the effects automatically when the game gets slow. The fixed limits make that unnecessary, and a picture that changes by itself is confusing.

## Risks / Trade-offs

- [Textures make fights harder to read] → dark and calm floors, limits in the test, screenshots in grey with marks and shots of each kingdom.
- [Scenery is taken for items] → no outline, dimmer, and nothing within 60 units of an item's place.
- [Embers look like fireballs, flakes like snowballs] → one or two pixels, faint, below everything that hurts.
- [Too many sprites on phones] → one texture, off-screen things are skipped, half the particles; the time per frame is measured before and after.
- [The sheet grows to about 1,600 pixels in height] → still below the 2,048 that every device can load.
