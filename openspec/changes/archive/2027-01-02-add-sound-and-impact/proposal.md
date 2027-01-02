# Proposal

## Why

The game is completely silent, and hits look weak: an enemy just changes or disappears. Players miss warnings that they don't look at, and a strong weapon feels like a weak one.

## What Changes

- **Sounds** for what happens on your screen, in Survival and Adventure, alone and in groups:
  - your weapons, skills, dash, grenades, lasers and blast waves, and your teammates' more quietly
  - enemies being hit and defeated, explosions, bosses appearing and being defeated
  - losing a life, losing the shield, dying, being brought back
  - picking up, buying, levels, doors, teleports and checkpoints
  - warnings before the attacks of bosses, and before those of enemies that mark theirs
  - a new wave, and the end of a run or an adventure
- **Impact:** enemies light up when hit, sparks fly when they are defeated, the edge of the screen turns red when you lose a life, and the screen shakes a little for explosions, lost lives and defeated bosses.
- **Volume:** a Sound button at the bottom right of the start screen, the shop, the pause and an adventure's menu opens a slider from 0 to 100. N mutes and unmutes at any time. Both are remembered on the device. It starts at 50.
- The screen doesn't shake, and no sparks fly, for players whose device asks for reduced motion.

**Out of scope:** music and background noise; separate volumes for kinds of sounds; a switch of its own for shaking; freezing the game for a moment on a hit, which a group can't do; numbers for damage; vibration of phones; sounds for clicks on buttons; the rules of the game.

## Capabilities

### New Capabilities

- `sound-effects`: what can be heard and when, the limits that keep it pleasant, and the volume setting
- `impact-effects`: how hits, defeats, explosions and lost lives show on the screen, and reduced motion

### Modified Capabilities

None.

## Impact

- **New:** `src/effects/` (what has just happened, the sounds, the impact) and `src/ui/soundButton.ts`, with tests.
- **Changed:** `src/main.ts`, `src/render/render.ts`, `src/render/ui.ts`, `src/input/keyboard.ts`, `src/storage/settingsStore.ts`, styles in `index.html`.
- No audio files and no new dependencies: the sounds are made in the browser. No change to the rules, saves, messages, rooms or the server.
