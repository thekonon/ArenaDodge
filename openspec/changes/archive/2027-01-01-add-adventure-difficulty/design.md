# Design

## Context

See proposal.md for the reasons. What shapes the approach:

- `isClosed` in `src/adventure/arena.ts` decides for both arenas and fight rooms whether a teleport is closed. Walking, drawing and the hint next to a teleport all use it.
- A fight that nobody is left in starts over by itself (`updateFights`), so walking out on Hard needs no new rule.
- Coins are left only by the server (`leaveCoins`); walking and teleports also run ahead in the browser, which has the whole state but the random numbers.
- The lobby already has a remembered choice between Survival and Adventure, which goes through the `create` message, `GroupSession` and the save file. The difficulty takes the same way.
- The adventure's description has the height of the map cards, 6.46em, with two lines of text in it.

## Goals / Non-Goals

**Goals:**
- One place says what each difficulty does, so that a fourth rule or other numbers are a small change.
- Survival doesn't notice any of it.

**Non-Goals:**
- Balancing. Only the three wishes are built; whether Medium's coins are enough shows in the play-test.

## Decisions

### A table of rules
`src/adventure/difficulty.ts` has `Difficulty = 'easy' | 'medium' | 'hard'` with `RULES`: `bossesHeal`, `halfCoins`, `openRooms`, and the name and the line for the lobby. The rest of the game asks the table and never compares names. `GameState` gets `difficulty`, given to `createAdventure` and kept by `startAdventure`. A survival game has `easy`, which nothing there reads.

### Each level includes the one before
Hard is Medium with open rooms. As wished, skipping makes Hard easier for those who run; the half coins are its price, since skipped enemies leave nothing either.

*Alternative:* open rooms on Easy and closed ones on Hard. The user decided against it.

### Open on Hard
- `isClosed` also asks whether the closing room is a fight room (`waves > 0`) and the rooms are open. Arenas stay as they are.
- `openClearedDoors` opens every such door outside of arenas in the first tick on Hard. They are then in `opened` like any door that was opened, so that walls, bullets, the map and the browser's copy need nothing new.

### Half coins without half coins
The cheapest enemy leaves 5. Half of an odd amount is rounded up, then down, in turn, with one flag in the state (`roundedUp`). A boss's piles of 20 become piles of 10, as many as before.

*Alternatives:* always rounding down gives 40% instead of 50% for the most common enemy, and by chance the sum would be off.

### Coins once on Hard
`paid` in the state lists the placed enemies of fight rooms that have left coins on Hard. `leaveCoins` skips them. Both notes are cleared with the coins when the adventure starts again. On Easy and Medium a fight starts over only when a player has died or the host has moved them, so nothing changes there.

*Alternative:* going on with the wave where the player left. It rewards leaving to recover, and the wave that was left could still be farmed.

### The lobby
The three buttons and the line of the selected difficulty stand in the adventure's description, which keeps its height: its two lines of text became one to make room. Key `arena-dodge.difficulty.v1` remembers the choice. As with the mode, a click gives the focus back, so Space starts the game.

### Unknown or missing
`parseDifficulty` returns Easy for everything else, for messages, the save file and the browser's storage alike, as `parseGameKind` does for the mode.

## Risks / Trade-offs

- [Hard can be finished faster than Easy by good runners] → Agreed; the line in the lobby says what Hard does, and the end screen names the difficulty next to the time.
- [On Medium players are weaker at the bosses, which still heal] → Shop prices stay. The play-test decides; the numbers are in one table.
- [Boss fights on Easy get shorter than the 30 seconds promised so far] → The promise now counts for Medium. Measured with a bot, 15 tries per boss on Medium: the shortest took 32 s (laser boss), 49 s (charging beast), 61 s (wave boss) and 124 s (main boss). On Easy, in 3 to 4 tries each, the shortest were 44, 56, 98 and 126 s.
- [A page from before the update doesn't know that Hard's rooms are open, and glides back until the server's update comes] → Reloading the page solves it, as after every update.
