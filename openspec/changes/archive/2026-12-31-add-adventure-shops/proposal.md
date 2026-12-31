# Proposal

## Why

Both bosses can be reached from the first room, after three enemies. The way there should be a journey: more enemies from the start, rooms that have to be won, money to earn and spend, and bosses that give what can't be bought.

## What Changes

- **A longer way to the bosses:** the sample world grows from 5 to 9 rooms. Players win two fight rooms before they reach the boss arenas, and a third one before the exit.
- **More enemies from the beginning:** the hall and the lower garden have about three times as many, the cellar more than twice as many.
- **Fight rooms** (new): once a player is in, the teleports out close, and 1 to 5 waves of enemies come. When the last wave is defeated, the way is open for good.
- **Coins** (new): enemies that a player or turret defeats leave coins on the ground. The first player there takes them. Coins exist only in this adventure, never in a Survival wallet.
- **Shops** (new) at two places: after the first fight, and right before the bosses. Everyone can buy for themselves:
  - attack speed, movement speed and damage, 2 levels each
  - hearts to bring back teammates
- **What bosses are for:** more levels than that, the shield, the piercing power, extra lives and the new ammunition can't be bought.
- **Heavy rounds** (new): ammunition that only bosses leave behind. Each of its owner's bullets deals 3 more damage, and flies on while it has damage left. It lasts until the adventure ends. Both arenas leave one.
- **The world check and the guide** cover fight rooms, shops and heavy rounds.

**Out of scope:**
- changes to Survival, its shop and its coins
- coins or bought levels that are kept after the adventure
- sharing or giving coins to teammates
- more coins, enemies or waves for bigger groups
- setting prices, goods or coin values in Tiled
- selling things, or a shopkeeper character
- new kinds of enemies or bosses, and changes to the boss fights
- buying shields, lives, piercing or heavy rounds
- limited ammunition that runs out
- saving the progress of an adventure
- sounds

## Capabilities

### New Capabilities

- `adventure-fights`: rooms that players can't leave until they have defeated every wave of enemies in them.
- `adventure-shop`: coins that enemies leave, and the shops where players spend them on a few basic levels.

### Modified Capabilities

- `adventure-items`: heavy rounds, a new item that only bosses leave.
- `adventure-enemies`: what happens to an unfinished fight in a room without players, when enemies wait, and what the server decides.
- `adventure-mode`: coins and shops exist in an adventure now, the screen shows your coins, and teleports are also closed during a fight.
- `adventure-rooms`: shops, waves and heavy rounds in room files, what the check does with them, and the new sample world.

## Impact

- **Game rules:** `src/adventure/`, with new files for fights and for coins and the shop. In `src/game/`, `types.ts` gets new state.
- **Group play:** updates carry coins and fights, and a purchase is an input like the others. Server and browsers have to be from the same version, as with every change so far.
- **Screen:** a shop window like the inventory, opened with E or a touch button; coins on the ground and on screen; the progress of a fight; new sprites from `scripts/generate-sprites.mjs`.
- **World:** four new room files, changes to all five present ones, and `world/README.md`.
- **Rooms people have made:** they keep working without changes. Their enemies leave coins, which only matter with a shop.
- **Dependencies:** none added.
