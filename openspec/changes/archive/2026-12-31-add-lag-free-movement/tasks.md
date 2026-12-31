# Tasks

## 1. Rules that can run ahead

- [x] 1.1 Split the playing tick in `src/game/step.ts` into one shared function with a switch for outcomes, and leave out the boss's volley when outcomes are off, as in design.md. All existing tests pass unchanged, and a new test shows that a recorded solo run and a group run end in exactly the same state as before the split.
- [x] 1.2 Test the tick without outcomes: the random generator is never used, no player loses a shield or life or is out, no pickup is taken, no wave, teleport or end of the run happens, while moving, shooting, grenades, laser and turrets work as with outcomes.

## 2. Server

- [x] 2.1 Add `n` and `seen` to the input message and `ack` and `at` to the update in `src/net/messages.ts`, with their checks. Test valid, missing, repeated, falling and nonsense numbers.
- [x] 2.2 Give `GroupSession` a queue of inputs per member. Test every scenario of "Inputs are used in order" and "Late inputs do not pile up", a member leaving and joining again, and an input without a number.
- [x] 2.3 Send updates every third tick in a run, every tick in the shop, and at once when the shop opens or closes. Skip members who are more than 500 ms behind, except once a second. Test the number of updates in each case, and one slow and one fast member with a fake clock.
- [x] 2.4 Add `SIMULATED_PING_MS` to the server, and mention it in the comments of `server/main.ts` and `compose.yaml`. Test that a message and its reply take at least that long and stay in order, and that nothing is delayed without it.

## 3. The browser's own copy

- [x] 3.1 Add `src/net/prediction.ts`: number and keep inputs, replay them on each update, keep the server's values, reuse wall lists, and stop after 30 ticks. Test each, including that a second update with the same walls computes no new path field.
- [x] 3.2 Test it against a real `GroupSession` through a fake network with fixed and uneven delay: a lone player who isn't hit is never corrected; with a teammate, the local copy matches the server's after each update; every scenario of "The server decides what counts" and "Lost contact stops the guessing" holds.
- [x] 3.3 Connect it in `src/net/client.ts` and `src/main.ts` for group runs, with all-off inputs every tick while unfocused or upright. In the shop and while paused the server's state is drawn as today. Check in the browser that a group run, the pause shop, the shop and leaving still work, and that solo is unchanged.

## 4. Smooth drawing

- [x] 4.1 Add `src/render/smoothing.ts` for your character, enemies, shooters, the boss and teammates. Test: a 10-unit difference is gone after about 200 ms, one above 100 units is not smoothed, a teammate moves evenly between updates, and the state it is given is not changed.
- [x] 4.2 Use it in `src/main.ts` for drawing, the camera and the cursor's map point. Check in the browser with an artificial ping of 100 ms that nothing jitters while running, aiming and shooting, and that a teleport is shown at once.

## 5. Checks

- [x] 5.1 Measure, before and after, with an artificial ping of 100 and 200 ms: the time from a key press to the character moving on screen, the data per second for each player in waves 1, 12 and 20, and the time to replay 30 ticks on Fortress. Report the numbers. The first must be within two frames at both pings.
- [x] 5.2 Run `npx tsc --noEmit -p .`, `npx vitest run --pool=vmThreads`, `npm run build`, `npm run build:server` and the CRLF check. All pass.
- [x] 5.3 Play-test with two browsers and `SIMULATED_PING_MS=100`, then on the deployed server: your own character reacts at once in both browsers, teammates move smoothly, hits feel fair enough, and shop, pause, revive and teleport work.
