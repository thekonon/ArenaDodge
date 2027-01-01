# Design

## Context

See the proposal for why. What matters in the code today:

- `world/crossroads.tmj` (1440 × 960) has three doors, one behind the other, in a corridor at the top right that ends at the portal `T5`. Doors, keys and what lies behind them come from the room file alone, so cells need no new rules.
- What a player carries is a list of numbers (`Member.items`), and `carried.ts` tells from it what works. `isBuff` decides what stays with a dead player.
- `updateBullets`, `damageBoss` and `leaveCoins` decide hits, a boss's loss of health (which its power-ups count) and coins. `adventureTick` compares the enemies before and after the bullets to find out who was defeated.
- The browser of a group member runs `adventureTick` ahead of the server with `starts = false`.
- `input.laser` (key 2) is sent to the server already and unused in adventures.

## Goals / Non-Goals

**Goals:** three weapons that feel different, work in every room, and behave the same in solo and in groups. Survival's code and balance stay untouched.

**Non-Goals:** see "Out of scope" in the proposal.

## Decisions

**1. Weapons are items.** New kinds `laser-bot`, `blast-wave` and `ring-cannon`, added at the end of `ITEM_KINDS` and `NUMBERED`, so that existing numbers stay. Picking up, dropping at death, gifts, the map and the inventory then work without new code. They aren't buffs in `isBuff`, so they fall to the ground like keys. `pickUp` leaves a second one lying, as with heavy rounds.
*Instead of:* weapons for everyone, which the user decided against.

**2. One new file, `src/adventure/weapons.ts`**, has all rules of the three. Survival's `laser.ts`, `grenades.ts` and cannons aren't used: they have other rules (no walls, whole arena, shop levels).

**3. Order in a tick.** In the players' part, `fireRing` runs right after `fire`, and a press of 2 starts a ring. After `updateEnemies`, and after `before` is noted for the coins, each busy room's rings grow, bots fire, and then bullets move. So coins, a boss's `dealt` and its defeat work as they do for bullets. All three use `inBusyRooms`, so nothing reaches into another room.

**4. State.**
- `Member.botTicks`, `blastTicks`, `ringTicks`: ticks until each is ready. They are 0 at the start, and count down only for what the player carries.
- `GameState.playerWaves: { x, y, radius, owner, hit: number[] }[]`. They are kept apart from `waves`, which hurt players.
- `GameState.botShots: { from, to, owner, ageTicks }[]`, only for drawing, for a third of a second.
- `push?: { x, y, ticks }` on an enemy. While it lasts, the enemy is moved by it and not by its own code.

The place of a bot is worked out from `runTicks` and its owner's slot (40 units away, one turn in 3 seconds), so it needs no state and is the same on every screen.

**5. Where a bot looks from.** The range and the line of sight count from its owner, not from the bot, which may be above a wall. Otherwise it would shoot or not depending on where it is in its circle. 400 units is `NOTICE_RANGE`: whoever it shoots at has noticed the player anyway, so it never wakes a room by surprise.

**6. Pushing** is 15 steps of 8 units, each stopped by walls and the room's edge with the functions that move enemies today. An enemy whose next step is blocked stops there. It doesn't move or attack by itself meanwhile, and a sentry loses the strip it had marked. Ways to players are looked up from where an enemy is, so nothing has to be reset.

**7. Ring cannon.** 12 bullets made by `pushBullet`, every 120 ticks and only on a tick with `fire` held. At a player's usual distance only 1 to 4 of them hit a boss, so it is strong in crowds and modest against bosses.

**8. Crossroads.** The room keeps its size, its shop and its teleports with their names, so that other rooms' links stay right. The corridor is replaced by three cells side by side along the top edge, x 620 to 1120, each about 140 wide and 240 high inside, with its door at the bottom. The portal `T5` stays at (1330, 130), open from below. Signs: the weapon's name below each door, and the warning at the portal.

**9. Keys and buttons.** `input.laser` sends the wave. The touch button is Survival's Laser button with the label `Blast`, or `Blast 3` while it isn't ready. `{blast}` joins the controls for signs, and the starting area's list of controls gets it. Its goal sign no longer says that the keys unlock the main boss.

## Risks / Trade-offs

- **Players walk into the main boss's arena by accident and can't get out** → the sign warns them at the portal. The user chose the open portal.
- **Bosses fall too quickly with the weapons** → measured with the boss bot on Medium: no fight under 30 seconds in at least 10 tries each, as `adventure-kingdoms` asks. With no bonuses the bot adds 1.7 damage a second to the gun's 6. If a fight is too short, the numbers in `weapons.ts` change, not the bosses, and the user is told.
  Measured: the laser boss as second or third fight is the shortest. It took 29.2 to 51.8 seconds in 39 tries with the weapons (one below 30), and 30.0 seconds at the shortest without any. A ring cannon every 3 seconds didn't help (29.3 in the same try). So its numbers stayed, and the user decided to keep the laser boss as it is. In the shortest fight the bot hit with 87% of its shots, far more than the half that the spec speaks of. The others: main boss 94.6, blast boss 51.9, charging beast 40.0 seconds at the shortest.
- **A pushed enemy jumps on a slow connection** → pushing is worked out in the browser too, and tested with a round trip of 200 ms.
- **More to work out per tick** → rings look only at the enemies of their own room, at most 150.
- **A group saved by the old server has no such fields** → saved groups don't keep a running adventure; a test loads a save of today.
- **Many rings at once are hard to read** → only the player's own kind of ring is cyan, and it is gone after half a second.

## Migration Plan

The server and the page are released together, as always. Going back means releasing the version before; nothing is stored in a new form.

At the archive, the purpose of `adventure-kingdoms` has to be changed by hand: it still says that all three kingdoms unlock the main boss.

## Open Questions

None.
