# adventure-save Specification

## Purpose

Defines how an adventure survives a reload, a lost connection or a longer break: the adventures saved on the server for signed-in players, the leader who can restore a group's adventure, and how players come back into it with their things.

## Requirements

### Requirement: Saved adventures of an account
The server SHALL keep at most one solo adventure and one group adventure for each account, without a time limit and across restarts. Only that account can see or continue them. They never change Survival's saved progress, a wallet or a total score. Nothing is saved for guests: with Adventure selected, their start screen says that signing in saves adventures.

#### Scenario: Another device
- **WHEN** Ana plays a solo adventure on her PC, leaves it, and signs in on her phone
- **THEN** the phone's start screen offers to continue it

#### Scenario: Guest
- **WHEN** a guest reloads during a solo adventure
- **THEN** there is nothing to continue, and the start screen says that signing in saves adventures

#### Scenario: One of each
- **WHEN** Ana has a saved solo adventure and creates an Adventure group
- **THEN** both are saved, and neither replaces the other

### Requirement: Solo adventures are saved
A signed-in player's solo adventure SHALL be saved by itself: at least every 5 seconds while it is played, and at once when it is lost or continued, on Leave, and when the page is hidden, reloaded or closed. Saving never interrupts the game. While it can't be saved, the adventure goes on, its menu says why, and saving is tried again.

#### Scenario: Reload
- **WHEN** Ana, signed in, reloads the page in the middle of a room
- **THEN** the start screen offers to continue that adventure from there

#### Scenario: The browser crashes
- **WHEN** her browser is ended by force
- **THEN** at most the last 5 seconds are missing when she continues

#### Scenario: Server away for a while
- **WHEN** the server can't be reached for a minute during her adventure
- **THEN** she plays on, the menu says that the adventure isn't being saved, and it is saved again once the server is back

### Requirement: Continuing a solo adventure
With Adventure selected, the start screen SHALL show "Continue adventure" with the difficulty, room and time of the saved solo adventure; Space does the same. The player goes on where they were, with the same lives, items, coins, crafted items, opened doors, solved puzzles, defeated enemies, explored parts and time, and is safe for a moment as after a teleport.

#### Scenario: Everything as before
- **WHEN** a player with 3 lives, the Cellar key and 120 coins reloads at 12:30 in the room "Cellar" on Hard
- **THEN** the button names Hard, Cellar and 12:30, and after pressing it they stand at the same place with all of that

#### Scenario: During a boss fight
- **WHEN** a player reloads while a boss with half its health is attacking, and continues
- **THEN** the boss still has half its health, and the player loses no life during the first second

#### Scenario: Lost
- **WHEN** a player reloads on the "Adventure lost" screen and continues the saved adventure
- **THEN** they see that screen again, and can continue from the same place

#### Scenario: Still open elsewhere
- **WHEN** Ana continues on her phone while the same adventure is still open on her PC
- **THEN** only the phone's adventure is saved from then on, and the PC's menu says so

### Requirement: The leader of a group
Whoever creates an Adventure group SHALL be its leader for as long as it exists, also while away. If they are signed in when they create it, its adventure is saved for them: at least every 10 seconds while anyone plays it, when the last player goes and when the server is stopped. The adventure's menu tells every member for whom it is saved, or that it isn't. The leader has no other rights.

#### Scenario: Saved for Ana
- **WHEN** Ana, signed in, creates "Quest" and Ben joins
- **THEN** both read in the menu that the adventure is saved for Ana

#### Scenario: Leader is a guest
- **WHEN** a guest creates a group and a signed-in player joins
- **THEN** both read in the menu that it isn't saved

#### Scenario: Leader goes first
- **WHEN** Ana leaves and Ben plays on for 10 minutes
- **THEN** her saved adventure includes what Ben has done

### Requirement: Restoring a group's adventure
The start screen SHALL show the leader "Continue group adventure" with the group's name, difficulty, time and players. Pressing it puts the leader into the group, which is in the list again if it had been removed, with its adventure as it was. Others join it as usual. Everyone is then where they were with all their things, whenever they join. Only the leader can restore it.

#### Scenario: Next week
- **WHEN** Ana and Ben stop at 24:10, Ana restores the adventure a week later, and Ben joins 20 minutes after her
- **THEN** Ana goes on from 24:10 where she was, and Ben appears where he was with his lives, buffs, weapons and coins

#### Scenario: After a restart
- **WHEN** the server was restarted in between
- **THEN** it can be restored in the same way

#### Scenario: Group still there
- **WHEN** Ben is still playing in the group and Ana presses "Continue group adventure"
- **THEN** she joins him, and there is only one such group

#### Scenario: Not the leader
- **WHEN** the group has been removed and Ben opens the start screen
- **THEN** he isn't offered the group's adventure, and can join once Ana has restored it

#### Scenario: Group is full
- **WHEN** four others are connected to the group and Ana wants to continue it
- **THEN** she reads that the group is full, and the adventure stays saved

### Requirement: Starting a new adventure instead
While a saved adventure of the same kind exists, Play solo and Create group with Adventure selected SHALL first say that it will be lost, and start a new one only when pressed again. Selecting something else takes the question back. Nothing that is saved is ever replaced without this question. A group whose saved adventure was replaced plays on without being saved.

