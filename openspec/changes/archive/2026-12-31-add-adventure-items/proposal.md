# Proposal

## Why

Adventure has rooms, teleports and an exit, but nothing to find or solve in them. Items on the ground, together with doors and walls they open, give the user the first real puzzle pieces for the rooms they design.

## What Changes

- **Items on the ground**, placed in Tiled and picked up by walking over them. There are six kinds:
  - **Movement speed** and **attack speed** buffs, which stay until the adventure starts again and add up when you find more.
  - **Key:** opens every locked door that needs it, for the whole group.
  - **Dynamite:** you light it where you stand. After 3 seconds it blows open cracked walls nearby.
  - **Turret:** you place it in the room and can take it back. It has nothing to shoot at until enemies are added.
  - **Letter:** a piece of paper with the text you write in Tiled.
- **Locked doors and cracked walls:** two new objects to draw in Tiled.
- **First one there takes it.** An item goes to the player who picks it up. If they leave the group, everything but their buffs stays behind on the ground.
- **An inventory** with B, or a Bag button on touch screens. It shows what you carry, reads letters and uses items. In a group the others play on; a solo adventure stands still.
- **Descriptions** when the mouse is over an item, in the inventory and on the ground. On touch screens a tap in the inventory shows them.
- **The world check** knows items, doors and cracked walls, and reports an exit, room or item that nobody can get to with the items in the world.
- **The sample world and the guide** show each of them.

**Out of scope:**
- enemies, so turrets don't shoot yet
- giving or dropping items by hand, and trading
- keeping items after the adventure ends, or for a player who leaves and comes back
- items in Survival, whose own pickups, turrets and grenades don't change
- buttons, pressure plates, own item kinds or pictures, and formatted or illustrated letters
- a check for dead ends, such as a one-way teleport away from a key

## Capabilities

### New Capabilities

- `adventure-items`: the items of an adventure: picking them up, what each does, locked doors, cracked walls, the inventory and descriptions.

### Modified Capabilities

- `adventure-mode`: buffs change walking and shooting speed, turrets and dynamite have keys and buttons, and the help line names the inventory.
- `adventure-rooms`: items, doors and cracked walls in room files, and the check of them.

## Impact

- **Game rules:** `src/adventure/` (reading rooms, the check, the adventure's rules) and small changes in `src/game/` (state, movement and fire rate, turret placing).
- **Group play:** `src/net/messages.ts` and `src/net/prediction.ts`. Items are part of the game's updates. Saved groups don't change.
- **Screen and input:** `src/main.ts`, `src/input/keyboard.ts`, `src/render/`, `src/ui/`, `index.html`.
- **World:** the three sample rooms and `world/README.md`.
- **Existing rooms** keep working without changes.
- **Dependencies:** none added.
