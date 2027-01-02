# Design

## Context

- `shop.ts` holds `GOODS`; what was bought is counted in `Member.bought` and becomes normal items (`speed`, `attack-speed`, `damage`). In groups the heart is key 4 and "Restore lives" key 5, alone the latter is key 4.
- Everything players do with gear travels as `input.gear`, a list of words such as `wear:leather-cap` or `gem:pistol`. The browser runs it ahead and the server decides. A solo game runs it while the bag is open and time stands still.
- Gems count for the group; `Member.gems` says what each has used. `useGear` uses them anywhere.
- There is no mana, experience or character level in the game yet. Key F is free; 4 and 5 do nothing outside shops in an adventure.
- All enemies of the world together leave 9890 coins on Easy, and half on Medium and Hard. Two kingdoms give at least 540 on Easy.

## Decisions

### Levels
`Member.level` and `Member.points` (how many are in each of `attacks`, `speed`, `mana`, `lives`) replace `bought`. Unspent points are `level - 1` minus the spent ones, so they can't get out of step. Fifteen levels cost 3375 coins: on Easy a player has them some time after the fortress, on Medium and Hard not all of them, so coins keep their worth. With 20 places for 15 points everybody has to choose.

The gains are half of a buff's (10% and 5%), as they don't count towards the 5 buffs. They are added in `walkFactor` and `fireRateFactor`. A life raises `fullLives` and `lives`, as `gainExtraLife` does.

Damage is not among the four: the user named these. The weapon level still comes from bosses, gems, armour and the craftsman.

### Spending and drinking are words in `input.gear`
`learn:<stat>` and `drink:<health|mana>`, like `wear:` and `fit`. Merging, limits, prediction and standing still in solo already work for these. Keys 4 and 5 add `drink:` only while no window is open, so the same key never buys and drinks. Using the skill is a one-tick flag like `dash`, as it depends on the aim at that moment.

### Skills reuse what attacks are made of
| Skill | Made of | Damage |
|---|---|---|
| Volley | 9 bullets over 50°, `pushBullet` | 2 × (1 + level) each |
| Fire nova | a `PlayerWave` with a burst of 200 units | 16 × (1 + level) |
| Whirl | a `Stab` with its own reach (150) and arc (360°) | 30 × (1 + level) |

So walls, shields, frost, sending them to others and hitting on the server alone are already solved. Each is worth 2 to 3 seconds of the class's first weapon, every 8 seconds, and more against crowds. A whirl sends the gust of every stab, so it lights targets like one.

Alternative: one skill for all classes. Rejected: the user chose one per class.

### Mana in whole numbers
It is stored in twelfths: 5 per second is exactly 1 per tick. So browser and server always agree, without rounding.

### Potions are numbered items
`health-potion` and `mana-potion` go at the end of `NUMBERED`, so older numbers stay. They aren't kinds for room files. Dropping, staying with the dead and giving them work as for others. The limit of 5 holds for buying only: a teammate can hand over more.

### One window for making and improving
In the crafter's window a piece that the player has shows its tier and "Use a gem" in place of "Made", under the same key. A fifth line is the weapon in hand. `gem:` is no longer a word in `input.gear`; `craftFrom` uses gems when the member stands at the crafter of their class. Every arena has a portal to the yard, so the way there is short.

Right after a piece is made, its key and button wait for 0.7 seconds: pressing twice must not use a gem, which nobody gets back.

### A whirl is seen for half a second
Teammates' browsers run ahead by the time of their connection, so a stab of a sixth of a second is over before they can draw it. A whirl hits at once like other stabs, and is only drawn for longer.

### Save version 5
Players have new values, and a gem means the same as before. Older saves are reported as from another version, as today. Alternative: convert them, turning bought levels into points. Rejected: saves last for one adventure, and earlier changes did the same.

## Risks

- **Fights become too short or too hard.** Two levels of damage are gone, while skills, more lives and potions are new. Test players measure it against the fight lengths and the success in the fortress that the specs ask for; the numbers of the skills and prices are adjusted if needed, and the specs with them.
- **Too much on a phone:** three more touch buttons. Potions show only while the player has one, and the layout is checked at 844 × 390.
- **The bag gets fuller.** The four improvements stand in one row above the items, and have to fit beside 30 and more items on a phone.
- **Updates in groups grow** by level, points and mana; the test that limits their size stays as it is.

## Balance: the sword on Easy
A Warrior with the sword and all six items won 2 of 10 fights against the main boss on Easy in under 30 seconds (17.5 and 21.7). It comes from the damage of the sword, not from the whirl: a weaker whirl changed nothing, and the old rules gave 29.7 at the lowest. The game was accepted as it plays in the play-test, so the sword stays and the spec names the exception. All other measured fights with a limit stay above it.