#### Scenario: Asked first
- **WHEN** a player with a saved solo adventure presses Play solo once
- **THEN** no adventure starts, and they read that the saved one will be lost

#### Scenario: Pressed again
- **WHEN** they press it again
- **THEN** a new adventure starts at the start point, and after a reload that one is offered

#### Scenario: Server came back later
- **WHEN** a player starts a solo adventure while the server can't be reached, and it returns with an older saved adventure
- **THEN** the older one stays saved, and the menu says why the new one isn't

### Requirement: When a saved adventure ends
A saved adventure SHALL be removed when it is completed. A lost one stays, as it can always be continued. If players start again from either screen, the new adventure is saved in its place.

#### Scenario: Completed
- **WHEN** a group completes its adventure
- **THEN** its leader isn't offered to continue it

#### Scenario: No continues left
- **WHEN** a solo player on Hard is lost for the third time and reloads the page
- **THEN** the start screen offers to continue that adventure

### Requirement: Saves that can't be used
A saved adventure from other rooms or from a version of the game with other rules SHALL not be continued. The start screen says "Your saved adventure is from another version of the game and can't be continued.", and a new one can be started at the first press. A damaged save counts as none, never stops the server, and doesn't affect other saves.

#### Scenario: Changed rooms
- **WHEN** the game is updated with a changed room, and Ana has a saved adventure
- **THEN** she reads that it can't be continued, and Play solo starts a new one at the first press

#### Scenario: Saved before this change
- **WHEN** Ana has an adventure saved by the version just before players could always continue, and its rooms are the same
- **THEN** she can go on with it

#### Scenario: Saved before gear could be merged
- **WHEN** Ana has an adventure saved by the version just before merging, and its rooms are the same
- **THEN** she can go on with all her gear, and nothing is merged yet

#### Scenario: Damaged
- **WHEN** one account's saved adventure can't be read
- **THEN** that player's start screen works as without one, and everyone else's adventures can be continued

### Requirement: Coming back into a group's adventure
Whoever is gone from a group's adventure, by Leave, a reload or a lost connection, and joins it again SHALL be where they were, with their lives, mana, level, skill points, items, buffs, weapons, coins, crafted items, used gems, merged gear, and safe for a moment as after a teleport; keys and dynamite as in `adventure-items`. If something stands there now, they are at the nearest free place. This holds without a time limit until the adventure starts again, and for guests as well.

#### Scenario: Reload
- **WHEN** Ana reloads in "Cellar" with 4 lives, the Laser key, 2 speed buffs and Winged boots, and joins again 20 seconds later
- **THEN** she is where she was in "Cellar" with all of it

#### Scenario: Dead before
- **WHEN** Ben is dead, reloads and joins again
- **THEN** he is still dead, and Ana can bring him back with a heart at his body

#### Scenario: Brought along
- **WHEN** Ana is away, Ben dies, and the group has continued from a checkpoint before Ana joins again
- **THEN** she is at the checkpoint with 2 lives and her things

#### Scenario: Started over meanwhile
- **WHEN** the group has started the adventure again before Ana joins again
- **THEN** she is at the start point like everyone who joins, with nothing

### Requirement: Who is recognised
A player SHALL be recognised by their account when signed in, otherwise by their browser together with their name. Nobody else gets their things by using the same name. Once an old connection no longer answers, the player who joins again takes its place. The things of up to 8 players who are gone are kept; with more, those of whoever has been gone longest, but never the leader's, fall to the ground.

#### Scenario: Same name, other browser
- **WHEN** Ana reloads, and someone in another browser joins as "Ana" before her
- **THEN** that player is at the start point with nothing, and Ana still gets her things back

#### Scenario: Wi-Fi gone
- **WHEN** Ana's connection breaks off without the server noticing, and she joins again 5 seconds later
- **THEN** she is where she was with her things, and the group has her only once

#### Scenario: Two windows
- **WHEN** a player has two windows of one browser in the same group, both working
- **THEN** both play on, and neither takes the other's place

### Requirement: While someone is away
Someone who is gone SHALL have no character in the world: enemies ignore them, nobody waits for them at the exit, and they take no place in the group. For the first 2 minutes of play after a reload or lost connection, and the first 5 after the adventure was restored, teammates see them in the player list as "away".

#### Scenario: In the list
- **WHEN** Ana reloads
- **THEN** Ben sees "Ana" as away, and sees her room again once she is back

#### Scenario: At the exit
- **WHEN** Ana is away and Ben, the only other player, walks onto the exit
- **THEN** the adventure is complete

#### Scenario: Others fill the group
- **WHEN** Ana is away and the group has 4 other connected players
- **THEN** she reads that the group is full, and gets her things back when she joins later

### Requirement: A group's adventure waits
While nobody is connected to an Adventure group, its adventure SHALL stand still, saved or not, for as long as the group exists. Whoever joins goes on with it: those who come back where they were, others at the start point.

#### Scenario: The only player reloads
- **WHEN** Ana plays alone in her group, reloads at 8:00 and joins again after a minute
- **THEN** she is where she was with her things, and the time goes on from 8:00

#### Scenario: Someone else first
- **WHEN** everyone is gone and Cleo joins
- **THEN** she is at the start point, and doors that the others had opened are open
