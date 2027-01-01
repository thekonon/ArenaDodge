# Tasks

## 1. Rules

- [x] 1.1 Write `giveAll` in `src/adventure/gifts.ts` and reserve the id `all`. Test the scenarios "New player" (in the game's own world), "Twice", "Some things missing", "Lost lives" and "Not possible" in `gifts.test.ts`, that everything given works for a while without errors, and that a key named "All" gets `all-2`.

## 2. Both consoles

- [x] 2.1 Accept `all` in `server/commands.ts` and name it in the help. Test "In a group", "Several of one name" and "Help" in `server/commands.test.ts`, and that the other commands answer as before.
- [x] 2.2 Accept `all` in the console in `src/main.ts`. Try it in a real browser: solo, on the start screen and in a group.
- [x] 2.3 Explain it in `world/README.md` under giving items. Both commands are typed as written and do what it says.

- [x] 2.4 Make the inventory five rows high, with space for a scrollbar. In a real browser with 17 and with 21 kinds of items, on a desktop, in a small window and on a phone, no item is cut off at the side, and nothing leaves the game's picture.

## 3. The whole thing

- [x] 3.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 3.2 In a real browser, on a desktop and a phone: after the command the game, the inventory and the shop show everything readably, and there are no console errors.
- [x] 3.3 The user play-tests the command.
