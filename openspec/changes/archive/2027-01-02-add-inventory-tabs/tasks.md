# Tasks

## 1. What is where

- [x] 1.1 Add `tabOf` and the tabs' names, numbers and texts for an empty tab. Verify: tests in `inventory.test.ts` for the scenarios "Everything in its place" and "Numbers", and that every kind of item there is has the right tab, from a written list for each tab.
- [x] 1.2 Which tab opens: the one chosen last, Wearable at first, Notes for R without remembering it. Verify: tests for the three scenarios of "Tab that opens first".

## 2. The window

- [x] 2.1 Draw the tabs, show the slots only on Wearable, and end the choice when the tab changes. Verify: in the browser, each tab shows its things; put on, take off, drop, drink, light and place still work; the number on Materials goes up while another tab is open.
- [x] 2.2 Notes as rows with titles. Verify: in the browser with all 35 letters, scroll to the oldest, read one and drop one, and see a very long title and one with "<b>" shown as plain text.
- [x] 2.3 Fit: 20 kinds on a tab without scrolling, 21 with, no text cut off. Verify: see it on a desktop and on a phone of 844 × 390, alone and in a group with the note and coins.
- [x] 2.4 Say in `world/README.md` that letters are on the Notes tab. Verify: read it, and `npm run check:world` passes.

## 3. The whole thing

- [x] 3.1 Run the type check, all tests, both builds, `openspec validate --strict` and the CRLF check. Verify: everything passes.
- [x] 3.2 Play with it in a real browser, with a mouse and by touch, alone and with two players. Verify: B, Esc, P, R and the game's keys work after clicking tabs, and there are no console errors.
- [x] 3.3 The user play-tests it: open each tab, read a note, put something on and drop something.
