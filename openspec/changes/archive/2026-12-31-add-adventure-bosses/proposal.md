# Proposal

## Why

Adventure has one kind of boss, and it fights like an ordinary shooter with more health. Two bosses with attacks of their own, each in a room built for it, give players something new to learn: step out of the marked area, or get behind a wall in time.

## What Changes

- **Laser boss:** it marks three strips on the floor for 1 second, then fires lasers along exactly those strips. Walls stop the lasers.
- **Wave boss:** it sends out a slow ring that grows through the whole room. It can't be jumped over or walked through: players have to stand behind a wall. The ring is drawn only where it hurts, so the safe places behind walls can be seen.
- **Called enemies:** a room's designer can place chasers and shooters that appear only when the room's boss is down to half its health. A mark on the floor shows each place 1 second before.
- **Rewards for defeating a laser or wave boss:**
  - Everyone alive gets 1 extra life at once, wherever they are.
  - The boss leaves a power that lasts until the adventure ends, for the first player who takes it. **Piercing** makes each of your bullets deal 1 more damage. **Shield** takes a hit for you, and is back 30 seconds later.
- **Things that appear when a boss is defeated:** any item in a boss's room can wait for that, such as a key.
- **One boss per room** instead of one in the whole world.
- **Two boss rooms in the sample world**, both reached from the Entrance Hall in any order:
  - **Observatory:** the laser boss among pillars, with chasers and a shooter. It leaves the Sun key and the piercing power.
  - **Old Foundry:** the wave boss among short walls, with chasers that drive players out of cover. It leaves the Storm key and the shield power.
  - The way to the garden's boss and the exit now has a door for each of the two keys, so both bosses must be defeated.
- **The world check and the guide** cover the new bosses, powers and the property `appears`.

**Out of scope:**
- the new bosses in Survival, and any change to how Survival or its boss plays
- changes to the garden's present boss, which gives no extra life or power
- new kinds of ordinary enemies
- bosses that get stronger with bigger groups, or change their attacks as they lose health
- a power for every group member: there is one per boss, and the first player there takes it, like other items
- settings in Tiled for the attacks (number of lasers, speed, time between attacks); only the health can be chosen
- walls that lasers or waves destroy
- score, coins or anything else kept after the adventure
- sounds

## Capabilities

### New Capabilities

- `adventure-bosses`: the laser boss and the wave boss, their attacks and warnings, the enemies they call, and the rewards for defeating them.

### Modified Capabilities

- `adventure-enemies`: the new kinds, what costs a life, rooms without players, what a dead player keeps, and what the server decides.
- `adventure-items`: the two powers, and leaving with them.
- `adventure-rooms`: new kinds of enemies and items, things that appear during a boss fight, one boss per room, the check, and a sample world of 5 rooms.
- `adventure-mode`: a boss's reward is the one exception to "no life for kills".

## Impact

- **Game rules:** `src/adventure/` (reading rooms, the check, enemies, lives, items), with new files for the two attacks. In `src/game/`, `types.ts` (new state), `shooting.ts` and `collisions.ts` (more than one boss in an adventure).
- **Group play:** an adventure's updates also carry the bosses, their attacks and the shields. Server and browsers have to be from the same version, as with every change so far.
- **Screen:** `src/render/` (strips, lasers, rings, marks, shields), and new sprites from `scripts/generate-sprites.mjs`.
- **World:** two new rooms, changes in all three present ones, and `world/README.md`.
- **Rooms people have made** keep working without changes.
- **Dependencies:** none added.
