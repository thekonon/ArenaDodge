# Proposal

## Why

The adventure ends with the main boss. It should go on: defeating him opens the way into a frozen world with its own ground, enemies and power-ups. By then players deal about 30 extra damage with every bullet, so new enemies have to be dangerous for what they do, not for the hits they take.

## What Changes

- **A way on from the Throne Room.** Once the main boss is defeated, a second teleport there leads to the frozen kingdom. Its checkpoint moves there too.
- **Four rooms:** each of the first three has one kind of ground and brings one new enemy, the fourth has everything.

  | Room | Ground | New there |
  |---|---|---|
  | **Ice Gate**, to explore | sliding ice | snowballs |
  | **Frozen Lake**, a fight room | breaking ice | ice guards, Ricochet |
  | **Crystal Cave**, to explore | deep snow | frost mages, Frost rounds, a shop, a heart |
  | **Frost Keep**, a fight room | all three | all three enemies together |

- **Three enemies:**
  - **Snowball:** rolls at players, and splits into two fast small ones when it is shot.
  - **Ice guard:** its shield stops every shot from the front. Players have to get behind it, or push it with the blast wave.
  - **Frost mage:** marks a circle under a player for 1 second. Then it hurts whoever is in it, and leaves deep snow for a while.
- **Three power-ups:**
  - **Dash:** key Q or a button: a short burst that passes through enemies and shots, every 4 seconds. Everyone can take it in the Throne Room once the main boss is defeated.
  - **Ricochet:** bullets bounce off a wall once. The first player there gets it.
  - **Frost rounds:** hits slow enemies, and bosses a little. The first player there gets it.
- **The exit stays where it is for now.** Until `add-frost-king` is in, the frozen kingdom is an extra that ends in the Frost Keep. Then the exit moves, and everyone has to go through.

Needs `add-checkpoints` and `add-frozen-ground`, and the user's word that sliding feels right.

**Out of scope:**
- the Frost King, his arena, and moving the exit: `add-frost-king`
- the new enemies and power-ups in today's kingdoms, in shops, and in what bosses bring or leave
- more damage, lives or other numbers for players
- enemies with more than 4 hits
- Survival

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adventure-kingdoms`: the frozen kingdom and the way into it.
- `adventure-enemies`: snowball, ice guard and frost mage.
- `adventure-items`: Dash, Ricochet and Frost rounds.
- `adventure-rooms`: the new kinds in room files, `{dash}` in signs, and 24 rooms in the sample world.
- `adventure-shop`: the coins of the new enemies.

## Impact

- **Game rules:** new files `src/adventure/frostEnemies.ts` and `src/adventure/frostPowers.ts`; `enemies.ts`, `carried.ts`, `gifts.ts`, `itemText.ts`, `room.ts`, `world.ts`; small hooks in `src/game/shooting.ts` and `walls.ts` that do nothing in Survival.
- **Input:** a new key and touch button, and a new field in the messages to the server.
- **Group play:** updates carry circles, shields and dashes. Server and browsers have to be from the same version.
- **Screen:** sprites and effects for the above.
- **World:** rooms `ice-1` to `ice-4`, a teleport and an item in `throne`, and `world/README.md`.
- **Dependencies:** none added.
