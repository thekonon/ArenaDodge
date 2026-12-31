# Design

## Context

See proposal.md for why. What shapes the approach:

- `stepAdventure` runs on the server and in solo. A browser in a group runs ahead with `adventureTick` and `starts = false`; everything that only the server decides happens outside of it.
- Arenas already close teleports: `Teleport.arena` holds the room's number, and only the server writes `state.beaten`.
- Bosses already call enemies from the world's list: `state.coming` shows their marks for 1 second, then `appear` places them.
- Power-ups have fixed numbers from 1000 up (`carried.ts`), so a player can carry the same one several times.
- The menu and inventory are panels of the browser. While one is open, solo doesn't step, and a group gets an empty input.
- Limits: 150 enemies in the world's files, a tick under 5 ms on average, updates of up to 24 KB measured with a full arena.

## Goals / Non-Goals

**Goals:**
- Fight rooms reuse what arenas and called enemies have, with their own rules in one new file, `src/adventure/fights.ts`.
- One new file for coins and buying, `src/adventure/shop.ts`, used unchanged by the server, the browser running ahead and solo.

**Non-Goals:**
- Sharing code with Survival's shop. That one works on a wallet with upgrades, this one on items carried in an adventure.
- Settings for prices or goods.

## Decisions

### 1. A room is a fight room because of its enemies
The property `wave` on an enemy makes the room one, as a special boss makes an arena. `World` keeps the numbers of a room's waves, and wave enemies aren't placed at the start. Enemies of waves are ordinary entries in the world's list, so their hits, place and smooth drawing work as they are.

*Alternative:* a map property such as `fight = true` with waves made up at random. The designer could not choose where enemies come from or how hard it is.

### 2. Closing works as in arenas
`Teleport.arena` is renamed to `closedBy`: the room that has to be won first, whether by its boss or its waves. `state.beaten` holds the won rooms of both kinds. So nobody is taken out and put back on a slow connection, for the same reason as today.

### 3. The course of a fight
`state.fights` holds `{ room, wave }` for each fight under way. Once per tick, only on the server, `updateFights`:
- begins a fight in a fight room that isn't won and has a living player: wave 1 goes into `state.coming`
- puts in the next wave when none of the room's enemies are alive or marked
- adds the room to `beaten` after the last one
- removes the fight, its enemies and marks when no living player is there

Chasers in rooms only know ways of up to 1500 units, which bounds the work in huge rooms. In a fight room far ones would stand still for ever, so the limit there is 4000: enough for 3 × 3 screens. The largest possible room then takes about 22 ms for a new path field instead of 11.

`enemiesLeft` adds waves that haven't come yet, so a door for a cleared room can't open between two waves.

### 4. Coins
`state.coins` is a list of piles (`x`, `y`, `value`), and `Member.purse` holds a player's coins. It isn't called `coins`, because Survival's wallet is.

`updateRoomBullets` is the only place where bullets defeat enemies. The server compares the enemies before and after it, and leaves a pile for each that is gone, worth its hits in the world's list. That leaves out touches and enemies that go with their boss without a special case. Enemies a boss brought have numbers from 1000 up and are skipped: they come without end, so they would be endless money.

A boss leaves 5 (plain) or 10 (special) piles of 20 within 150 units, each on a place that a player could walk to straight from where the boss stood.

Taking a pile is part of the player's own tick, as with items, so it shows at once and is corrected if a teammate was first.

### 5. Buying
`buyFrom(state, input, member)` checks everything itself: alive, within 60 units of a shop, not sold out, of use, and enough coins. `Member.bought` counts the levels bought of each kind.

- **Group:** clicks and keys 1 to 4 become `buy1` to `buy4`, which the protocol already has. They pass through while the shop is open, although the rest of the input is empty. The browser buys at once and the server again. While the window is closed the browser leaves these keys out of its input, because 1 to 3 use items then.
- **Solo:** the game stands still, so the page calls `buyFrom` directly.

What is bought are the fixed numbers for `attack-speed`, `speed` and `damage`. Hearts get such a number too, but never appear as an arena's power-up. `without` removes every entry with a number, which would use up all bought hearts at once: it has to remove one.

### 6. The shop window
A third panel next to menu and inventory, built like the inventory and with its icons. Four rows with name, what it does, level, price, and why it can't be bought. E is free on the keyboard. On touch a Shop button appears under Bag while a shop is near.

