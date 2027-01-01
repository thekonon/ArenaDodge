# Proposal

## Why

Nothing in the game says what a cracked wall is or how to get past it. A locked door names the key it needs, but at a cracked wall players see nothing, and the only note about dynamite lies behind the world's only cracked wall. So players miss both.

## What Changes

- A living player next to a cracked wall sees at the bottom of the screen that dynamite can blow it up.
- With dynamite in their bag, they see how to light it instead: key 1, or the Dynamite button on a touch screen.
- Once dynamite burns close enough to blow up that wall, the hint is gone.
- `world/README.md` says that players get this hint.

**Out of scope:** saying or showing where dynamite lies, changes to rooms or signs, more dynamite or cracked walls, dynamite in shops, a new look for cracked walls, and hints in Survival.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `adventure-items`: a hint at cracked walls.

## Impact

- **Rules:** `src/adventure/items.ts` (whether the player stands at a cracked wall), next to the one for locked doors.
- **Screen:** `src/render/adventureHud.ts` (the line), `src/render/prompts.ts` (wording for keyboard and touch), `src/render/ui.ts` (passes on which one).
- **Text:** `world/README.md`.
- No changes to the server, messages, saved files or the world, and no new dependencies.
