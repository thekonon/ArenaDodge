# Design

## Context

- `drawPads` in `render.ts` draws teleports in blue, portals as a violet ring with a turning star (grey and still while closed), and teleports of an unfinished fight red with a cross.
- `state.beaten` holds the numbers of the rooms whose fight is won, arenas included. Browsers in a group have it, as `isClosed` needs it.
- Arenas are the rooms with a kingdom boss or great boss (`isSpecialKind`). They are found through `world.enemies`.

## Decisions

### Worked out from the rooms, not written into them
A way leads to a boss if the teleport it goes to is in a room with an arena boss that isn't in `state.beaten`. Which teleport leads to which arena never changes, so it is worked out once per world. New arenas get the mark by themselves. Alternative: a property in the room files. Rejected: it can be forgotten, and changed files end saved adventures.

### Orange, and the sign in the middle
Red already means closed, violet means portal, blue a usual teleport, green the exit. The sign takes the place of the star or the inner rings, so it covers nothing else: above the pad it would lie under the hearts for the portals at the top of the yard. Portals keep their bigger, thicker ring.

The colour isn't the only sign, so players who can't tell orange from others still see the triangle.

### Closed ones
A closed portal to a boss is dim orange and still, with a faint sign. In a fight room, a teleport to the arena stays red and barred until the waves are won: that it is closed matters more then.

### Map
`mapView` marks these teleports with `boss`, and the map draws an orange ring with "!" in place of "?".

## Risks

- **Orange on the volcano's floor** could stand out less. Checked with a picture from Caldera.
