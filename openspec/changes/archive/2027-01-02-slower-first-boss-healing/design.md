# Design

## Context

- `stayAwake(boss, heals)` in `src/adventure/arena.ts` gives an awake arena boss 1 health every 12 ticks, which is 5 a second, if the difficulty's `bossesHeal` is set. `updateRoom` in `enemies.ts` calls it every tick, on the server and in browsers running ahead.
- `fullHealth` multiplies the health of the three kingdom bosses by 1, 4 or 7 for 0, 1 or 2 defeated ones. It is set when the fight begins, in `boss.maxHp`, and stays so until the fight starts over.
- A first boss has 1000 health. Damage a second without any bonus, if every shot hits: pistol 6, wand 8, knife 24.

## Goals / Non-Goals

**Goals:** a first boss that a player with the starting weapon can wear down on Medium and Hard. Nothing else changes.

**Non-Goals:** see "Out of scope" in the proposal.

## Decisions

**1. 1 health a second, not none.** Healing stays part of Medium and Hard, and hiding still costs something. A Hunter who hits with half the shots deals 3 a second, and so wins 2 instead of losing 2.
*Instead of:* 2 or 3 a second. With 3 that Hunter would still get nowhere.

**2. "First" is told from the boss's full health:** a kingdom boss whose `maxHp` is what its designer gave it is a first one, because every later one has 4 or 7 times as much. So it is decided when the fight begins, together with its health, and needs nothing new in the state, in updates or in saved adventures.
*Instead of:* counting `beaten` every tick. Then a fight that is going on would get harder when teammates win theirs elsewhere.

**3. `healEvery(world, boss)` in `arena.ts`** gives the ticks between two health: 60 for a first boss, otherwise 12. `stayAwake` gets these ticks, or null on Easy. The value isn't in the table of difficulties, because it is the same on Medium and Hard.

## Risks / Trade-offs

- **The first boss gets too easy** for a Warrior, who deals 24 a second → healing took only a fifth of that, so the fight gets a little shorter. Measured for each class.
- **Groups that split up** can have two first bosses at once, both healing slowly → the same as with their health today.
- **Tests that count on 5 a second** use first bosses → they are changed to say which boss they mean, and one for later bosses is added.
