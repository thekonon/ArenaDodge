# Proposal

## Why

Adventure rooms have items, doors and an exit, but nothing dangerous, so there is little reason to shoot and turrets have nothing to do. Enemies placed by the room's designer make the rooms a challenge, and give a group a reason to stay together.

## What Changes

- **Enemies placed in Tiled:** a new object class `enemy` with Survival's three sorts:
  - **Chasers** run at players. They take 1 to 4 hits (red, yellow, green, white).
  - **Shooters** walk slowly and fire at players.
  - **One boss** in the whole world, with a health bar and as much health as the designer gives it.
- **They wait until you come.** An enemy stands still until it sees a player or is hit. It never leaves its room. When no living player is left in the room, its enemies go back to their places.
- **Defeated enemies stay defeated** for the whole group until the adventure starts again.
- **Two lives per player.** A hit costs one and gives 2 seconds of safety. A player who loses both is dead, and watches a teammate. All they carry except buffs lies next to their body.
- **Hearts:** a new item. A teammate who carries one brings a dead player back by walking up to the body. Each heart works once.
- **Adventure lost:** when nobody is left alive, everyone sees "Adventure lost" and can start again from the beginning. A solo player loses when both lives are gone.
- **Doors that open when a room is cleared:** a door can ask for all enemies in its room to be defeated instead of a key.
- **Turrets shoot** at enemies in their room, and can be destroyed. A destroyed one lies at its first place again.
- **Auto-fire** on touch screens works in Adventure too.
- **The world check** knows enemies, hearts and the new doors. **The sample world and the guide** show each of them.

**Out of scope:**
- more than one boss in the world, new sorts of enemies, and own speeds or pictures for them
- enemies that come back, arrive in waves or carry items
- more enemies or stronger ones for bigger groups
- dynamite that hurts enemies or players
- score, coins or kills counted in Adventure, and the Survival upgrade Extra Life there
- hearts that add a life to someone alive, or save a solo player
- any change to how Survival plays

## Capabilities

### New Capabilities

- `adventure-enemies`: enemies in the rooms of an adventure, players' lives, death and resurrection, losing the adventure, and doors that open when a room is cleared.

### Modified Capabilities

- `adventure-mode`: shooting, bullets, the exit, the screen, leaving, joining and group play take enemies and dead players into account.
- `adventure-items`: turrets shoot and can be destroyed, and hearts stay behind when a player leaves.
- `adventure-rooms`: enemies, hearts and doors for cleared rooms in room files, and the check of them.

## Impact

- **Game rules:** `src/adventure/` (reading rooms, the check, enemies, lives) and `src/game/` (path finding for one room at a time; enemies, shooters, boss, turrets and collisions used in rooms).
- **Group play:** `src/net/`, `src/render/smoothing.ts`. Enemies become part of an adventure's updates, which get larger.
- **Screen and input:** `src/render/`, `src/ui/`, `src/main.ts`, and a heart sprite from `scripts/generate-sprites.mjs`.
- **World:** the three sample rooms and `world/README.md`.
- **Existing rooms** keep working without changes, and saved groups don't change.
- **Dependencies:** none added.
