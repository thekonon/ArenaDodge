# Tasks

## 1. The hint

- [x] 1.1 Add `atCrackedWall` to `src/adventure/items.ts`, sharing the blast's rule with `updateDynamite`. Test it in `items.test.ts` within and beyond 20 units, with dynamite burning near and too far away, after the explosion, and for a dead player. All tests about dynamite pass unchanged.
- [x] 1.2 Show it through `adventureHint` with both wordings. Test every scenario of "A hint at cracked walls" in `adventureHud.test.ts`, and that a locked door and a dead teammate next to the wall come first.
- [x] 1.3 Mention the hint at "Cracked wall" in `world/README.md`. Read it against the spec.

## 2. The whole thing

- [x] 2.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 2.2 In a real browser, in Powder Yard (`blast-1`): walk to the wall without dynamite, fetch it, come back, light it and watch the wall go, on a desktop and on a phone of 844 × 390. Each step shows the right line, it covers no button, and there are no console errors.
- [x] 2.3 The user play-tests it in Powder Yard.
