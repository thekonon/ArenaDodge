# teleport-command Specification

## Purpose

Defines how the host of the server, or a solo player in their own browser, lists the rooms of the adventure and sends a player to a room or to a teammate.

## Requirements

### Requirement: Listing the rooms
Typing `rooms` into the running server's window SHALL print every room of the world, one per line, with its id and its name, and whether it is an arena, a fight room or a practice room. A room's id is its file name without `.tmj`. The list of commands that an unknown command prints names `rooms` and `teleport` too.

#### Scenario: The list
- **WHEN** the host types `rooms`
- **THEN** there is one line for each room, and the one for `throne` says "Throne Room" and that it is an arena

#### Scenario: Help
- **WHEN** the host types `help`
- **THEN** `rooms` and `teleport <player> <room or player>` are named

### Requirement: Sending a player to a room
Typing `teleport <player> <room>` into the server's window SHALL move that player of an Adventure group to the room's entrance at once: the teleport where players first arrive who walk there from the start by the fewest teleports, or the start point for the room with the start. Nobody else moves, and the player keeps all they have. It also works for the room they are in, past locked doors, and with a window open. The server's window prints who is where now. Capital letters make no difference.

#### Scenario: To the throne room
- **WHEN** the host types `teleport Ana throne` while she is in the starting area
- **THEN** Ana stands at the throne room's entrance and sees that room, and Ben stays where he was

#### Scenario: Stuck in a room
- **WHEN** Ana is in `laser-1` and the host types `teleport Ana laser-1`
- **THEN** she stands at the entrance of that room

#### Scenario: Back to the start
- **WHEN** the host types `teleport ana START`
- **THEN** Ana stands at the start point

#### Scenario: Shop open
- **WHEN** Ana has a shop open and is sent to another room
- **THEN** the shop closes, and she has the coins and items she had

### Requirement: Sending a player to a teammate
Typing `teleport <player> <teammate>` SHALL move the first player to exactly where the second one is, alive or dead, if both are in the same Adventure group. If a room has an id like the teammate's name, the room is meant.

#### Scenario: To a teammate
- **WHEN** the host types `teleport Ana Ben` while Ben is in the barracks
- **THEN** Ana stands where Ben stands, and Ben hasn't moved

#### Scenario: To a body
- **WHEN** Ben is dead, and Ana, who carries a heart, is sent to him
- **THEN** Ben is brought back as if she had walked there

#### Scenario: On a teleport
- **WHEN** Ben stands on a teleport that he arrived on, and Ana is sent to him
- **THEN** Ana stays there with him, and isn't taken on by that teleport

#### Scenario: Different groups
- **WHEN** Ana and Ben are in different groups and the host types `teleport Ana Ben`
- **THEN** nobody moves, and the window says that they are not in the same group

### Requirement: Arriving by command
A player moved by command SHALL arrive as through a teleport: safe from enemies for 1 second, and not moved on by the teleport they arrive on until they have left it. What they come to see is explored on the map. On a slow connection they are not seen going back.

#### Scenario: Into a fight
- **WHEN** a player is sent to a room where an enemy stands at the entrance
- **THEN** they lose no life during the first second

#### Scenario: Standing still
- **WHEN** a player is sent to a room and doesn't move for 10 seconds
- **THEN** they are still in that room

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms walks while they are sent to another room
- **THEN** their screen shows the new room, and never the old one again after that

### Requirement: Arenas and fight rooms by command
A player SHALL be able to be sent into and out of an arena or fight room at any time, also during its fight. Whoever arrives is bound by its rules, and its teleports stay closed until the fight is won. If the last living player is sent out, the fight starts over as after a death (see `adventure-bosses`, `adventure-fights`).

#### Scenario: Out of an arena
- **WHEN** Ana alone fights the laser boss, which has 300 of 1000 health, and is sent to `crossroads`
- **THEN** she is there, and the boss has 1000 health when someone enters its arena again

#### Scenario: A teammate stays
- **WHEN** Ana and Ben fight in an arena and only Ana is sent out
- **THEN** the fight goes on for Ben

#### Scenario: Into an arena without its key
- **WHEN** a player is sent to `throne` although the way there is still locked
- **THEN** the fight begins, its teleports are closed for them, and the locked doors elsewhere stay locked

### Requirement: When a player can't be moved
When a move isn't possible, nothing SHALL change, and the answer says why: no player of that name is playing, no room or teammate has the other name, the player is in a Survival game, is dead, or the adventure is over, or someone is to be sent to themselves.

#### Scenario: Wrong room
- **WHEN** the host types `teleport Ana thron`
- **THEN** the window says that there is no such room or teammate, and that `rooms` lists the rooms

#### Scenario: Nobody of that name
- **WHEN** the host types `teleport Zoe throne` and no Zoe is in a group
- **THEN** the window says so, and names the players who are in Adventure groups

#### Scenario: Survival
- **WHEN** Ana plays in a Survival group and the host types `teleport Ana throne`
- **THEN** the window says that only players in an adventure can be moved

#### Scenario: Dead player
- **WHEN** Ben is dead and the host types `teleport Ben start`
- **THEN** the window says that he is dead and needs a teammate with a heart, and his body stays where it is

### Requirement: Names in the teleport command
Names may have spaces and need no quotation marks. When players of the name are in several groups, `teleport` SHALL move nobody and list them with their groups; `teleport <player> <room or player> in <group>` then chooses one. Among players of one name in the same group the first in its player list is meant, and the answer says so.

#### Scenario: Names with spaces
- **WHEN** the host types `teleport Big Ben Ana Maria` while players of these two names are in a group
- **THEN** Big Ben stands where Ana Maria is

#### Scenario: Two called Ana
- **WHEN** an Ana plays in "Team" and another in "Friends", and the host types `teleport Ana throne`
- **THEN** nobody moves, and the window lists both commands that would choose one

#### Scenario: Choosing one
- **WHEN** the host then types `teleport Ana throne in Friends`
- **THEN** only the Ana in "Friends" is moved

### Requirement: Teleporting in a solo adventure
In a solo adventure the browser's console SHALL offer `adventure.rooms()`, which lists the rooms as the server does, and `adventure.teleport("<room>")`, which moves the player under the same rules. It works without a game server, also while a window is open over the adventure.

#### Scenario: Solo
- **WHEN** a solo player types `adventure.teleport("throne")` into the console
- **THEN** they stand at the throne room's entrance, and the console says so

#### Scenario: No adventure
- **WHEN** they type it on the start screen or in Survival
- **THEN** the console says that it only works during a solo adventure, and nothing changes

### Requirement: Only the host moves players in groups
A player in a group SHALL NOT be able to move themselves or others by command, neither from the game nor from their browser's console, and no message a browser can send does it.

#### Scenario: Trying it in a group
- **WHEN** a group member types `adventure.teleport("throne")` into their console
- **THEN** the console says that only the host can do that in the server window, and nobody moves
