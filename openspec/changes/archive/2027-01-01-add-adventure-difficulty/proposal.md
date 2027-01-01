# Proposal

## Why

The adventure plays the same for everyone. Bosses that heal are frustrating for beginners, while experienced players have to clear rooms they have beaten many times before.

## What Changes

- The lobby offers **Easy**, **Medium** and **Hard** while Adventure is selected, each with a line that says what it does. The choice counts for Play solo and for a new group, and the browser remembers it.

| | Easy | Medium | Hard |
|---|---|---|---|
| Arena bosses regain 5 health a second | no | yes | yes |
| Coins from enemies and bosses | all | half | half |
| Fight rooms, and doors that open when a room is cleared | closed until cleared | closed until cleared | open |

- **Hard lets players skip fights**, not bosses: arenas stay closed until the boss is defeated, and doors with keys still need their key. Whoever skips fights reaches the bosses with fewer coins.
- On Hard the enemies of a fight room leave coins only once. Otherwise walking out and in again would be endless money.
- A group keeps the difficulty it was created with. The group list, the adventure's menu and its end screens show it.
- **Everyone notices a difference:** today's adventure (healing bosses and full coins) is none of the three. Easy is selected at first and is today's game without healing bosses. Saved Adventure groups become Easy.

**Out of scope:** difficulty in Survival, changing it during an adventure or for an existing group, other numbers (enemies' and bosses' health, damage, speed, lives, shop prices), rewards or rankings by difficulty, skipping boss arenas, a setting per room in Tiled, and changes to the rooms themselves.

## Capabilities

### New Capabilities
- `adventure-difficulty`: choosing Easy, Medium or Hard for an adventure, what a group does with it, what Hard opens, and where players see it.

### Modified Capabilities

- `adventure-bosses`: an arena's boss regains health only on Medium and Hard.
- `adventure-shop`: enemies and bosses leave half the coins on Medium and Hard, and on Hard those of a fight room only once.
- `adventure-fights`: the teleports of a fight room, and a cleared door in it, are open on Hard.
- `adventure-enemies`: doors that open when a room is cleared are open on Hard.
- `adventure-kingdoms`: what is promised about fight rooms on the way, coins before the shop and the length of boss fights, by difficulty.
- `multiplayer-lobby`: groups are saved with their difficulty, and the group list shows it.

## Impact

- **Rules:** a new file `src/adventure/difficulty.ts`; `arena.ts`, `enemies.ts`, `shop.ts` and `adventure.ts` ask it. The game's state gets the difficulty and two small notes about coins.
- **Lobby and screens:** `src/lobby/`, `src/ui/adventureMenu.ts`, `src/render/ui.ts`, `src/main.ts`, `index.html`.
- **Server:** the message that creates a group and the save file get a field. Without it, as from an older page or file, it is Easy.
- **Text:** `world/README.md`.
- No new dependencies.
