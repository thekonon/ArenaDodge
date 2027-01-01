# Design

## Context

See proposal.md for why. What shapes the approach:

- Doors are gates in `world.gates`, and the open ones are numbers in `state.opened`. `wallsWith` and `roomWallsWith` build the wall lists; ways that enemies have found belong to a list object. The Frost King's ice walls are added to such a list by `withIceWalls`, in one object for as long as they don't change.
- All enemies of the world are in the state from the start and in every update: 140 are waiting now, and the limit is 150. The same number limits what bosses bring. The largest update measured is 31.1 KB (four players at the Frost King on Hard), and 32 KB is our limit.
- Checkpoints are derived from `state.beaten`, the arenas and fight rooms that are won, in order.
- A browser in a group runs its own player ahead with the same rules (`adventureTick`), and takes the rest from the server.
- Shops have a place, a window, E, and keys 1 to 5; the input already knows `buy6`.

## Goals / Non-Goals

**Goals:**
- Every puzzle works for one player, and for four who get in each other's way, and can never be broken for good.
- The check finds rooms that can't be solved before anyone plays them.
- Updates stay under 32 KB with 200 more enemies in the world.

**Non-Goals:**
- A general language for puzzles. Four kinds, one rule: all parts of a name done opens its doors.

## Decisions

### 1. Waiting enemies are sent as one digit each
Enemies in rooms without living players stand at their places with the hits they have left, and nothing else about them matters. `toSnapshot` leaves them out of `enemies` and `shooters` and sends per room a string with one digit per enemy, in the order of the file (0: defeated). The browser puts them back from its own world when it receives an update, so that a player who teleports ahead of the server sees the room complete at once. Brought and broken ones, and bosses, are sent as before.

*Alternative:* placing a room's enemies only when someone enters for the first time. Rooms that were entered and left would still add up.

The limits of 150 and 200 for what bosses bring then count rooms with players only. With 220 waiting elsewhere they would otherwise never bring any. Early arenas may bring more than now, so their fights are measured again.

### 2. Puzzles
`state.puzzles` holds what changes: the lit plates per puzzle (a number: how many), the tick each target was hit, flipped levers and who stands on them, and the places of moved blocks. Solved puzzles are not kept there: their doors are in `state.opened`, as for keys. A puzzle door is a gate that `opens` by `'puzzle'`.

A puzzle that mixes kinds is solved when all its parts are done at the same tick; blocks on spots stay, so they are naturally first.

All of it is worked out in `adventureTick`, so it happens at once on the screen of the player who does it. Plates and levers need "walked onto": the player was outside in the tick before.

### 3. Gates of levers
Open or closed is worked out from the gate's first position and how many of its levers are flipped. A closing gate waits while anyone is in it; only the server decides that for others, as it knows where everyone is.

### 4. Blocks
They join the wall list as ice walls do (`withIceWalls` becomes one function for everything that comes and goes). A block counts at its new square from the moment it starts to move, and is only drawn in between. So nobody can be caught in a half-moved one, and the list changes once per push. What decides is whether the player walks against a side of it with the middle of their body within its width.

*Alternative:* pulling as well. Then nothing would get stuck, but it needs a key, and a phone has no room for another button.

### 5. Checking
- **Levers:** a room with n levers has 2^n settings, at most 6 levers. For each setting the free areas are known; flipping leads from one to another. From every pair that a player can be in, also by a teammate's doing, a teleport must be reachable.
- **Blocks:** a search over the blocks' squares and the player's area, like a solver for Sokoban, up to 200 000 positions. Puzzles of up to 3 blocks in a closed yard stay far below that.
- **Targets:** a straight line of free sight from any reachable place, at most as long as a bullet flies.

### 6. Materials and crafting
`state.stock` counts what the group has found. `m.crafted` lists what a player has made. What they have left is the stock minus the recipes of what they made, so joining later, dying and leaving need no rules of their own. Given items are marked as given, so that they cost nothing.

Crafted items are numbers at the end of `NUMBERED` in `carried.ts`, and count as buffs. Their effects go where the others are: `extraDamage`, `walkFactor` (outside of the limit of 5), `updateShields`, `gainExtraLife`, `SNOW_FACTOR`. The Power core uses `m.shotsFired`, which server and browser already count alike.

### 7. Checkpoints
One list, `state.reached`, holds the rooms of the checkpoints in the order they were reached, up to the last one reached by arriving. Arriving also adds the arenas won before it, so arenas that aren't in the list were won later and count after it. "The last one counts" therefore needs no second field. `arenasBeaten` stays for everything else.

### 8. The rooms
All 2880 × 1920, theme `fort`.

| | Title | Kind | Enemies | Vaults |
|---|---|---|---|---|
| `fort-1` | Fallen Gate | explore | about 24 | plates (3), hint on a sign |
| `fort-2` | Archery Court | fight, 3 waves | about 36 | targets (3 in 5 s) |
| `fort-3` | Block Yard | explore | about 28 | blocks (1), plates (5), hint in a letter; a heart |
| `fort-4` | Lever Works | explore, checkpoint | about 28 | levers (3) |
| `fort-5` | Great Hall | fight, 4 waves | about 44 | targets (4 in 6 s), two of them only by going round |
| `fort-6` | Inner Vaults | explore | about 32 | levers (4); blocks (2) and targets (2); a heart |
| `workshop` | Workshop | safe, 960 × 640, checkpoint | none | craftsman, shop |

Puzzles lie aside from the shortest way, and vaults have gaps or puzzle doors through which their loot can be seen. That is about 190 enemies: 530 in the world, 250 of them waiting.

### 9. Balance
Nothing of the great bosses is changed. If the bot needs less than 30 seconds for one with all six items, the crafted damage is lowered, in the code and the specs together.

## Risks / Trade-offs

- [Blocks and gates change the walls in the middle of a fight, and ways are found again each time] → Once per push, in one room. A task measures it with 60 enemies.
- [A block pushed by two players, or by one with a slow connection] → The server decides, and a push takes 0.2 seconds, so a difference is at most one square.
- [Players trap a teammate behind a gate] → The check guarantees a way out from everywhere, in every setting.
- [The adventure gets long: about 16 minutes for the bot on Easy now] → Two checkpoints, puzzles that nobody has to solve, and a measurement that is told to the user.
- [All six items make the rest too easy] → Decided by the user; the bot shows by how much, and the values can be changed.
- [Much at once] → The order of the tasks: first limits and updates, then one puzzle after the other, each playable in a test room, then crafting, then the world.
