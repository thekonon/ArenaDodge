# Design

## Context

- `continueAdventure` keeps everything players have. It needs a pad from `checkpointOf`: the last of `reached` rooms and arenas with a defeated boss. Without one, or with no `continues` left, `canContinue` is false, and a press on the lost screen runs `startAdventure`, which calls `resetItems`.
- `entrances(world)` in `sendTo.ts` has the teleport on which players first arrive in each room on foot, portals not counted. In the game's arenas its `to` is the pad in the room before.
- While nobody is in a room, its boss gets full health and called enemies are gone, so continuing needs nothing more there.
- `isDroppable` and the `group` check in `drop` decide what can be dropped. Worn gear and the weapon in hand are in `m.items` as well.
- Found gear brings its lives when it is picked up (`wearNew`), but not when it is put on in the bag (`putOn`).

## Goals / Non-Goals

**Goals:** nobody loses their inventory by dying, and a lost boss fight can be tried again within seconds.

**Non-Goals:** see "Out of scope" in the proposal.

## Decisions

**1. `facing: number | null` in the state:** the arena with a living boss that a living player arrived in last. `reachCheckpoints` sets it, and clears it when a checkpoint is new or that boss is defeated. `checkpointOf` answers with the pad before `facing`, else the last checkpoint, else the start point (no pad).
*Instead of:* putting arenas into `reached`. An arena in that list already means the checkpoint after its boss.

**2. For every arena boss, not only the first.** Otherwise the first boss would be the one that is easiest to try again. The Throne Room's fights therefore begin again in the Workshop next to its way out instead of at its way in.

**3. The pad comes from `entrances`,** not from how the player came. So a portal or a command leads to the same place, and nobody stands in the yard far from the boss. An arena that can't be reached on foot counts as having no room before it: the last checkpoint is used.

**4. Players stand on the pad with `arrivedOn` set,** as after every teleport, so they aren't taken into the arena before they have stepped off.

**5. No limit at all.** `DifficultyRules.continues` and `continuesLeft` go. `state.continues` stays as a counter, because notices use it to tell that players were moved.

**6. Dropping:** `isDroppable` refuses only materials, and the group check stays for coins alone. `drop` first takes worn gear off, or for a held weapon takes the upgrades out and holds the first one. Crafted kinds join `SINGLES`, class armour needs its class in `pickUp`, and `craftState` says "made" for everything in `m.crafted`.

**7. Lives of dropped gear:** a new `Member.shed`, the kinds of gear that the member has dropped. Picking one of these up puts it on without its lives being filled. Without this, dropping and taking armour would heal for free, also with simple gear that still lies at its first place.

**8. At most one dropped piece** of things that stay at their first place. Otherwise taking and dropping a letter again and again would fill the state and every update. Nobody loses anything, as the original is still there. Given weapons and gear have no first place, so these are left alone.

**9. Saves:** `SAVE_VERSION` becomes 6. Version 5 is still accepted when the rooms are the same, with `facing: null` and `shed: []` filled in.

## Risks / Trade-offs

- **Power-ups can be collected by dying:** each new fight leaves power-ups for damage again, 6 on Medium and 3 on Hard, and now there is no limit to tries. Easy has always been like that. Each of them has to be earned in a fight, and it helps those who are stuck → accepted, and told to the user.
- **Medium and Hard get easier,** as dying costs only the fight → the user's choice; their bosses are as strong as before.
- **On Hard a fight room can be skipped,** so the one before the arena may not be won. Its fight then begins with wave 1 while players stand there → its teleports are open on Hard, so they can step off and on.
- **Sent by command past an unwon fight room on Medium,** players continue in that fight and have to win it → it can be won like any other.
- **An important item is dropped and forgotten,** such as a key → it stays where it is and on the map.
- **"Start over" is the only way to lose everything,** and is one press of R → as today; the button and key are named on the screen.

## Found while building

`frostKing.ts` needed `FROST_RADIUS` from `frostEnemies.ts` while it loads, and both are in a circle of imports. That only worked as long as another file was loaded first. Without the limit `main.ts` loaded them in a different order, and the page stayed empty, while all tests passed. The constant is now in `iceWalls.ts`, which is outside the circle. No other file depends on the order.
