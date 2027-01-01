# Design

## Context

- `gifts()` in `src/adventure/gifts.ts` lists everything that can be given: the kinds that are all alike, then the world's keys and letters. `ENOUGH` says for some kinds how many do something.
- `give` checks with `unavailable` whether the player can get anything, and appends the item's number, or calls `gainExtraLife`.
- `server/commands.ts` and the console in `src/main.ts` both look an id up with `findGift` and call `give`.

## Goals / Non-Goals

**Goals:** one short command that leaves a player with every reward; the same rules and answers in both places; new kinds of items are included without touching it.

**Non-Goals:** see "Out of scope" in the proposal.

## Decisions

**1. A word for `give`, not a new command.** Players, groups, several of one name and refusals then work as they do already. `all` is reserved like the ids of the kinds, so a key named "All" gets `all-2`.

**2. Top up, don't add.** For each gift, the player gets what is missing up to an amount:

| What | Up to |
|---|---|
| `speed`, `attack-speed` | 5, from `ENOUGH` |
| `damage` | 2, as many as shops sell (from `GOODS`) |
| lives | the 2 at the start and 1 per arena boss of the world |
| coins | 1000, more than all levels in a shop cost |
| everything else, each key and each letter | 1 |

*Instead of:* one of each per call. That gives only a tenth of the speed, and repeated calls pile up hearts.

**3. Lives are measured by the most the player can have** (`fullLives`). Lost lives are not given back: that would hide what a shop or `respawn` does.

**4. `giveAll(state, member, who)` next to `give`**, which answers with a sentence naming what was added, or that nothing is missing.

**5. The usual messages.** The screen shows the newest three, as it does when many things are picked up at once. The full list is in the command's answer.

**6. Five rows in the inventory.** Found while building: 17 kinds need a fifth row, and the scrollbar then covered the fourth column on a desktop. Five rows hold 20 kinds. More would scroll, with the scrollbar in a space of its own.

## Risks / Trade-offs

- **The inventory gets longer than ever before** → check it in a browser, also on a phone.
- **Given keys make a run easier to break** → the same is true for `give laser-key`; only the host or a solo player can do it.