### 7. Heavy rounds
An item kind `heavy-rounds` that adds 3 in `extraDamage`. Bullets already fly on with the damage they have left, so nothing else in shooting changes. `pickUp` leaves them for others if the player has them.

They don't add up, unlike damage: two arenas leave one each, so in a group of two both can have them.

### 8. The new world

```
  hall (start) ----> GUARD ROOM ----> cellar ----> BARRACKS ----> crossroads --> observatory (laser)
     |               2 waves          shop 1       3 waves        shop 2     \-> foundry (wave)
     |                                  |
     +--> garden, lower part            +-- Storm key --> GATEHOUSE --> garden, upper part --> exit
          dynamite, Cellar key                            3 waves       Sun key
```

- Capitals are the fight rooms. All ways lead back as well, once a fight is won.
- The hall's teleport to the cellar leads to the guard room instead, and those to the arenas move to the crossroads.
- The dynamite and Cellar key stay in the lower garden, so players go there before they get through the cellar.
- The barracks are behind the cellar's locked door; the way to the gatehouse is behind the door that needs the Storm key.
- The observatory leaves the Sun key, piercing and heavy rounds. The foundry leaves the Storm key, the shield and heavy rounds.
- 113 placed enemies: hall 9, lower garden 9, guard room 14, cellar 10, barracks 28, gatehouse 28, arenas 14, and the garden's boss. At most about 50 of them are alive outside fight rooms, so an arena can still bring many.
- The doors around the exit opened when the whole garden was cleared. With 9 enemies in its lower part, one left behind there would mean walking back through the whole world. They now need a key that the garden's boss leaves. The door for a cleared room is in the hall, in front of a turret and an attack speed buff.
- The letters are rewritten to fit the new way.

### 9. What players can afford
All levels together cost 540. By the values above, the enemies before the first shop leave 250 coins, and those before the second one 585 in total. A solo player who takes nearly all of them can buy everything before the first boss. Whoever lets enemies touch them gets less. A test adds up the coins in the sample world, so a later change of the rooms can't make it impossible.

### 10. How long the boss fights take
Calculated as for the arenas (solo, 200 random fights each, only shots at the boss, median):

| Shots that hit | Today | First boss, all levels bought | Second boss, with heavy rounds and power-ups kept |
|---|---|---|---|
| 30% | 4:33 | 1:38 | 0:21 |
| 50% | 2:34 | 0:53 | 0:14 |
| 80% | 1:32 | 0:32 | 0:09 |

Buying should make the first boss fair for weak aim: at 30%, the bot hasn't beaten the foundry so far. It does now: 1 win in 4:18 with 33%. Measured with a bot that plays the way from the start with 2 lives, buys all levels and takes the power-ups (11 runs; it dodges better than most people). It defeated both in 10 of them, and lost once to the wave boss as the first one:

| | Shots that hit | Length |
|---|---|---|
| Laser boss first | 48 to 81% | 0:34 to 1:11 |
| Wave boss first | 33 to 66% | 1:32 to 4:18 |
| Second boss, either one | 31 to 88% | 0:09 to 0:52 |

It reached the arenas in all of these and in 21 more without the bosses, 11 of them reacting only every 0.4 seconds, and lost at most one life on the way. (3 further tries were stopped by a fault in the bot, which got lost between two rooms.) So no wave was made smaller.

The second boss becomes very short. With 3000 health it would take 0:47, 0:29 and 0:19. Both keep the 1000 that was asked for, and a bot measures the real length; changing it is one number in a room file.

## Risks / Trade-offs

- **The second boss is over in seconds.** → See decision 10. Reported with measured numbers before the play-test, for the user to decide.
- **In a group, coins are divided, and one player can take most.** → Follows from the choice "first one there". Larger groups can buy less per person, but shoot more. Hearts can be bought by anyone.
- **A solo player has only 2 lives for the longer way**, with two fights before the first boss. → Waves are mostly red chasers. A bot plays the way to the arenas; if it wins less than half of its tries with average aim, waves get smaller before the play-test.
- **Fight rooms can be repeated for coins** when a whole group in it dies and is brought back. → Accepted: levels are limited, and it costs hearts.
- **Many piles make updates bigger.** → Measured with 100 piles in a full arena, next to today's 24 KB.
- **A fight can't be won if an enemy gets stuck.** → The check makes sure that every place can be reached, and a test plays all waves of the sample world.
