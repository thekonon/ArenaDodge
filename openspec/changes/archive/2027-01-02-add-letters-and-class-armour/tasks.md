# Tasks

## 1. Letters

- [x] 1.1 Letters stay there for everyone, once per player, kept on death and leaving, never dropped. Verify: tests for two players, dying, leaving, dropping; faded on the floor and gone from the map for whoever has it
- [x] 1.2 R and the Read button open the newest letter; the message after picking one up says so, only to its owner. Verify: tests for the notice and the button; in the browser with keyboard and phone
- [x] 1.3 `{read}` for signs. Verify: prompt test for both devices

## 2. Materials, crafters and armour

- [x] 2.1 Kinds `hide`, `iron`, `gem`, the 12 pieces, their names, descriptions and recipes. Verify: tests; `give` lists and gives them, and nobody gets armour of another class
- [x] 2.2 The table of what each piece gives in each tier, in lives, attacks, levels and speed. Verify: a test for all 36 entries; running against walls with every speed bonus
- [x] 2.3 Crafters with a `role` in room files, and their window for their own class only. Verify: tests for making, another class, missing material, tampered requests; world check for unknown roles and materials without crafter
- [x] 2.4 Using gems on the weapon in hand and worn class armour. Verify: tests for levels, tiers, lives, limits, taking out, and tampered requests; same result when the browser runs ahead of the server
- [x] 2.5 Save version 4, and members who come back. Verify: save tests

## 3. Pictures and windows

- [x] 3.1 Pictures: 12 pieces, 3 materials, 3 crafters. Verify: sprite tests; sheet viewed in colour and in grey; frames from before unchanged
- [x] 3.2 Craft window for crafters; gem buttons, tiers and gem count in the bag. Verify: tests of the views; screenshots on a desktop and a phone of 844 × 390

## 4. World

- [x] 4.1 Signs out of all rooms but the tutorial, letters in with all they said. Verify: a test that only the three rooms have signs (and none in the yard), that every plate order is in its room's letter, and that letters can be reached; `check:world`
- [x] 4.2 Hide and iron in the 12 levels, gems in the six arenas, crafters in the yard. Verify: a test that counts them; screenshots of the yard, the crossroads and one room of each kingdom
- [x] 4.3 Tutorial signs: reading letters, and that letters explain the rest. Verify: screenshot of the start on desktop and phone, nothing covered
- [x] 4.4 `world/README.md`: letters, crafters, hide, iron, gems, `{read}`. Verify: following it in a copy of a room gives a working letter and crafter

## 5. Whole

- [x] 5.1 A group of two in the browser: both take the same letter, one gem for both, each makes armour of their class. Verify: seen in two pages
- [x] 5.2 Bot fight against the main boss with and without gems and armour on Easy. Verify: 60 to 300 seconds in most tries
- [x] 5.3 All tests, type check, both builds, `npm run check:world`, `openspec validate --strict`; group updates still under the limit
- [x] 5.4 Play-test by the user: start, one kingdom with its letters and boss, making a piece and using a gem
