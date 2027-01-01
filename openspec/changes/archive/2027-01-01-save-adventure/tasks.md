# Tasks

## 1. Members who are gone (rules)

- [x] 1.1 Add `away`, its countdown and the marks. Test every scenario of "Leaving with items", "Leaving with coins", "Joining again" in `adventure-shop` and "The owner leaves".
- [x] 1.2 Add `returnMember` with the nearest free place. Test "Reload" and "Dead before" of "Coming back into a group's adventure", a place blocked by a pushed block, and returning into another slot than before.
- [x] 1.3 Make losing, completing, continuing and starting over respect `away`. Test the scenarios with someone away in "Losing the adventure", "Brought along", "Started over meanwhile" and "At the exit", and that an adventure without a living player present is never complete.
- [x] 1.4 Let a joining member go on with an adventure that has begun. Test "A group's adventure waits", joining on the lost and complete screens, and that a ninth gone player gives up the one gone longest but not the leader.
- [x] 1.5 Test that in 1000 random goings, returns, deaths, continues and pick-ups by six players no item and no coin is lost or doubled.

## 2. Saves

- [x] 2.1 Add the world's hash and `save.ts`. Test changed rooms, another version, and damaged and incomplete saves, and add the test that fails when the state's fields change without a new version.
- [x] 2.2 Test that an adventure saved and restored at 20 random moments of a played run, boss fights included, goes on like the one that wasn't for 600 ticks, and that no save is over 48 KB.
- [x] 2.3 Add `server/adventures.ts`. Test many quick writes, stopping with a pending write, a damaged file beside good ones, and ids that aren't account ids.

## 3. Groups on the server

- [x] 3.1 Make, keep, send and check the browser's key, and recognise members. Test "Same name, other browser", a signed-in player in another browser, malformed keys, and that no message, file or log line contains a key.
- [x] 3.2 Ping the old connection when its player joins again. Test "Wi-Fi gone" with a socket that doesn't answer, and "Two windows".
- [x] 3.3 Add the leader and save the group's adventure. Test the scenarios of "The leader of a group" and "When a saved adventure ends", and groups saved before this change.
- [x] 3.4 Add `restore`, and `replace` in `create`. Test every scenario of "Restoring a group's adventure" with real sockets, a server restart and a fake clock a week later, that a guest and another account are refused, and that both `multiplayer-lobby` requirements hold.

## 4. Solo

- [x] 4.1 Add the four calls to `api.ts`. Test them without a sign-in, with another account, over 256 KB, with an old ticket, a lower counter, and with each `begins`; and that the limit of the other calls stays 4 KB.
- [x] 4.2 Save during play, on phase changes, on Leave and when the page goes; remove the save at the end. Test with a fake server, also one that is away for a minute, and that Survival's saved progress stays as it is.
- [x] 4.3 Continue a solo adventure. Test the scenarios of "Continuing a solo adventure".

## 5. Screen

- [x] 5.1 Add both Continue buttons, the questions and the messages to the lobby. Test the texts, Space, a guest, a save from another version, and that selecting something else takes the question back.
- [x] 5.2 Show in the menu for whom the adventure is saved or why it isn't, and "away" in the player list. Test each text.

## 6. The whole thing

- [x] 6.1 Run the type check, all tests, both builds, the world check and the CRLF check. Everything passes.
- [x] 6.2 In a real browser, signed in, reload a solo adventure in a room, in a boss fight and on the lost screen, and continue each, once in a second browser. Look at the start screen with both saves on a desktop and a phone: nothing is cut off. There are no console errors.
- [x] 6.3 In a real browser with a group of two and 200 ms: reload one player, then both, then restart a test server and restore as the leader. Everyone has their things, both screens agree, and Survival groups behave as before.
- [x] 6.4 The user play-tests continuing alone and restoring a group with a friend, and says whether it feels right.
