# Design

## Context

See proposal.md for the reasons. What shapes the approach:

- `mapView` in `src/render/mapView.ts` turns the state into plain lists. Everything passes through its `seen`, which gives a place on the map only if it is explored.
- `itemsOnGround` in `src/adventure/items.ts` already lists what lies there: first places, what was left behind, what bosses leave, and without what a boss guards.
- `src/ui/worldMap.ts` draws the view whenever it changes, uses the sprite sheet for shops, and handles the mouse and one finger with pointer events.
- The browser has the whole state, as for everything else on the map, so the server isn't involved.

## Goals / Non-Goals

**Goals:**
- What is on the map follows from the state alone, so a taken item can't stay on it.
- Nothing unexplored gets onto the screen.

**Non-Goals:**
- Remembering what a player saw at the time. Opened doors aren't remembered that way either, and a group would wonder about items that are long gone.

## Decisions

### Items in the view
`MapView` gets `items: (Vec & { kind, names })[]`, one entry for each place where something lies, made from `itemsOnGround` through `seen` and `itemName`. The names are in the view, so the window needs no rules of the game.

### Pictures
They are the frames `itemFrame(kind)` of the sprite sheet, as on the ground and in the inventory, on a dark disc so they stand out on every floor colour. Their size follows `mark`, like shops, but never falls below 12 units, so a key can still be recognised with everything in view. They are drawn over shops and teleports, and under names and players.

*Alternative:* pictures that shrink with the map. In the overview a room is about 40 units wide, and nobody could tell them apart.

### Which item is meant
A small function outside the window, `itemAt(items, place, camera, size, reach)`, gives the nearest place with items within reach: 14 units for the mouse, 26 for a finger. It is tested without a browser. Items that lie close together overlap in the overview; zooming in separates them. What a dead player leaves lies in one spot at any zoom, so there all names are listed, one below the other, and the same name once with its number, such as "Dynamite × 2". The picture on top is a key if there is one.

### Pointing and tapping
The window keeps one place: where the mouse is while no button is held, or where a finger was lifted after moving less than 8 units since it touched. Each drawing asks `itemAt` for that place, so the name disappears by itself when the item is taken. For a finger it keeps the item's place on the map rather than on the window, so the name stays with its picture when the map is moved or zoomed.

The name is drawn on the canvas in a dark box, above the picture, or below it at the upper edge, and is pushed inwards at the sides and away from the + and − buttons (`nameBox`).

*Alternative:* HTML elements with a `title`. They appear late, don't work by touch, and would have to be moved along with the map.

### Help line
For the mouse: "Point at an item: its name", for touch: "Tap an item: its name", added to the lines that are there. If the line gets too long beside Close on a phone, the part about dragging is shortened.

## Risks / Trade-offs

- [The map tells at once when a teammate has taken or dropped something far away] → Everyone already sees a message about what is picked up, and the group shares its map.
- [Power-ups in an arena can lie closely together] → They are at least 60 units apart where there is room, and zooming in separates them.
- [Drawing more on every change of the map] → At most a few dozen pictures; the map only draws when something on it has changed.
