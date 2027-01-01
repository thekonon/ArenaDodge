# Design

## Context

An adventure's gun is Survival's gun (`fire` in `src/game/shooting.ts`) with `extraDamage(m)` on top, which counts items in `m.items`. Crafted things work because their number is in that list. The browser runs the same code ahead of the server, and a group's update must stay below 32 KB.

## Goals / Non-Goals

**Goals:** a Hunter with the Pistol and all upgrades put in plays exactly as today; one table describes all weapons, so that adding one is one line; the same code for solo, server and prediction.

**Non-Goals:** classes in Survival; balancing bosses anew for each class.

## Decisions

### One table of weapons (`src/adventure/arms.ts`)

With `extra` the sum of the upgrades in the weapon, one hit deals `flat + times × (1 + extra)`. At attack speed without buffs:

| Weapon | Class | Attack | times | flat | every | other |
|---|---|---|---|---|---|---|
| Pistol | Hunter | bullet | 1 | | 1/6 s | |
| Shotgun | Hunter | 5 bullets, fan of 16° | 2 | | 1 s | |
| Sniper rifle | Hunter | bullet, twice as fast | 10 | | 5/6 s | |
| Magic wand | Mage | ball | 4 | | 1/2 s | |
| Storm staff | Mage | 3 balls, fan of 24° | 3 | | 2/3 s | |
| Fire staff | Mage | ball with wave (70 units) | 7 | | 3/4 s | wave `times` 2 |
| Knife | Warrior | stab, 100 units, 90° | 8 | | 1/3 s | |
| Sword | Warrior | stab, 110 units, 150° | 14 | | 1/2 s | |
| Spear | Warrior | stab, 150 units, 50° | 18 | | 1/2 s | |
| Google blaster | all | big ball with wave (130 units) | 5 | 495 | 2 s | wave 100 |

A level-`n` Attack Speed of the wallet and the buffs shorten all of them alike. Survival's cannons go on firing normal bullets every few attacks.

*Instead:* a class per weapon. Ten small variations of three attacks don't need it.

### Balls are bullets, stabs are not

A ball is a `Bullet` with `arm`, from which its radius, picture and wave follow. Only balls carry it, so bullets stay as short as they are in updates. In an adventure the shots of enemies are now cut to two decimals like bullets, which more than makes up for the new fields. It meets walls with the radius of a bullet, so that big balls fit through gaps, and enemies with its own. Balls with a wave end at the first thing they meet and don't bounce.

A stab is an entry in `state.stabs` that hits in the tick in which it is made (`updateWeapons`, which has the room's walls and enemies) and is drawn for some ticks after. Its reach is measured to the edge of an enemy.

### Waves reuse the blast wave

`PlayerWave` gets optional `burst: { damage, reach }`. Such a wave grows to `reach` and hits everyone once, behind walls nobody, but pushes and deflects nothing. Its colour is the weapon's.

### Warriors and puzzle targets

Targets can lie out of reach. In a room with targets each stab also sends out a bullet with `arm: 'gust'` and no damage, which only marks can meet.

*Instead:* other puzzles for warriors. Every room would need a second solution.

### Equipment on the member

- `role`: the class, set when the member is created
- `weapon`: what is in their hands; the class's first weapon is always theirs and never in `items`
- `worn`: the kind per slot; the things themselves stay in `items`
- `fitted`: per weapon the numbers of the upgrades in it, which are then no longer in `items`

`extraDamage(m)` is the sum for `m.weapon`, so laser bots, ring cannons and turned rings follow without a change. `ownedOf` counts items and fitted ones, for "a second one does nothing".

Putting something on, taking it off and upgrading travel as one list of short texts in the input (`gear: ['wear:plate-armour', 'fit']`), like drops. In solo the open inventory stops the game, so there the same function is called directly, like buying.

*Instead:* upgrading at once whatever is in the hands. Then players have nothing to decide, and the user asked for using them.

### Class travels with hello

`hello` gets an optional `role`, since every way into a group starts with it. Who comes back into an adventure keeps the class they had.

### Plate armour and the vest

Lives are given when a piece is put on by making or finding it. Putting it on again only raises the most a player can have; taking it off lowers it. So nobody heals by changing clothes.

## Risks / Trade-offs

- Warriors fight next to bosses that hurt on touch → reach is measured to the edge, 2 more lives, stabs stop shots. Bots with a shorter reach (75 units) lost twice as many lives to the first bosses.
- Players forget to upgrade → the screen says how many are waiting and which key uses them.
- The blaster makes the volcano easy → one shot in 2 seconds; upgrades add little to it; checked with bots. They beat the Volcano King with it in 43–69 s on Easy, 93–102 s on Medium and 111–135 s on Hard; with other weapons and crafted gear in 62–156 s on Medium and 77–213 s on Hard.
- Updates get too big → only balls have the new field; the existing size test covers four players with everything.

## Migration

`SAVE_VERSION` 3: saves from before can't be used, and the start screen says so as before.
