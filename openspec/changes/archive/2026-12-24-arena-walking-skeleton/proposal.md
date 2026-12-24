# Proposal

## Why

The project is empty. We need the smallest playable version of the game, a top-down arena where the player dodges waves of enemies and grabs power-ups. It proves the core loop is fun and sets up the code structure every later feature builds on. Building it first also takes one complete change through the OpenSpec cycle.

## What Changes

- Set up the project: Vite, TypeScript in strict mode, and Vitest, with npm scripts for `dev`, `build` and `test`.
- Add a fixed-timestep game loop that draws onto one canvas in the page.
- Add a player-controlled character that moves with WASD or the arrow keys and stays inside a rectangular arena.
- Add enemies that arrive in timed waves from the arena edges and chase the player. Each wave has more enemies, and faster ones, than the last.
- Add one power-up, the **Shield**. It appears at random spots and absorbs one enemy hit.
- Add a session lifecycle: start screen → playing → game over → restart. The score is based on survival time and waves survived, and a HUD shows score, wave number and shield status.

### Out of scope

- Sound, music and sprite art. Everything is drawn as simple shapes.
- More than one power-up type, player attacks or shooting.
- Pause, settings and menus beyond start and game over.
- Saved high scores and leaderboards.
- Mobile/touch controls and gamepads.
- Resizing the arena to the window. The arena has a fixed logical size and is scaled to fit the page.

## Capabilities

### New Capabilities
- `player-movement`: how the player character is controlled and kept inside the arena.
- `enemy-waves`: wave timing, how enemies spawn, how they chase the player, and how difficulty scales.
- `power-ups`: power-ups appearing, being collected and taking effect (the Shield first).
- `game-session`: the start / playing / game-over / restart lifecycle, collisions that end the run, score and HUD.

### Modified Capabilities

None. This is the first change.

## Impact

- New files: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html` and `src/`.
- New dev dependencies: `vite`, `typescript`, `vitest`. No runtime dependencies.
- No existing code or specs are affected.
