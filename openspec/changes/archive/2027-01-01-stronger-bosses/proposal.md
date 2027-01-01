# Proposal

## Why

Medium and Hard differ from Easy mostly in coins and healing. The bosses themselves are slow and attack just as rarely on all three, so a player who knows their attacks has little to fear, and the main boss falls in about two minutes. On Medium and Hard, bosses should be the hard part.

## What Changes

All of this applies to the four arena bosses on Medium and Hard. Easy stays exactly as it is.

| | Easy (as today) | Medium | Hard |
|---|---|---|---|
| Walking speed of a boss (a player has 240) | 45 | 70 | 95 |
| Lasers, and how often | 3, every 4 s | 5, every 3 s | 5, every 2.25 s |
| Rings of a blast wave, and how often | 1, every 5 s | 2, every 4 s | 2, every 3.25 s |
| Charges in a row, and their speed | 1, at 700 | 2, at 850 | 3, at 1000 |
| Pause after being stunned | 2 s | 1.25 s | 0.75 s |
| Main boss: pause between attacks | 2 s | 1.25 s | 0.75 s |
| Main boss: health | 20,000 | 30,000 | 30,000 |
| New enemies at once at half health | as the room says | 20 more, main boss 30 | 30 more, main boss 40 |
| Power-ups in a fight | about 10 | 6 | 3 |

- Every attack is still marked for 1 second, and rings are as fast as today, so everything can be dodged.
- From half its health on, the main boss attacks with two things at once: it fires lasers while it sends out blast waves, and again while it is stunned.
- The crowd at half health has chasers, runners, shooters, bombers and sentries that take 1 hit each. It comes once per fight, on top of the 10 enemies every 10 seconds and those that a room's designer placed.
- The power-ups are spread over the fight, one for each sixth or third of the health. What is missing when the boss falls appears then. Keys and the fixed rewards after a fight stay as they are.
- Bosses and other enemies of an arena walk to a player in any corner of it. So far they stand still when the way is longer than 1500 units, so someone could hide from a whole crowd while the boss heals.
- The lobby's line about each difficulty says that bosses are stronger.

**Fights get longer.** With fewer power-ups, players also do less damage in later fights. Measured with a bot that plays alone, the main boss takes about 6 minutes on Medium and 10 on Hard, where it is about 2 today. With 40,000 health on Hard it would have been 14, so it has 30,000 there too. All numbers are in one table.

**Out of scope:** Easy; the plain boss in the Grasslands, and other enemies; the health of the three kingdom bosses and how it grows; healing (5 health a second); shorter warnings; the speed of rings; the 10 enemies every 10 seconds; coins, prices and lives; new attacks; the bosses of Survival; choosing these numbers in a room file.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adventure-bosses`: attacks, speed, crowd, power-ups and health of arena bosses by difficulty.
- `adventure-enemies`: how far enemies walk in an arena.
- `adventure-difficulty`: what the three difficulties change.

## Impact

- Rules: `src/adventure/difficulty.ts` (the table), `laserBoss.ts`, `waveBoss.ts`, `chargeBoss.ts`, `mainBoss.ts`, `arena.ts`, `enemies.ts`, `lives.ts`, `src/game/types.ts`, `src/game/walls.ts`.
- Screen: `src/render/render.ts` draws more strips and lasers of a second attack.
- Server: `server/updates.ts` sends an update at once when any attack begins. Page and server have to be released together, as always.
- Guide: `world/README.md`. No room file changes.
