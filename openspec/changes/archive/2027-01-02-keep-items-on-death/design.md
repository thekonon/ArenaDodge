# Design

## Context

- `dropAtBody` in `items.ts` puts everything but `BUFFS` and the purse on the ground, marked `from: slot`. `giveBack` returns what still lies there when a group continues. `giveUp` (somebody is gone for good) uses the same `putDown` without the mark.
- A door opens when the member at it has the key (`updateItemsOf`), and `missingKey` gives the hint. Browsers run both ahead; every member's items are in each update.
- Keys are needed on the way: the door in the Mirror Halls (`laser-3`) is the only way to the laser boss.

## Decisions

### Only hearts are put down at death
`dropAtBody` moves just the hearts to the ground, still marked `from`, so `giveBack` keeps working unchanged. `giveUp` still leaves everything that isn't a buff, as the owner won't come back. Alternative: hearts stay with the dead and a teammate at the body uses them directly. Rejected: the request speaks of taking the heart, and it may be needed for another teammate.

### A dead teammate's key counts for doors
Doors and the hint ask whether the member or a dead teammate who is still here has the key. Alternatives: keys fall like hearts (against the request), or nothing (a survivor without a heart is stuck until they die as well). Living teammates' keys don't count, so carrying a key still matters. Once a dead player leaves, `leaveNeeded` puts their key on the ground as today.

Dynamite gets no such rule. In the sample world it only opens a side room with a buff, and a survivor can go on without it.

### No new save version
No field changes. In an adventure saved before, things that already lie at a body are still on the ground there: teammates can take them, and they return to their owner on continuing.

## Risks

- **A survivor misses the boss weapon of a dead teammate in a fight.** That is the wish; bringing them back matters more now.
- **Tests that used death to put things on the ground** need another way to do so, such as dropping, so that they still test what they are about.
