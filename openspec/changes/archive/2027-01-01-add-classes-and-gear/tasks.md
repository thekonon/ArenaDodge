# Tasks

## 1. Rules

- [x] 1.1 Weapons table, classes, slots, and the member's new fields; adventures created with a class. Verify: `arms.test.ts` (each class starts with its weapon; numbers of the table)
- [x] 1.2 Attacks: bullets, fans, balls, waves on impact, stabs, gusts for targets. Verify: `arms.test.ts` (damage, rate, reach, walls, shields, shots knocked down; blaster 500 and 100)
- [x] 1.3 Upgrades: put into the weapon, taken out, kept when dying; `extraDamage` from the weapon. Verify: `gear.test.ts`, and the changed tests for items, shop, crafting and drops
- [x] 1.4 Gear: wear, take off, leather set, crafted gear only while worn, lives of armour. Verify: `gear.test.ts`
- [x] 1.5 Picking up weapons and gear, gifts with ids, item names and texts. Verify: `gear.test.ts`, `gifts.test.ts`
- [x] 1.6 Save version 3. Verify: `save.test.ts`

## 2. Groups

- [x] 2.1 `hello` with class, members with their class, coming back keeps it; gear actions in the input. Verify: `messages.test.ts`, `server/adventure.test.ts`, `server/comingBack.app.test.ts`
- [x] 2.2 The browser runs attacks and gear ahead; updates stay below 32 KB. Verify: prediction test, size test

## 3. Screen

- [x] 3.1 Lobby: choosing a class, remembered. Verify: lobby model test, and in the browser after a reload
- [x] 3.2 Inventory with five slots, buttons to put on, take off and upgrade. Verify: `inventory.test.ts`, and in the browser
- [x] 3.3 Pictures: 14 items, weapons in players' hands, balls, stabs, waves; weapon and upgrades on the screen; U, X and the Upgrade button. Verify: sprite test, screenshots
- [x] 3.4 Keys 7 and 8 at the craftsman. Verify: in the browser

## 4. World

- [x] 4.1 Weapons and leather set in the rooms, map marks, sign in the starting area, `world/README.md`. Verify: `npm run check:world`, `theWorld.test.ts`

## 5. Whole

- [x] 5.1 Balance: bots of each class against bosses on all difficulties, and the blaster in the volcano kingdom. Verify: table of times
- [x] 5.2 All tests, type check, both builds, `openspec validate --strict`
- [x] 5.3 Play-test by the user: each class from the lobby, an upgrade, a slot, the Google blaster
