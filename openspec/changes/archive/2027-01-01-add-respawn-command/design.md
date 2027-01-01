# Design

## Context

- A dead member has `inRun` and `out` set, and keeps their place, buffs and powers. `leaveItems` has put everything else on the ground there. `fullLives` is the most lives they had, and death doesn't change it.
- `bringBack` (hearts in groups) and `standUpAgain` (hearts alone) in `src/adventure/lives.ts` each reset `out`, `outTick`, `lives` and `invulnerableTicks`.
- A lost adventure has the phase `lost`. Nothing in it moves any more, and nothing is cleared until `startAdventure`. So the whole state is still there.
- Empty arenas heal their boss in `updateEnemies`, at the start of a tick, which a lost adventure no longer has. Fight rooms are emptied in `updateFights`, which today still runs in the tick of the last death, before `loseIfNobodyAlive`.
- `server/commands.ts` finds players by name, also with `in <group>`, and the solo console shares its rules with `give` and `teleport`.

## Goals / Non-Goals

**Goals:** one set of rules and answers for the server window and the console; a rescued adventure that can't be told from one that was never lost.

**Non-Goals:** see "Out of scope" in the proposal.

## Decisions

**1. One function that revives.** `revive(m, lives)` in `lives.ts` resets the four fields, and both kinds of hearts and the command use it. What a heart does stays the same.

**2. `src/adventure/respawn.ts`** has `respawn(state, member, who)`, which brings back or returns the reason, like `give` and `sendTo`. It can't use their shared `unavailable`, which refuses exactly those who are dead and adventures that are over. If the phase is `lost`, it becomes `playing` again and `shopTicks` goes back to 0.

**3. Losing comes before the fights.** In `stepAdventure`, `loseIfNobodyAlive` moves up to right after `bringBack`. The waves of a fight room then stay as they were, which is also what `adventure-fights` already says: a fight starts over only when someone in the adventure is still alive. Doors that would have opened in that very tick open in the first tick after a rescue, or not at all.
*Instead of:* remembering the fight and putting it back. More state for the same result.

**4. In place, without looking for a better one.** Two seconds of safety are the same as after any lost life. Whoever dies again can be respawned again, or sent elsewhere with `teleport` right afterwards.
*Instead of:* the room's entrance. Their things would lie among the enemies.

**5. Several of the same name.** `give` takes the first in the list. Here the first dead one is taken, since the others can't be meant; if none is dead, the first one's reason is the answer.

**6. Nothing new for the browser.** The command changes the state between two ticks, and the next update carries it. A browser running ahead starts again from a phase that isn't `playing` in the same way as when a group starts the adventure again.

## Risks / Trade-offs

- **Someone presses Space before the host has typed the command** → the adventure is then new, and the old one is gone. The command says that the player is alive. The README says to tell the others to wait.
- **Respawned into the middle of enemies** → 2 seconds to walk away, and the command can be repeated.
- **Losing earlier in the tick changes what happens in it** → only for a tick in which nobody is alive. All tests about losing, fights and the exit have to pass unchanged.
