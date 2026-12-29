# Design

## Context

- **What the server already does:** handles `{t:'leave'}` by removing the member (`GroupSession.removeMember`) and replying `{t:'left'}`.
- **What the client already does:** `main.ts` goes back to the lobby on `left` (`backToLobby`). The lobby shows whenever the client is not in a group and the solo game is still on its start screen. That's always the case after group play, because joining is only possible from the lobby.
- **What's missing:** a way to send `leave`.
- **Why the button can't go on a canvas:** the shop is drawn on the `#ui` canvas, which has `pointer-events: none` so the mouse reaches the game canvas. A button there can't receive clicks.

## Goals / Non-Goals

**Goals:**
- A clickable button, plus a key, that leaves the group from its shop.
- It shows exactly when allowed: group mode, phase `shop`, your popup closed.

**Non-Goals:**
- No server or protocol change.
- No change to the game rules.

## Decisions

1. **A DOM button over the stage, like the lobby.** It's a `<button id="leave-group">` in `#stage`, absolutely placed at the bottom left. The top-left is about 20 units in and 590 down in arena units (below the ready line at 540, and clear of the centred prompt and the price column). It uses the same `1em = 16 arena units` sizing as the lobby, set from the canvas size.
   - It's created by a small `createLeaveButton(stage, canvas, onLeave)` in `src/lobby/leaveButton.ts`, with `setVisible(boolean)`.
   - Rejected: drawing it on the UI canvas and hit-testing the mouse in the game, because the game canvas's clicks drive the cannon popup.
2. **The L key in the same module.** A `keydown` listener for `KeyL` (not repeated) calls `onLeave` only while the button is visible, and is ignored when `isTypingTarget(e.target)`. It isn't added to `InputState`, because it never reaches the game or the server as game input.
3. **When it's visible:** `main.ts` decides each tick: `mode.kind === 'group' && mode.view?.phase === 'shop' && !viewer(view, you)?.layoutOpen`.
   - After a click, the button hides at once, and the mode becomes `joining`-like (`leaving`), so a double click sends one `leave`.
   - The lobby appears when `left` arrives.
   - If the reply never comes because the connection dropped, the existing "lost connection" path returns to the lobby anyway.
4. **Focus:** clicking the button blurs it, so Space afterwards (in the lobby) behaves like the start screen's Space. This follows the lobby's own rule of blurring when it hides.

## Risks / Trade-offs

- **Leaving can't be undone:** a stray click on Leave group takes you out. → Joining again is one click and loses nothing, which is why there's no confirmation step (as stated in the proposal).
- **The button overlaps the shop art at small window sizes.** → It scales with the arena like the lobby, so it keeps its arena position at any size.
