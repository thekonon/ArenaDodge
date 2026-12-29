# Proposal

## Why

Grenades let a player clear one crowded spot when they choose to. Late waves, though, can fill the whole arena: enemies, shooters, the boss and its shots all at once. A rare Laser that a player saves for that moment and fires with one key adds a "panic button". Finding one feels special, and it gives a way to finish off a boss.

## What Changes

- **New pickup: Laser.** A fifth random pickup type, rarer than the others: each other eligible type is twice as likely as a Laser, so with all five eligible a Laser is one pickup in nine. A Laser is not offered while every active player already holds one.
- **Carrying:** a player holds at most 1 laser. Collecting a Laser while holding one wastes it, but this can only happen in a group, where another member needed it. Held lasers are lost when the run ends.
- **Firing:**
  - **Keyboard:** pressing **2** during a run fires it at once. In the shop, key 2 still buys what it buys today.
  - **Touch:** a new **Laser** button sits above the Grenade button, shown while the player holds a laser.
- **Effect** (instant, over the whole arena, through walls):
  - every enemy and shooter dies, scoring as if shot down;
  - every boss shot and shooter shot vanishes;
  - the boss takes 30 damage. This *can* kill it, which gives the usual boss bonus and wave shortening.

  Players are never hurt.
- **On screen:**
  - a beam from the firing player to everything it hit, fading over a third of a second, with a quick bright flash;
  - a new Laser pickup sprite;
  - the HUD line "Laser" while the player holds one;
  - the start screen's controls line adds "Laser: 2".
- **Groups:** each member has their own laser. Everyone sees the beams.

### Out of scope

- Aiming or directing the laser: it always clears the whole arena.
- Buying lasers in the shop, or holding more than one.
- Any change to grenades, walls or the other pickups' effects.
- Sound.

## Capabilities

### New Capabilities
- `laser`: carrying a laser, firing it (key 2, the touch button), what it does to enemies, shots and the boss, and how it shows on the HUD and on screen.

### Modified Capabilities
- `power-ups`: Laser joins the random pickups with lower odds and its own eligibility rule ("Pickup appears"); collecting a Laser ("Collecting a pickup").
- `graphics`: the Laser pickup gets its own sprite ("Character sprites": five pickups that look different from each other).

## Impact

- **Game code** (`src/game`):
  - a new `laser.ts`;
  - `types.ts`: `Member.lasers`, `InputState.laser`, `GameState.laserBeams`, and the `'laser'` pickup kind;
  - weighted choice in `powerups.ts`;
  - `step.ts`, `state.ts`, `members.ts`, `hud.ts`, `constants.ts`.
- **Input and network:**
  - `src/input/keyboard.ts`: key 2 also sets `laser`;
  - `src/net/messages.ts` (`INPUT_FLAGS`) and `server/session.ts` (`ONE_TICK_FLAGS`).
- **Screen:**
  - `src/render/render.ts`: the beams;
  - `src/render/ui.ts`: the HUD line;
  - `src/render/prompts.ts`: the controls line;
  - a new `src/ui/laserButton.ts`, wired up in `main.ts`, with CSS in `index.html`;
  - the sprite sheet: a `pickup-laser` frame.
- **Tests:**
  - the equal-chance pickup test becomes a weighted one;
  - the recorded replays change only if a pickup kind drawn in them changes. The same single random draw is kept, so the rng sequence is unchanged; to be checked.
- No new dependencies.
