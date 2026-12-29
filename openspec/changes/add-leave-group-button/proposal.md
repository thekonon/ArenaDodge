# Proposal

## Why

Right now the only way out of a group is to close or reload the page, which isn't obvious and feels like quitting the game. A member who wants to play solo or switch to another group needs a clear way back to the lobby from the group shop.

## What Changes

- **Leave group button** in the group shop, at the bottom left, with the key **L** as a shortcut. It shows only in a group's shop (never in solo, never during a run), and not while your cannon layout popup is open.
- **Leaving** works like closing the page does today: you leave the group's members at once, the others no longer wait for your ready mark, and the group keeps its bank and stays in the list.
- **Back to the lobby:** you return to the start screen with your name still filled in. From there you can play solo, create a group or join one, including the group you just left.

Out of scope:
- leaving during a run (you can still close the page; being out and watching stays as it is);
- a confirmation step (leaving loses nothing: the bank is shared and saved, and you can join again);
- returning to the lobby from a solo run;
- kicking other members, or deleting a group when its last member leaves.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `co-op-play`: "Leaving and disconnecting" now covers leaving with the button, and a new requirement defines the Leave group button and where it takes you.

## Impact

- **Client only.** The server already handles a `leave` message: it removes the member and replies `left`, and the client already returns to the lobby on `left`.
- `index.html`: styles for the button.
- `src/lobby/`: a small "leave" control shown over the group shop, and the L key, ignored while typing in a field.
- `src/main.ts`: shows the control only in the group shop with your popup closed, and sends `leave`.
- `src/render/ui.ts`: no reset hint changes; the button sits clear of the ready line and the price column.
- No new dependencies, no change to saved data or the message format.
