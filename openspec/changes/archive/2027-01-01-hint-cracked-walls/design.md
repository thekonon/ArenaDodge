# Design

## Context

- `adventureHint` in `src/render/adventureHud.ts` picks the one line at the bottom of the screen, in order of importance. For locked doors it asks `missingKey` in `src/adventure/items.ts`, which finds closed gates within `DOOR_HINT_REACH` (20 units).
- A cracked wall is a gate with `opens: 'blast'`. Lit dynamite is in `state.fuses`, and blows up the cracked walls of its room within `DYNAMITE_RADIUS` (120).
- The line has no wording for touch yet. Other lines get theirs from `prompts(touch)`.

## Goals / Non-Goals

**Goals:** the hint follows the same rule as the explosion, so it can't promise or hide the wrong thing.

**Non-Goals:** see "Out of scope" in the proposal.

## Decisions

**1. `atCrackedWall(state, m)` in `items.ts`,** next to `missingKey`: whether a closed cracked wall is within reach of a living player that no burning dynamite is about to blow up. The test "this dynamite blows up this wall" is taken out of `updateDynamite` and used by both.

**2. Last in the order.** The hint comes after all others, because a wall is always there, while a dead teammate beside it would otherwise be hidden by it. The shop's line comes after hints as before; a shop is at least 80 units from a cracked wall.

**3. Two texts.** "Cracked wall. Dynamite can blow it up." without dynamite. With it, "Cracked wall. Press 1 to light your dynamite." or "Cracked wall. Tap Dynamite to light it." from `prompts`. `adventureHint` gets `touch` as a third parameter.
*Instead of:* one text for both. Someone who picked up dynamite an hour ago may not remember the key.

**4. Nothing for the server.** The browser has all of this in its own copy of the state, as for the other hints, so it reacts at once in groups too.

## Risks / Trade-offs

- **Players know that they need dynamite, but not where it is** → wanted: looking for it is the puzzle. In the game's world it lies in the same room.
- **The hint sits over the help line on a phone** → same place and size as the hint for locked doors. Looked at on 844 × 390.
