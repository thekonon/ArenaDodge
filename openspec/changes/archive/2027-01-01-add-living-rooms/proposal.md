# Proposal

## Why

All rooms of an adventure have the same floor of empty squares and the same bricks, only tinted. A meadow is a green grid, a smelter an orange one. Nothing lies around and nothing moves except enemies, so the world feels sterile, and the kingdoms feel alike.

## What Changes

- **Floors:** every theme gets a floor of its own instead of the tinted grid. Rooms without a theme get one too.
- **Walls:** every theme gets walls of its own material, in the colours they have now.
- **Things lying around:** small pictures on the floor, different for each theme, at places that are the same on every visit and for everyone. They are only to look at: nobody bumps into them.
- **Life:** some of them move a little, lava and water flow slowly, and a few small particles drift through the air.

| Theme | Floor | Walls | On the floor | In the air |
|---|---|---|---|---|
| `laser` | metal plates with rivets | metal panels with a red light strip | cables, vents, broken lenses, *blinking lamps* | faint sparks |
| `blast` | sooty cobbles | bricks with iron bands | coal, scorch marks, bolts, *glowing embers* | smoke and embers |
| `grass` | grass with lighter and darker patches | leafy hedges | flowers, mushrooms, stones, *swaying tufts* | pollen and leaves |
| `frost` | frozen stone with snow in the joints | blocks of ice and snow | snow heaps, icicles, frozen twigs, *glinting crystals* | snowflakes |
| `fort` | worn flagstones | sandstone with moss | rubble, bones, torn banners, *flickering candles* | dust |
| `lava` | cracked basalt | basalt with glowing joints | ash, obsidian, charred bones, *glowing cracks* | rising embers |
| none | slate slabs | the bricks of today | pebbles, cracks, moss, *flickering candles* | dust |

Recommended settings chosen here:

- Fighting comes first: floors stay dark and calm, and everything on them stays dimmer than enemies, shots, marks and items.
- It costs little: no lights, shadows or filters, at most 24 particles on the screen, and 12 on a phone.
- Players whose system asks for less motion see everything, but nothing of it moves.
- "Later theme textures to the laser maps" is taken to mean laser theme textures.

## Capabilities

### New Capabilities

- `adventure-scenery`: floors, walls, things lying around and movement in the rooms of an adventure, and what they may cost.

### Modified Capabilities

- `adventure-mode`: a room's theme decides its textures too, no longer only its colours.

## Impact

- `scripts/generate-sprites.mjs` and the sprite sheet: 7 floors, 6 walls and about 35 small pictures more
- `src/render/`: a new module that chooses the places, without drawing, and its use in `render.ts`
- `world/README.md`: what each theme looks like. Rooms made by the user get all of it through their `theme`; no room file changes.
- No change to game rules, the server, messages or saved adventures. The running server needs no restart for it.

**Out of scope:** the maps of Survival, new themes, decorations placed by hand in Tiled, things that block the way or can be broken, sounds, weather that changes the game, lighting, new pictures for enemies or items, and the map window, which keeps its plain colours.
