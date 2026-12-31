# Design

## Context

See proposal.md for the motivation. What shapes the approach:

- `src/adventure/world.ts` turns room files into one `World`, the same in every browser and on the server. The game state only holds what changes.
- The browser runs a group adventure ahead with `adventureTick` and replaces its copy on every update (`src/net/prediction.ts`). In that copy, teammates get no input.
- An adventure's walls are the world's own list, are not sent, and are filled in by the browser. The wall caches in `src/game/walls.ts` belong to the list object, so an unchanged list must stay the same object.
- `Member.turrets`, `Progress.turrets` and `heldTurrets` belong to the Survival shop. `src/game/turrets.ts` has the rules for where a turret fits.
- The adventure menu (`src/ui/adventureMenu.ts`) exists only in the browser. An open menu means no ticks in solo and empty inputs in a group.

## Goals / Non-Goals

**Goals:**
- Solo, the server and the browser's copy share one set of item rules.
- Rooms that only have today's objects work without changes.
- Survival plays exactly as before, including its random sequence.
- Doors and cracked walls can later be opened by other things, such as pressure plates.

**Non-Goals:**
- A general item system for Survival.
- A script or effect language in Tiled. Each kind's effect is in the code.

## Decisions

### 1. The world lists the items, the state says where they are
`World` gets `items`, `doors` and `cracks`, each in a fixed order. The game state refers to them by index:

- `taken`: items no longer at their first place
- `dropped`: items left by a player who went away, with their position
- `opened`: doors and cracked walls that are gone
- `fuses`: lit dynamite, with position and ticks left
- `Member.items`: what a player carries

A placed turret is a normal `Turret` with the index of its item. `startAdventure` empties all of these. Survival leaves them empty.

*Instead of:* full items with name and text in the state. Letters of up to 1000 characters would then be in every update, 20 times a second.

### 2. Closed doors and cracked walls are walls
A function gives the wall list for a set of opened ones: the world's walls plus every door and cracked wall still closed. It remembers the last list, so the same set gives the same object. `state.walls` is replaced when something opens, and the browser fills it in from `opened`. Movement, bullets and turret placing then need no changes.

### 3. Item rules run in `adventureTick`
Pickups, doors, fuses and turrets are worked out there, so they run ahead in the browser like teleports. They depend on your own position and input, or on a countdown. When a teammate was first, the next update puts it right. Completing the adventure stays with the server.

The order within a tick is: move, teleport, pick up, open doors, use items. Players are handled in slot order, which settles ties.

### 4. Buffs change the two formulas, not the progress
The player's speed becomes 240 × (1 + 0.1 × buffs). The fire interval is divided by (1 + 0.2 × buffs), next to the rank bonus, whose fractional cooldown already carries over. At most 5 buffs of each kind count, so the bullet count stays reasonable for solo players with all upgrades.

*Instead of:* raising the Attack Speed level. A solo player at level 5 would get nothing from it.

### 5. A key is kept, and dynamite comes back
Keys that are used up, or dynamite that can be wasted, let a group make the exit unreachable without knowing it. The check could not promise anything either. With these two rules, using an item never takes a way away, so the check stays simple: what is reachable only grows.

*Instead of:* counting sticks and keys, and checking every order of using them.

### 6. The check repeats until nothing new opens
The present check walks from the start through teleports. Now it also collects the items it reaches. A door is opened when its key is collected and the player can touch it. A cracked wall is opened when any dynamite is collected and the player can stand within 120 units. Opening one frees its cells on the grid, and the walk goes on. When nothing more changes, whatever is left is reported. An unknown key name, or a cracked wall in a world without dynamite, is reported by itself.

### 7. Existing inputs are used for dynamite and turrets
Key 1 (`grenade`) lights dynamite, key 3 (`turret`) places or takes back a turret, and `turretTap` does it on touch. The two existing touch buttons get adventure labels. Light and Place in the inventory send the same inputs, so the server needs no new message. Near a standing turret, taking it back wins over placing another.

Placing uses `turretFits`, plus a check that the point is in the player's own room. `updateTurrets` is not called yet, because there is nothing to shoot at.

### 8. The inventory is an HTML panel like the menu
It is built in `src/ui/inventory.ts` next to the menu, and one small piece of state in the browser says which of the two is open. HTML gives hovering, scrolling and long text without drawing code. All names and texts are set as plain text, never as HTML. The B key is not part of the inputs sent to the server.

Descriptions of items on the ground are drawn on the canvas next to the item, using the mouse position the game already has.

### 9. "Ben has the Cellar key" is worked out in the browser
The browser compares what each player carries with the frame before, and shows a line for 3 seconds. Nothing extra is sent. A pickup that the server takes back shows the line for the teammate instead.

### 10. Items are drawn with the existing pixel art tools
Each kind gets a small sprite made like the present ones (`src/render/sprites.ts`), used on the ground and in the inventory. Doors have a different colour and a keyhole, and cracked walls have cracks.

## Risks / Trade-offs

- [Two players reach an item together, and one sees it for a moment before it is gone] → Accepted. The round trip is short, and the server's answer is final.
- [A letter goes to one player, so the others can't read it] → This follows from "first one there takes it". They can tell each other, and the designer can place several copies.
- [A player with a key goes away from the keyboard] → The others can't get it until that player leaves the group. Giving items is out of scope.
- [A player leaves while they are past a one-way teleport, and the key stays there] → The others can get there the same way. The guide advises against needing a key before a one-way teleport.
- [New pages and an old server, or the other way round, during an update] → A reload fixes it, as today.
- [More work in the check for large worlds] → The time for 30 rooms of 10 × 10 screens is measured again (2.2 seconds today) and must stay within a few seconds.

## Migration Plan

Nothing to migrate. A group's save file has no adventure progress, and existing room files stay valid.
