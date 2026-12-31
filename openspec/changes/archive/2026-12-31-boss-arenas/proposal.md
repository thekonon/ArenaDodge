# Proposal

## Why

The laser and wave boss have 60 health and can be left at any time, so a fight is over in seconds or can be done in small safe steps. They should be arena fights: once you are in, only winning gets you out, and the fight grows on both sides.

## What Changes

- **No way out:** in the room of a laser or wave boss, the teleports don't take anyone away until the boss is defeated. Teammates can still come in at any time.
- **1000 health, and it heals:** both bosses in the sample world have 1000 health and get 5 back every second during the fight.
- **Large health bar:** everyone in the arena sees the boss's name and health at the top of the screen, such as "640 / 1000".
- **The fight starts at once:** the boss wakes as soon as a player enters its arena.
- **10 new enemies every 10 seconds:** marks show for 1 second where they appear. There is no limit of its own for an arena; the whole world never has more than 150 enemies alive.
- **A power-up for every 100 damage** dealt to the boss, somewhere in the arena, for the first player who takes it:
  - About every second one is **damage**: each of your bullets deals 1 more. These add up without limit.
  - The others are attack speed, movement speed, a shield, or an extra life.
  - They last until the adventure ends, like the present buffs.
- **When the boss falls**, the other enemies in its arena are gone too, and the teleports work again. The extra life for everyone, the key and the permanent power stay as they are.
- **When everyone in the arena is dead** while a teammate lives elsewhere, the fight starts over: the boss has all its health again, and the enemies it brought are gone.
- **The world check and the guide** cover arenas: health up to 5000, at least one teleport that leads out, no start or exit inside.

**Out of scope:**
- the boss in the garden: it keeps its 40 health, small health bar and shots, and its room can be left
- Survival and its boss
- new attacks, or attacks that change during the fight
- more health, enemies or healing for bigger groups
- setting the healing, the new enemies or the power-ups in Tiled; only the health can be chosen
- placing the new power-ups in ordinary rooms
- a way to give up a fight other than leaving the adventure
- making the rest of the adventure harder to match the power-ups players keep
- sounds

## Capabilities

### New Capabilities

None. Arenas belong to the bosses that have them.

### Modified Capabilities

- `adventure-bosses`: the arena, healing, the health bar, new enemies, power-ups, and starting over; attacks end and enemies are called differently where players can't leave.
- `adventure-enemies`: when bosses wake, what happens in a room without players, where extra lives come from, and what the server decides.
- `adventure-items`: buffs and powers can also come from an arena, and damage power-ups add up.
- `adventure-rooms`: a boss's health, rules for arenas, and the sample world.
- `adventure-mode`: teleports that are closed during a boss fight.

## Impact

- **Game rules:** `src/adventure/` (enemies, lives, items, teleports, the check), with a new file for the arena. In `src/game/`, `types.ts` (new state) and `boss.ts` (counting damage).
- **Group play:** updates carry the enemies and power-ups that a boss brings. Server and browsers have to be from the same version, as with every change so far.
- **Screen:** the large health bar, closed teleports, two new sprites from `scripts/generate-sprites.mjs`, and messages for power-ups.
- **World:** `observatory.tmj`, `foundry.tmj` and `world/README.md`.
- **Rooms people have made:** a laser or wave boss without `hits` now has 1000 health instead of 50. A room with such a boss and the start, the exit or no way out is now a mistake.
- **Dependencies:** none added.
