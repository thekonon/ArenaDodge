# Proposal

## Why

The blast wave pushes small enemies away, but does next to nothing against bosses and is no answer to their rings. Meeting one wave with another is what players expect from it. Deflecting a ring at the right moment makes the weapon worth its 5 seconds, above all against the main boss on Medium and Hard, and lets a player protect teammates.

## What Changes

- **Boss rings are thrown back.** Where a player's blast wave meets a ring of a boss, that part turns round and flies back to the boss. A gap stays in the ring, so the player and everyone behind them is safe. The rest of the ring goes on.
- **It hurts the boss:** 20 health, plus 4 for each point of extra damage the player has. With a bonus of 10 that is 60. Once per ring and player.
- **Bomber rings end** where the wave meets them. Nothing flies back, because the bomber is gone.
- **Shots are deflected too.** Shots of shooters and of the plain boss fly back as bullets of the player.
- A thrown back ring is blue like the player's wave. The weapon's description says what it can do.

The wave stays as it is in everything else: 250 units in half a second, 1 damage, every 5 seconds. On Hard rings come more often than that, so walls are still needed.

**When players have it:** the blast wave lies in the cell that opens with the key of the Blast kingdom's boss. So deflecting helps in the other kingdoms and against the main boss, but not in the first fight against the wave boss, unless the weapon is given by console.

**Out of scope:** lasers (of bosses, sentries) and charges; touch and damage of enemies themselves; reach, cooldown and damage of the blast wave; rings that hurt other enemies on the way back; enemies or bosses that deflect; an earlier place for the weapon; health, attacks and rhythm of bosses; Survival.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adventure-weapons`: the blast wave deflects rings and shots.
- `adventure-bosses`: a deflected part of a ring hurts nobody.

## Impact

- Rules: `src/adventure/weapons.ts`, `waveBoss.ts` (gaps in rings), `enemies.ts` (a room's part of the state), `src/game/types.ts`, `state.ts`.
- Screen: `src/render/render.ts` draws gaps and what flies back; `src/adventure/itemText.ts`.
- Groups: `src/net/prediction.ts` fills in the new list for updates of an older server. Page and server have to be released together, as always.
- Guide: `world/README.md`. No room file changes.
