# Design

## Context

See proposal.md for the reasons. What shapes the approach:

- All rooms lie on one hidden map, and a player's room follows from their position (`src/adventure/world.ts`). Walking onto a teleport (`useTeleport` in `adventure.ts`) only sets `x`, `y`, `arrivedOn` and the second of safety.
- Everything else follows from who is where: `updateFights` and `updateEnemies` start a fight over when no living player is left in its room, `explore` fills the map, `bringBack` works on distance, and `panelAfter` closes the shop's window away from a shop.
- The server window and the solo console already share the rules for gifts (`src/adventure/gifts.ts`), and `server/commands.ts` finds players by name, also with `in <group>`.
- Browsers running ahead take every update from the server as it is, and draw a jump of more than 100 units at once (`MAX_GLIDE`).
- The world check guarantees that every room can be reached from the start.

## Goals / Non-Goals

**Goals:**
- A move by command is the same as one by a teleport, so that no other rule needs to know about it.
- One set of rules and answers for the server window and the console.

**Non-Goals:**
- Keeping the order of the adventure. Whoever is sent past a locked door has skipped it; that is the purpose.

## Decisions

### One arrival for teleports and commands
The last lines of `useTeleport` become `arrive(m, p, pad)`, used by both. For a teammate's place, `pad` is the teleport within `TELEPORT_LEAVE_RADIUS` of it, if there is one; otherwise the player would be taken on in the next tick. Teleports are at least 100 units apart, so there is never more than one.

### The entrance is the first way in
`src/adventure/sendTo.ts` walks over the teleports from the start room, nearest rooms first and in the order of the files, as `mapLayout` does, and keeps for each room the teleport it was first reached by. It is computed once per world. The room with the start has the start point.

*Alternative:* the first teleport in the room's file. It can be the far end of a room, behind the door or the enemies that the player should meet first.

### The same place as the teammate
Players don't block each other, and the place is surely free, since someone stands there. Reviving in Survival does the same. Searching for a free place next to them would add rules for walls and doors without a benefit.

### Where the texts come from
`sendTo.ts` has `roomList()`, `findRoom(id)` and `sendTo(state, member, target, who)`, which moves or returns the reason, like `give`. The reasons that both commands share (Survival, over, dead) move to one helper, so they stay the same.

### Reading the command
`teleport Big Ben Ana Maria` has no separator. The text is split at each space in turn: a split counts if the left part is a player and the right part a room or a player in that one's group. The split with the longest left name wins. Only if none counts, the same is tried with the last words as `in <group>`. If still nothing fits, the answer names what is wrong: no such player if no beginning of the text is one, otherwise no such room or teammate, or that the two are in different groups.

*Alternative:* a separator such as `teleport Big Ben to Ana Maria`. Clearer to read for the program, but it's easy to forget, and the short form is what was agreed.

### Nothing new for the browser
The command changes the state between two ticks, as `give` does, and the next update carries it. Inputs that the server hasn't used yet are replayed from the new place, which moves the player by a few steps there at most.

## Risks / Trade-offs

- [Someone sent past a locked door can't walk back] → The host can send them again, and solo players themselves; the README says so.
- [Sending the last player out of an arena loses the group's progress in that fight] → That is the rule for an empty arena. The server's answer says that the fight starts over.
- [A typing mistake moves the wrong player] → Names have to match completely, and the answer says who was moved where.
