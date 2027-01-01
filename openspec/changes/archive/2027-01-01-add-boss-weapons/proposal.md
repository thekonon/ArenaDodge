# Proposal

## Why

The three kingdom keys only open the way to the main boss. Each boss should give something players look forward to, and a reason to choose which kingdom to play first. So each key now opens a cell with a weapon that exists only once.

## What Changes

- **Three weapon cells at the crossroads** replace the three locked doors in front of the main boss. Each cell has its own door and one weapon:

  | Key from | Opens the cell with | What it does |
  |---|---|---|
  | Laser boss | **Laser bot** | Flies around its owner. Every 3 seconds it shoots the nearest enemy for 5 damage plus the owner's damage bonuses |
  | Wave boss (Blast kingdom) | **Blast wave** | Key 2 or a touch button sends a ring out from the player. It deals 1 damage to each enemy it reaches and pushes it away. It reaches 250 units, and is ready again after 5 seconds |
  | Charging beast (Grasslands) | **Ring cannon** | While its owner shoots, it also fires 12 bullets in all directions every 2 seconds, like a boss |

- **BREAKING:** the portal to the main boss is open from the start. A sign warns that it is very strong and that its arena closes behind you.
- **One of each:** in a group, the first player in the cell takes the weapon. It lies on the ground again when its owner dies or leaves, so a teammate can take it.
- The new weapons can be given with `give` and `adventure.give`, and used in rooms that people draw themselves.

**Assumptions** (not in the request, easy to change):
- The blast wave spreads all around the player, as the wave boss's does. Walls stop it.
- Bosses take the 1 damage but aren't pushed.
- The bot and the ring cannon need no key. Having a weapon is enough.

**Out of scope:**
- changes to Survival, its laser, its grenades and its cannons
- changes to the bosses, their health, their attacks and what else they leave (heavy rounds, powers, power-ups)
- choosing the ring cannon's direction, or switching a weapon off
- levels or upgrades for the three weapons, and selling them in shops
- handing a weapon to a teammate other than by dying or leaving
- making the main boss easier for those who go there early, or a way out of its arena
- sounds

## Capabilities

### New Capabilities

- `adventure-weapons`: the three weapons that exist once, what each one does, who has them, and how they show on the screen.

### Modified Capabilities

- `adventure-kingdoms`: cells with weapons instead of doors in front of the main boss, whose portal is open.
- `adventure-rooms`: the three new kinds of items, `{blast}` in signs, and the sample world.
- `adventure-mode`: key 2 and its button send the blast wave.
- `adventure-shop`: enemies defeated by any weapon leave coins.
- `adventure-difficulty`: on Hard, the cells stay locked without their keys.
- `item-gifts`: ids for the new weapons, and no second one of each.

## Impact

- **Rules:** new `src/adventure/weapons.ts`; changes in `carried.ts`, `items.ts`, `itemText.ts`, `gifts.ts`, `room.ts`, `enemies.ts` and `adventure.ts`; new fields in `src/game/types.ts`.
- **World:** `world/crossroads.tmj`, `world/start.tmj` and the guide `world/README.md`.
- **Screen and controls:** `src/render/render.ts`, `prompts.ts`, `src/ui/adventureButtons.ts`, `src/main.ts`, and new sprites from `scripts/generate-sprites.mjs`.
- **Groups:** the weapons are part of the state that is sent already. No new messages and no new dependencies.
