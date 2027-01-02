# item-gifts Specification

## Purpose

Defines how the host of the server, or a solo player in their own browser, lists all items of the adventure with their ids and gives one to a player.

## Requirements

### Requirement: Item ids
Every item of an adventure SHALL have an id of lower-case words joined by `-`. Those that are all alike have `speed`, `attack-speed`, `damage`, `piercing`, `heavy-rounds`, `shield`, `life`, `heart`, `dynamite`, `turret`, `laser-bot`, `blast-wave`, `ring-cannon`, `health-potion` and `mana-potion`. Keys and letters have one made from their name, such as `laser-key`. Ids are never the same: a later letter of the same name gets `-2`. Several keys of one name open the same doors and share one id.

#### Scenario: A key
- **WHEN** the world has a key named "Laser key"
- **THEN** its id is `laser-key`

#### Scenario: Same names
- **WHEN** the world has two letters named "Torn note"
- **THEN** their ids are `torn-note` and `torn-note-2`

#### Scenario: Named like a kind
- **WHEN** the world has a key named "Turret"
- **THEN** its id is `turret-2`, and `turret` still means the turret

### Requirement: Listing the items
Typing `items` into the running server's window SHALL print every item, one per line, with its id, its name and what it does. Keys and letters come from the world as it is. An unknown command prints the names of all commands, and the server keeps running either way.

#### Scenario: The list
- **WHEN** the host types `items`
- **THEN** a line for `speed` says that it is Movement speed and what it does, and there is a line for each of the world's keys and letters

#### Scenario: Help
- **WHEN** the host types `help`
- **THEN** `items`, `give <item> <player>` and `reset-password <nickname>` are named

### Requirement: Giving an item in a group
Typing `give <item> <player>` into the server's window SHALL give that player one such item at once, exactly as if they had found it: it is in their inventory, works, and everyone sees the usual message. An extra life counts at once. The window prints who got what. Capital letters make no difference in either word. Nothing on the ground changes.

#### Scenario: A key as a gift
- **WHEN** the host types `give laser-key Ana` while she plays in an Adventure group
- **THEN** she sees "You have the Laser key", her teammates see that she has it, and doors that need it open for her

#### Scenario: Name with a space
- **WHEN** a player is called "Big Ben" and the host types `give speed big ben`
- **THEN** Big Ben walks 10% faster

#### Scenario: Extra life
- **WHEN** the host types `give life Ana` while she has 2 lives
- **THEN** she has 3

#### Scenario: Found later
- **WHEN** Ana has been given the Laser key and then defeats the laser boss
- **THEN** the boss's own key still appears and can be picked up

#### Scenario: Slow connection
- **WHEN** a player whose round trip to the server takes 200 ms gets an item
- **THEN** it doesn't disappear from their screen again, and they are not moved back

### Requirement: When an item can't be given
When a gift isn't possible, nothing SHALL change, and the answer says why: no item has that id, no player of that name is playing, the player is in a Survival game, is dead, or the adventure is over. A gift that would do nothing is refused as well: a sixth `speed` or `attack-speed`, or a second `piercing`, `shield`, `heavy-rounds`, `laser-bot`, `blast-wave` or `ring-cannon`.

#### Scenario: Wrong id
- **WHEN** the host types `give lazer-key Ana`
- **THEN** the window says that there is no such item, and that `items` lists them

#### Scenario: Nobody of that name
- **WHEN** the host types `give speed Zoe` and no Zoe is in a group
- **THEN** the window says so, and names the players who are in Adventure groups

#### Scenario: Survival
- **WHEN** Ana plays in a Survival group and the host types `give speed Ana`
- **THEN** the window says that items are only for adventures

#### Scenario: Dead player
- **WHEN** Ben is dead and the host types `give life Ben`
- **THEN** the window says that he is dead and needs a teammate with a heart

#### Scenario: Enough of them
- **WHEN** a player already carries 5 movement speed buffs and is to get another
- **THEN** the window says that it would do nothing, and they still carry 5

#### Scenario: A second weapon
- **WHEN** Ana has the laser bot and the host types `give laser-bot Ana`
- **THEN** the window says that another would do nothing, and nothing changes

### Requirement: Players of the same name
When several players have the name, `give` SHALL give nothing and list them with their groups. `give <item> <player> in <group>` then chooses one. If they are in the same group too, the first of them in its player list gets it, and the answer says so.

#### Scenario: Two called Ana
- **WHEN** an Ana plays in "Team" and another in "Friends", and the host types `give heart Ana`
- **THEN** nobody gets anything, and the window lists both with their groups

