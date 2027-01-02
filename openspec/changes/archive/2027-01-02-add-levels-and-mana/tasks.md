# Tasks

## 1. Levels

- [x] 1.1 Level and points per player: prices, highest level, 5 points each, kept and reset as specified; `bought` is gone. Verify: tests for prices, dying, continuing, leaving, starting again and wrong requests
- [x] 1.2 Attack speed, movement speed, mana and lives grow with points, on top of buffs and gear. Verify: tests for the numbers in the scenarios, and the one that nobody gets into a wall at the highest speed

## 2. Mana, skills and potions

- [x] 2.1 Mana: refilling, the most, full again after being brought back or continuing. Verify: tests, also that browser and server agree after 1000 ticks
- [x] 2.2 Volley, fire nova and whirl with key F: cost, once per second, damage by weapon level, walls, shields and shots. Verify: a test for each scenario
- [x] 2.3 Health and mana potions: carried, drunk with 4 and 5 or from the bag, dropped, kept by the dead. Verify: tests, also for key 4 in an open shop
- [x] 2.4 In groups: at once on one's own screen, seen by others, decided by the server; old and wrong messages do no harm. Verify: server tests at 200 ms, and the one for the size of updates

## 3. Shop and crafters

- [x] 3.1 The shop sells levels, potions, 1 life and hearts, with the reasons why not. Verify: shop tests, alone and in a group
- [x] 3.2 Gems are used only at the crafter of one's class, for pieces and for the weapon in hand. Verify: tests for each scenario, also away from the crafter and at another class's
- [x] 3.3 Gifts: both potions, and level 16 with everything. Verify: gift and command tests
- [x] 3.4 Save version 5. Verify: save tests; an older save is reported as from another version

## 4. What players see

- [x] 4.1 Shop and crafter's windows. Verify: screenshots on a desktop and a phone of 844 × 390, with everything inside
- [x] 4.2 Level, points and the four improvements in the bag, and the line about unused points; levels in the player list. Verify: screenshots at both sizes with 30 items
- [x] 4.3 Mana bar, number of potions, and touch buttons for skill and potions that cover nothing. Verify: screenshots at both sizes in a fight
- [x] 4.4 Pictures for both potions and the three skills. Verify: screenshots in a light and a dark room
- [x] 4.5 Texts: descriptions of gems and potions, signs (`{skill}`) and letters of the starting area, `world/README.md`. Verify: `npm run check:world`, and reading the signs at both sizes

## 5. Whole

- [x] 5.1 Balance: test players of each class with the points and coins they can have by then. Verify: no boss fight shorter than 30 seconds, and the fortress passed in at least 5 of 10 tries on Easy; numbers changed in the specs if they have to be
- [x] 5.2 Two players in the browser: buy levels, spend points, use skills and potions, and use a gem at the crafter. Verify: the same on both pages, no errors
- [x] 5.3 All tests, type check, both builds, `npm run check:world`, `openspec validate --strict`
- [x] 5.4 Play-test by the user: each class with its skill, a level, both potions, a life and a gem
