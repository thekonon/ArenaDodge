# Design

## Context

See proposal.md for the reasons. What shapes the approach:

- All rooms lie side by side on one hidden map with 200 units between them (`src/adventure/world.ts`). That arrangement says nothing about how they are connected, and positions in the world never change during a game.
- Everyone sees 960 × 640 units around their character, kept inside the room (`cameraOf`), whatever their device. So the rules can tell what a player sees without asking the browser.
- The server sends a group's whole state 20 times a second; browsers run ahead with `adventureTick` and are replaced by each update.
- Panels of an adventure (menu, inventory, shop) belong to the browser: `panelAfter` decides which is open. M already arrives in the input as `mapMenu`, which only Survival's shop uses.
- Items are numbers. Below 1000 they are places in the world's list; from 1000 on there is one number per kind for power-ups and hearts (`src/adventure/carried.ts`).
- The server window already takes a command (`server/commands.ts`), but it is only given the accounts.

## Goals / Non-Goals

**Goals:**
- Exploring is a rule of the game: tested without a browser, the same for everyone in a group.
- Updates stay small, also in the largest world.
- A gifted item is an item like any other, with no special cases in the rules that use it.

**Non-Goals:**
- Hiding unexplored rooms from someone who reads the page's code: the browser has the whole world, as before.
- A layout by hand. The designer can't place rooms on the map; that can come later if the automatic one isn't good enough.

## Decisions

### Exploring in cells of 160 units
Each room is divided into cells of 160 × 160 units from its top-left corner; the last ones may be cut off by the edge. A cell is explored when its centre (the centre of the part inside the room) is in a living player's view. That is where "to within 80 units" in the spec comes from. `src/adventure/explored.ts` marks cells at the end of `adventureTick` for every living player, so a browser running ahead fills its map at once and the server's update confirms it.

A room of 2 × 2 screens has 96 cells, the sample world about 1,650. Cells of 80 would look finer, but need four times the space in every update.

*Alternative:* remember the exact areas seen as rectangles. Exact, but the list grows without limit while walking.

### One string per room in the state
`GameState.explored` is a list with one string per room: `''` for a room nobody has entered, otherwise one hexadecimal digit per 4 cells. The sample world needs about 420 characters when all is explored. Strings are replaced and not changed, so copies of the state can share them, and nothing is made anew in a tick that explores nothing. It is reset where items are (`startAdventure`), is empty in Survival, and is not saved.

*Alternative:* send it only when it changes. It would save little, and break the simple rule that every update is the whole state.

### Rooms placed by how far they are from the start
`src/adventure/mapLayout.ts` computes the places once per world: a room's column is the number of teleports from the start room, and rows come from the tree of first ways there, with every room next to the one it was reached from. Columns are as wide as their widest room and rows as high as their highest, so rooms never overlap. The sample world gives 7 columns and 5 rows. The places come from the whole world, so nothing moves while exploring.

A gap in the map may let a player guess that something is there. Moving rooms around with every discovery would be worse.

*Alternative:* the hidden map as it is (one long row, says nothing), or places in the room files (work for the designer, and mistakes to check).

### Drawing on a canvas in a window of its own
`src/ui/worldMap.ts` builds a window like the inventory's, with one canvas, + and − buttons and Close. What to draw is worked out separately as plain lists (`mapView(state, me)`: floor pieces, walls cut to explored cells, marks, names, lines), so the tests can check that nothing unexplored gets out. Everything passes through the explored cells there, not in the drawing. Text is always set as plain text on the canvas, since room and player names are other people's words.

It is redrawn only when something on it changes. Names and marks keep their size on screen at every zoom. At its smallest, the map shows everything explored, but it can always be zoomed out as far as it is when it opens: a single small room would otherwise fill the window. Zoom and position are kept in the window and start anew at each opening. Wheel and drags on the map don't reach the game.

### M, the button and the panel
`Panel` gets the value `'map'`; `panelAfter` treats it like the inventory. The key comes from `input.mapMenu`, which is switched off for the rules in an adventure. A touch button Map stands next to Bag. A player who is dead can open the map with the key and the button, because they have nothing else to do while waiting.

### Gifts use numbers from 1000 on
`carried.ts` gets numbers for the kinds that so far exist only in rooms: `piercing`, `heavy-rounds`, `dynamite` and `turret`, added after the existing ones so those keep theirs. A gifted dynamite must not have the number of one in the world: after an explosion that one would lie at its first place again although someone still carries it. Gifted dynamite is simply used up, which the existing code already does for a number that isn't in the world.

Keys and letters do use their number in the world, since that is where their name and text are. Carrying a key twice does no harm: doors ask for its name, and dropping or losing one removes one.

### One set of rules for both consoles
`src/adventure/gifts.ts` has the ids (`giftList(world)`), the text of the list, and `give(state, member, id)`, which returns what to print. The server finds the player by name and group and calls it; the browser calls it with its only player. A gift is applied between two ticks. An extra life raises `lives`, everything else goes to the end of `items`, so the usual message appears by itself.

Ids come from names: lower case, everything but letters and digits becomes `-`. Letters of any language stay. The ids of kinds are given out first, so a key called "Turret" can't take one away.

*Alternative:* numbers as ids. They would change whenever a room is edited.

### The server's window
`runCommand` gets the groups as well as the accounts. `RunningServer` offers them as a small list of names, games and states, so that commands can be tested without sockets. The name of a player may contain spaces and even " in ", so the whole rest is tried as a name first, and only then split into player and group.

### The browser's console
`src/main.ts` sets `window.adventure = { items, give }`. The functions look at the current mode at each call and answer with a sentence in a group, in Survival and on the start screen. A solo player could already change anything in their own browser, so this gives nothing away; solo adventures save nothing and count for no score. In a group the server's state is the only one that counts, and no new message exists.

## Risks / Trade-offs

- [Updates grow by up to 420 bytes, 8 KB a second for each player] → Measured with the sample world and a full arena; tests keep the limit.
- [Marking cells costs time in every tick] → At most 35 cells per player, and strings only change when a new one is seen. A tick stays below the 5 ms the tests ask for.
- [Lines between far rooms cross others, such as those from the arenas back to the crossroads] → Drawn thin and below the rooms. Checked by eye with the whole world explored.
- [Names overlap when zoomed out] → A name that would cover another one is left out; it comes back when zooming in.
- [A gift can skip parts of the adventure, such as the keys of the kingdoms] → Intended: only the host can do it, or a solo player for themselves.
- [A new page with an old server gets no `explored`] → The map is empty then, and nothing fails. The host restarts the server after an update, as always.