#### Scenario: Choosing one
- **WHEN** the host then types `give heart Ana in Friends`
- **THEN** only the Ana in "Friends" gets a heart

### Requirement: Giving an item in a solo adventure
In a solo adventure the browser's console SHALL offer `adventure.items()`, which lists all items with their ids as the server does, and `adventure.give("<item>")`, which gives one to the player under the same rules. It works without a game server, also while a window is open over the adventure.

#### Scenario: Solo gift
- **WHEN** a solo player types `adventure.give("turret")` into the console
- **THEN** they have a turret, and the console says so

#### Scenario: No adventure
- **WHEN** they type it on the start screen or in Survival
- **THEN** the console says that it only works during a solo adventure, and nothing changes

### Requirement: Only the host gives in groups
A player in a group SHALL NOT be able to give items, neither from the game nor from their browser's console, and no message a browser can send does it.

#### Scenario: Trying it in a group
- **WHEN** a group member types `adventure.give("life")` into their console
- **THEN** the console says that only the host can do that in the server window, and nobody gets anything

### Requirement: Giving everything at once
`give all <player>`, and `adventure.give("all")` in solo, SHALL top the player up to: 5 `speed` and `attack-speed`, 2 `damage`, level 16 with its skill points to spend, one of every other item, crafted item, piece of gear, weapon of their class, key and letter, but no materials, the lives of their class plus one per arena boss and 2 for the Plate armour, which they then wear, and 1000 coins. What they have beyond that stays. Nothing else changes, and no item has the id `all`.

#### Scenario: New player
- **WHEN** a solo player has just started the adventure and types `adventure.give("all")`
- **THEN** they carry all buffs, powers, weapons, keys and letters, a heart, dynamite and a turret, have the lives for that and 1000 coins, and the console names what they got

#### Scenario: In a group
- **WHEN** the host types `give all big ben`
- **THEN** only Big Ben gets everything, and the window says what he got

#### Scenario: Twice
- **WHEN** the host types `give all Ana` twice in a row
- **THEN** the second time the window says that she already has everything, and nothing changes

#### Scenario: Some things missing
- **WHEN** Ana has 3 `speed`, 2 hearts, the Laser key and 1500 coins, and the host types `give all Ana`
- **THEN** she has 5 `speed`, still 2 hearts, one Laser key and 1500 coins, and everything else

#### Scenario: Lost lives
- **WHEN** Ana can have 10 lives but has 1 left, and is given everything
- **THEN** she still has 1 life

#### Scenario: Not possible
- **WHEN** the player is dead, in a Survival game, or the adventure is over
- **THEN** the answer says so as it does for a single item, and nothing changes

#### Scenario: Several of one name
- **WHEN** an Ana plays in "Team" and another in "Friends", and the host types `give all Ana`
- **THEN** nobody gets anything, and the window lists `give all Ana in Team` and `give all Ana in Friends`

#### Scenario: Help
- **WHEN** the host types `help` or `give`
- **THEN** `give all <player>` is named

### Requirement: Giving crafted items and materials
The eight crafted items SHALL have the ids `master-rounds`, `power-core`, `winged-boots`, `snowshoes`, `plate-armour`, `guardian-helmet`, `heat-cloak` and `obsidian-boots`, and can be given like any other item; a second one does nothing. `steel`, `crystal` and `feather` each give one piece to everyone in that adventure. They are in the list of items.

#### Scenario: A crafted item
- **WHEN** the host types `give winged-boots Ana`
- **THEN** she has them, and no material is used

#### Scenario: Material
- **WHEN** the host types `give steel Ana`, and Ben is in her group
- **THEN** both have 1 steel more, and the window says that it is for the whole group

#### Scenario: A second one
- **WHEN** Ana has Winged boots and is given another pair
- **THEN** the answer says that she already has them, and nothing changes

### Requirement: Giving weapons and gear
Weapons SHALL have the ids `shotgun`, `sniper-rifle`, `storm-staff`, `fire-staff`, `sword`, `spear` and `google-blaster`, and the leather set `leather-boots`, `leather-cap`, `shoulder-pads` and `leather-vest`. They are in the list of items and can be given like any other item. A weapon of another class and a second one of a kind are refused with the reason.

#### Scenario: The blaster
- **WHEN** a solo player types `adventure.give("google-blaster")`
- **THEN** they have it in their inventory

#### Scenario: Other class
- **WHEN** Ana is a Mage and the host types `give sword Ana`
- **THEN** the window says that only Warriors can use it, and nothing changes
