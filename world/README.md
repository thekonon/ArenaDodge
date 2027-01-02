# Making rooms for Adventure

Every `.tmj` file in this folder is one room of the adventure world. You draw rooms in
[Tiled](https://www.mapeditor.org/), a free map editor.

The quickest start: open `crossroads.tmj` in Tiled and look around, or copy a room and change it.

## Make a new room

1. In Tiled choose **File > New > New Map…**
   - Orientation: **Orthogonal**
   - Map size: **Fixed**, for example 48 × 32 tiles
   - Tile size: **40 × 40 px**

   That is a room of 1920 × 1280, or 2 × 2 screens. One screen is 24 × 16 tiles; a room can be
   from 1 × 1 to 10 × 10 screens.
2. Save it in this folder as type **JSON map files (*.tmj)**. The file name is the room's id, such as
   `attic.tmj`. Use only lowercase letters, digits and dashes.
3. To give the room a name players see, choose **Map > Map Properties**, and under Custom Properties add
   a string called `title`, such as `Dusty Attic` (at most 20 characters). There you can also add:
   - `theme`, a string: what the room is made of. `laser` (red metal plates and panels), `blast` (sooty cobbles and banded bricks), `grass` (a meadow and hedges), `frost` (frozen stone and blocks of ice), `fort` (flagstones and mossy sandstone) or `lava` (cracked basalt). Without it: slate slabs and bricks. The game itself scatters small things that fit the theme on the floor and lets a few particles drift by; there is nothing to draw for that. They keep clear of walls, ground, signs, items and everything else you place.
   - `hot`, of the type **bool**: see [Heat, lava and water](#heat-lava-and-water).
   - `practice`, of the type **bool**: see [Practice rooms](#practice-rooms).
4. Add a layer with **Layer > New > Object Layer**. Everything in a room is an object on such a layer.
   Tile and image layers are allowed, but the game doesn't show them.

## Put things in it

Each object needs a **Class** (called *Type* in some versions of Tiled). Select the object and type the
class in the Properties panel:

| Class | Draw it with | What it is |
|---|---|---|
| `wall` | Insert Rectangle (R) | A wall. It can't be rotated. The room's edges are walls already. |
| `teleport` | Insert Point (I) | A teleport. It needs a **Name**, such as `T1`. |
| `start` | Insert Point (I) | Where players begin. One in the whole world. |
| `exit` | Insert Point (I) | Where everyone must stand to finish. One in the whole world. |
| `item` | Insert Point (I) | Something to pick up. See [Items](#items). |
| `door` | Insert Rectangle (R) | A locked door. See [Doors and cracked walls](#doors-and-cracked-walls). |
| `cracked-wall` | Insert Rectangle (R) | A wall that dynamite blows up. |
| `ground` | Insert Rectangle (R) | Snow or ice, lava or water. See [Snow and ice](#snow-and-ice) and [Heat, lava and water](#heat-lava-and-water). |
| `volcano` | Insert Point (I) | Hurls rocks at players, in hot rooms. See [Heat, lava and water](#heat-lava-and-water). |
| `enemy` | Insert Point (I) | An enemy. See [Enemies](#enemies). |
| `shop` | Insert Point (I) | A shop. See [Coins and shops](#coins-and-shops). |
| `craftsman` | Insert Point (I) | Makes things of materials. With the property `role`, armour for one class. See [Materials and the craftsman](#materials-and-the-craftsman). |
| `plate`, `target`, `lever` | Insert Point (I) | Parts of puzzles. See [Puzzles](#puzzles). |
| `block`, `spot`, `gate` | Insert Rectangle (R) | The same. |
| `sign` | Insert Rectangle (R) | Text on the floor. See [Signs](#signs). |

Hold Ctrl while drawing to snap to the grid, or turn on **View > Snapping > Snap to Grid**.

Leave enough space:

- ways through at least 40 wide
- 20 from a teleport or an item to any wall, door or edge, and 80 from the start, the exit, a shop and a craftsman
- 80 from a volcano to any wall, door or edge, teleport, shop, craftsman, start and exit
- 100 between two teleports, and between a teleport or shop and the start or exit, or each other; 120 between a shop and a craftsman
- 20 from a plate, target or lever to any wall, door or edge, and 60 between two plates or levers
- 20 from an enemy to any wall, door or edge (50 for a boss of any kind), and 200 to every teleport, shop and the start

## Signs

A sign is text on the floor that everything walks over. It can be anywhere in the room, also on a teleport.

1. Insert a rectangle as wide as the text may get, and give it the class `sign`. The text is in its middle. (A
   point works too: then the text is up to 300 wide.)
2. Add the string property `text`, with at most 200 characters. The **…** button opens a window for several lines.
3. For a heading, add the string property `size` with the value `large`.
4. For a colour, add the string property `color` with a value such as `#ff9f43`.

A line of text is 28 high, a heading 38. About 35 letters fit into a width of 360.

Players with a keyboard and players on a phone have different controls. These words in a sign turn into the ones of
whoever reads it:

| In the text | With a keyboard | On a phone |
|---|---|---|
| `{move}` | WASD or arrows | left thumb |
| `{aim}` | mouse | right thumb |
| `{shoot}` | hold Space | right thumb |
| `{bag}` | B | Bag button |
| `{map}` | M | Map button |
| `{shop}` | E | Shop button |
| `{craft}` | E | Craft button |
| `{menu}` | P or Esc | Pause button |
| `{dynamite}` | 1 | Dynamite button |
| `{turret}` | 3 | Turret button |
| `{blast}` | 2 | Blast button |
| `{dash}` | Q | Dash button |
| `{skill}` | F | Skill button |
| `{upgrade}` | U | Upgrade button |
| `{swap}` | X | Bag button |
| `{read}` | R | Read button |

For example, `Move: {move}`.

## Connect it

Select a teleport and add a custom string property called `to`. Its value is where the teleport leads,
written as `room/teleport`:

- In `crossroads`, a teleport `T9` with `to` = `attic/T1` takes players to the teleport `T1` in `attic`.
- To let them come back, give `T1` in `attic` the property `to` = `crossroads/T9`.
- A teleport without `to` only receives players, so the way there is one-way. Make sure they can still
  get to the exit from there: the check below doesn't look for dead ends.

**A portal** is a teleport that is closed until somebody in the group has been in the room it leads to. So players who
come back after dying don't have to walk all the way again. Give it the string property `opens` with the value `visited`,
beside `to`. It looks violet, and a closed one says why. For the check a portal is no way into a room: there has to be
another one. The map shows portals too, but draws no lines for them. See the yard on the right of `start.tmj`.

For example, a portal from `start` to a boss in `attic`:

1. In `start`, insert a point with the class `teleport` and the name `attic`. Add the string properties `to` = `attic/yard`
   and `opens` = `visited`.
2. In `attic`, insert one with the name `yard`, `to` = `start/attic` and `opens` = `visited`. Players have always been in
   `start`, so this one only waits for the end of the fight.

## Items

An `item` needs a custom string property called `kind`. To add one, select the object, then click the
**+** under Custom Properties in the Properties panel, type `kind` and choose the type **string**.

| `kind` | What it is | Also needs |
|---|---|---|
| `speed` | Walk 10% faster until the adventure ends. Up to 5 add up. | |
| `attack-speed` | Shoot 20% more often until the adventure ends. Up to 5 add up. | |
| `key` | Opens every door that needs it. It is never used up. | a **Name**, such as `Cellar key` |
| `dynamite` | Blows up cracked walls within 120 of it. It comes back to its place afterwards. | |
| `turret` | Players can place it and take it back. | |
| `piercing` | An upgrade: once a player has put it into a weapon, its level is 1 higher. | |
| `shield` | A power: takes one hit, and is back 30 seconds later, until the adventure ends. | |
| `heavy-rounds` | An upgrade: once a player has put it into a weapon, its level is 3 higher. A second box adds nothing. | the property `appears` = `boss-defeated`: only bosses leave them |
| `laser-bot` | A weapon: flies around its owner, and every 3 seconds, or every second on Easy, shoots the nearest enemy for 5 damage and the owner's extra damage. | |
| `blast-wave` | A weapon: key 2 sends out a ring that does 1 damage to every enemy within 250 and pushes it away, every 5 seconds. Where it meets the ring of a wave boss, that part flies back and costs the boss 20 health, and 4 more for each extra damage of the owner. It also ends the rings of bombers and turns shots round. | |
| `ring-cannon` | A weapon: while its owner shoots, it fires 12 bullets in all directions every 2 seconds. | |
| `dash` | A power: key Q dashes 200 far in the direction the player walks, or aims, every 4 seconds. Nothing can hurt them meanwhile. It stays there for the others, so everyone in a group can take it once. | |
| `ricochet` | A power: its owner's shots bounce off the first wall they hit, so they can hit an ice guard from behind. Stabs and balls that burst don't bounce. | |
| `frost-rounds` | A power: whoever its owner's shots hit walks at 60% of their speed for 2 seconds, and bosses in arenas at 80%. | |
| `shotgun`, `sniper-rifle` | Weapons for hunters. Like every weapon and piece of gear, it stays there for the others, and everyone can take it once. | |
| `storm-staff`, `fire-staff` | Weapons for mages. | |
| `sword`, `spear` | Weapons for warriors. | |
| `google-blaster` | A weapon for everyone: a big green ball every 2 seconds, for 500 damage and 100 to everyone around. Put it behind a great boss. | |
| `leather-cap` | Gear for the head: attack 10% more often. | |
| `shoulder-pads` | Gear for the shoulders: the weapon in hand is 1 level higher. | |
| `leather-vest` | Gear for the body: 1 more life. | |
| `leather-boots` | Gear for the feet: walk 10% faster. | |
| `steel`, `crystal`, `feather` | Material for the craftsman. Nobody carries it: each piece counts for everyone in the group. | a `craftsman` somewhere in the world |
| `hide`, `iron` | Material for the crafters of the classes, counted in the same way. | a `craftsman` with a `role` somewhere in the world |
| `gem` | An upgrade gem, counted in the same way. Give it `appears` = `boss-defeated` in a boss's room. | |
| `letter` | A piece of paper with your text. | the property `text` |
| `heart` | Brings a dead teammate back, once. Someone who plays alone stands up again with 1 life when they lose their last one. | |

Names have at most 24 characters. The first player to walk over an item gets it. When someone leaves the
group, they keep what they have for when they come back, and only their hearts stay where they stood. A second weapon or power-up like `dash` of the same kind adds nothing,
so put at most one of each into the world: in a small room locked with a boss's key, for example, as at the crossroads.

Players choose a class in the lobby: hunter, mage or warrior. They can only use the weapons of their class, so put one
for each class next to each other, as in `laser-3.tmj`. Upgrades work only in a weapon: each level adds as much damage
as the weapon does without any. Gear works only while it is worn, one piece for each part of the body.

### Write a letter

1. Insert a point, and give it the class `item`.
2. Give it a **Name**: this is the title players see, such as `Torn note`.
3. Add the property `kind` with the value `letter`.
4. Add the property `text`, also a string, and write your text in it (at most 1000 characters). For more
   than one line, click the **…** button next to the value: it opens a window where you can press Enter.

Players read the newest letter with R or the Read button, and all of them on the Notes tab of their inventory. A letter stays where it
is, so that everyone in the group can take it. Each player keeps it until the adventure ends, also after death, unless they
drop it. They can take it again at its place.

In the sample world, signs are only in the tutorial: the left half of the start, the combat guide and the Ice Trial.
Every other room has one letter near the way in, with the room's title as its name. It says which enemies wait, how the
puzzles are solved and where the teleports lead. Whoever doesn't read it has to find out the hard way.

## Enemies

An `enemy` needs the string property `kind`, like an item. With the property `hits` (type **int**) you choose
how many hits it takes:

| `kind` | What it does | `hits` |
|---|---|---|
| `chaser` | Runs at players. Red takes 1 hit, yellow 2, green 3 and white 4. | 1 to 4, or 1 without it |
| `shooter` | Walks slowly and shoots at players. | 1 to 4, or 1 without it |
| `sentry` | Never moves. Marks a strip up to 500 long towards a player for 1 second, then fires a laser along it. | 1 to 4, or 1 without it |
| `bomber` | Walks up to players, swells for 1 second and explodes into a ring that reaches 160 far. Walls protect. | 1 to 4, or 1 without it |
| `runner` | Like a chaser, but almost as fast as a player. One that wakes takes along the others within 300. | 1 to 4, or 1 without it |
| `snowball` | Rolls at players, and breaks into two small ones when it is shot. Those take 1 hit and are harmless for half a second. | 1 to 4, or 1 without it |
| `guard` | Walks at players behind a shield that stops every shot from the front, and turns slowly. A blast wave puts the shield down for 1.5 seconds. | 1 to 4, or 1 without it |
| `mage` | Keeps away from players and marks a circle where one stands. 1 second later it hurts whoever is still in it, and leaves deep snow for 6 seconds. | 1 to 4, or 1 without it |
| `hound` | Runs at players, faster than they walk. Best in packs of 2 or 3. | 1 to 1000, or 120 without it |
| `spitter` | Stops 400 away, swells for half a second and spits five fireballs side by side. | 1 to 1000, or 200 without it |
| `golem` | Slow and tough. Where a player's weapon defeats it, lava stays for 6 seconds. | 1 to 1000, or 400 without it |
| `boss` | Big and slow, shoots three shots at once. | 1 to 500, or 50 without it |
| `laser-boss` | Marks three strips (five on Medium and Hard) for 1 second, then fires lasers along them. Walls stop them. | 1 to 5000, or 1000 without it |
| `wave-boss` | Sends out slow rings that hurt everyone who isn't behind a wall. Its room needs walls. | 1 to 5000, or 1000 without it |
| `charge-boss` | Marks a strip, runs along it up to the first wall, and is stunned there for 2 seconds. On Medium and Hard it charges 2 or 3 times in a row first. | 1 to 5000, or 1000 without it |
| `main-boss` | Uses the attacks of the three above in turn. With half its health left, each charge ends with a ring, and on Medium and Hard it fires lasers during blast waves and while it is stunned. Its room needs walls. | 1 to 50000, or 20000 without it |
| `frost-king` | Raises four ice walls (five on Medium, six on Hard) that shatter into shards after 5 seconds, then marks rounds of circles that leave deep snow. With half his health left he has a shield like a `guard`. | 1 to 50000, or 20000 without it |
| `volcano-king` | Marks volcanoes under players that throw fireballs for 8 seconds, then lasers, then a rain of rocks that leave lava, then charges. With half his health left the room gets hotter and his charges end in fireballs. | 1 to 50000, or 25000 without it |

A shot takes as many hits away as the damage it does: 1 without upgrades, and about 10 to 40 for a player who comes out of
the ice. That is why `hound`, `spitter` and `golem` can have so many, and a small bar shows what is left. Keep them for late
rooms, or give them few `hits`.

For example, a shooter that takes 2 hits:

1. Insert a point, and give it the class `enemy`.
2. Add the property `kind` with the value `shooter`.
3. Add the property `hits`, choose the type **int**, and enter `2`.

Enemies stand still until a player comes within 400 with no wall in between, or shoots them. They never leave
their room. When the last player leaves the room, they go back to their places. Once defeated, they are gone until
the adventure starts again. The last six kinds are different: see [Arenas](#arenas).
So are enemies that come in waves: see [Fight rooms](#fight-rooms).

Players have 2 lives. Defeating an arena's boss gives a new one to everyone alive, and some of the
power-ups in its arena are lives. So be careful with numbers:

- Start with 2 to 4 enemies per screen, and mostly red ones.
- Put enemies behind corners, so that players can take them on one after another.
- A player without upgrades shoots 6 times a second: a `boss` with 50 hits takes about 10 seconds of good aim.
- For groups, put a heart in every second room or so. When nobody has one, the dead stay dead.
  For someone who plays alone, each heart is one more life.
- The whole world can have 700 enemies, and each room one boss of any kind and 60 enemies that are there from the
  start: those with `wave` or `appears` don't count for that. An arena's boss brings new enemies every 10
  seconds as long as fewer than 150 are alive in the rooms with players. Only the crowd on Medium and Hard goes up to 200.
- Runners in groups of 3 to 5, near each other. Sentries where players can step aside. Bombers with some space
  around them.
- Guards with at least 2 hits, so that one blast wave only opens them, and with room to run around them. Snowballs where
  players can back off: each one is three enemies in the end. Mages behind other enemies, 2 or 3 in a room.

## Boss rooms

In a room with a boss, enemies, items and ground can wait for the fight. Give them the string property `appears`:

| On | Value | What happens |
|---|---|---|
| an enemy that isn't a boss | `boss-half` | It comes when the boss has half its health left. Its place is marked for 1 second first. |
| an `item` of any kind | `boss-defeated` | It lies there once the boss is defeated. Until then nobody sees it. |
| a `ground` of any kind | `boss-half` | The floor turns into it when the boss has half its health left, and stays. It may lie over other ground, and hides it. |

For example, a key that the boss leaves behind:

1. Insert a point near the boss, and give it the class `item` and a **Name**, such as `Sun key`.
2. Add the property `kind` with the value `key`.
3. Add the property `appears`, also a string, with the value `boss-defeated`.

What makes a good boss room:

- **Size:** 2 × 2 screens, with the boss in the middle and the teleport in a corner. A boss needs ways at least 100
  wide, or it gets stuck.
- **Laser boss:** some pillars of about 100 × 100, at least 150 apart. Players stand behind them or step out of the
  strips, so leave room to the side. On Medium and Hard five strips cover most of one side of the boss.
- **Wave boss:** walls of about 20 × 160 on all sides of the boss, 200 to 350 away from it. Its first ring starts 3
  seconds after it sees a player, and then one comes every 5 seconds; on Medium and Hard two, and more often. From everywhere in the room the next wall
  should be at most 400 away. The check only looks whether there is a wall at all.
- **Charging beast:** a few pillars of about 100 × 100 to stand behind, and free space between them to step aside.
- **Main boss:** walls as for a wave boss, with gaps of at least 100 for its charges. Players with the blast wave can
  deflect its rings, but not everyone has it, and only every 5 seconds: don't leave out walls for that.
- **Frost King:** a few walls of about 20 × 160 to hide from his shards, and much free space: his own walls need 100 to
  every other wall. Snow with usual floor between, and `thin-ice` around the middle that appears at half his health. See
  `ice-arena.tmj`.
- **Volcano King:** a [hot room](#heat-lava-and-water) with a pool near each corner, a few walls of about 20 × 160 to hide from
  fireballs and lasers, and much free space to run out of his circles. `lava` at the edges that appears at half his health. See
  `lava-arena.tmj`.
- **Called enemies:** 2 or 3, at least 300 away from where players fight, not next to the teleport. When an arena's
  boss is defeated, they disappear with it, even if it hasn't called them yet.
- **Reward:** a power or a key next to the boss's place. A heart near the teleport helps groups to try again.
- **The plain boss:** players can leave its room through the teleport at any time. It then goes back to its place, but
  keeps its damage.

## Arenas

A room with a `laser-boss`, `wave-boss`, `charge-boss`, `main-boss`, `frost-king` or `volcano-king` is an arena. You don't have to set anything for that. In an arena:

- **Nobody gets out** before the boss is defeated. Teleports that lead to other rooms are closed and look red.
  Teammates can still come in.
- **The boss wakes** as soon as a player arrives, wherever it stands. On Medium and Hard it regains 5 health every second,
  but a group's first `laser-boss`, `wave-boss` or `charge-boss` only 1.
- **New enemies** come every 10 seconds: 8 chasers and 2 shooters that take 1 hit each. They appear anywhere that
  players can walk to, at least 200 away from them. On Medium and Hard a crowd comes on top of that, once, when the
  boss has half its health left. They take 1 hit each too, and leave no coins. So leave enough free space.
- **Power-ups** appear for every 100 damage, or for every tenth of the boss's health if that is more: more damage, faster
  shots, faster walking, a shield or a life. On Medium a fight brings exactly 6, and on Hard 3, spread over the boss's
  health. Players keep them until the adventure ends, so the next boss is easier.
- **If everyone in it dies** while a teammate lives elsewhere, the boss gets all its health back.
- **When the boss is defeated,** all enemies in the room disappear with it, and the teleports open.
- **That is also a checkpoint:** see [Checkpoints](#checkpoints).

**Bosses grow.** Players get stronger with each arena, and can choose their way. So the second `laser-boss`,
`wave-boss` or `charge-boss` that players come to has 4 times the health you gave it, and the third and all later
ones 7 times. Write the health it should have as the first one. A `main-boss`, `frost-king` or `volcano-king` always has what you
wrote on Easy, and 1.5 times that on Medium and Hard.

You choose how long the fight is with `hits`. With 1000, someone alone who hits with half their shots needs about
1 to 3 minutes. With much less than half, healing takes back most of what they do on Medium and Hard. For a short fight try 300.
Give these three less if your world has fewer than three other arenas: on Hard each of them leaves only 3 power-ups.

**An exit in an arena** appears only when its boss is defeated. That makes a good end of an adventure.

These are mistakes that the check reports:

- **No way out:** an arena needs at least one teleport that leads to another room.
- **Start or shop in an arena:** put them in other rooms.
- **A boss nobody can reach,** such as one behind a door whose key lies in another room: players would be locked in
  for good.

For example, a small arena with a wave boss:

1. Make a new room of 48 × 32 tiles. Insert a point near the left edge, with the class `teleport`, the name `T1`,
   and the string property `to` that leads to a room you have, such as `crossroads/T9`. Add the other end there too.
2. Insert a point in the middle, with the class `enemy`, the property `kind` with the value `wave-boss`, and the
   property `hits`, of the type **int**, with the value `300`.
3. Draw four walls of about 20 × 160 around it, 200 to 350 away, one on each side.

## Checkpoints

When everyone is dead, they can always go on instead of starting over, as often as they like, alone and in a group.
Everyone gets 2 lives and keeps what they carried. Bosses that are still alive have all their health again, and fight
rooms that weren't won begin with wave 1. Players continue at the first of these that there is:

1. **Right before the boss** they met last, on the teleport that leads into its arena, if that boss is still alive. That
   is the first teleport to the arena that isn't a portal, also for who came through a portal.
2. **At the last checkpoint:** the last arena whose boss they defeated, or a checkpoint without a boss (see below).
3. **At the start point** of the world.

So let the teleport into an arena stand in a quiet place, too.

You don't have to set anything: after an arena, players continue where its first teleport that leads to another room takes
them. If it has more than one, you can choose:

1. Select the teleport that leads to the place where players should continue, such as the crossroads.
2. Add the custom property `checkpoint`, choose the type **bool**, and switch it on.

Let it lead to a quiet place, if possible near a shop: players arrive there with 2 lives.

**Without a boss:** in any other room, a teleport with `checkpoint` switched on is a checkpoint itself. The first time
someone arrives on it, it is the last checkpoint for everyone, and players who continue begin on it. That is good in the
middle of a long way, or right before a great boss. See `T1` in `fort-4.tmj` and `workshop.tmj`.

These are mistakes that the check reports: two such teleports in a room, one in an arena that doesn't lead to another
room, and one in a fight room or practice room.

## Fight rooms

A room whose enemies come in waves is a fight room: nobody gets out until all of them are defeated. All you have to
do is give every enemy in the room the property `wave` (type **int**): the wave it comes with, from `1` to `5`.

- **It begins** when a player arrives. Red crosses mark for 1 second where the enemies of wave 1 will stand. They
  go for the players at once, wherever those are.
- **The next wave** comes when nobody of the one before is left. Players see "Wave 2 of 3" and how many are left.
- **The teleports** to other rooms are closed and look red until the last wave is defeated. Teammates can still come
  in. Afterwards the room stays empty until the adventure starts again.
- **If everyone in it dies** while a teammate lives elsewhere, the next one to enter starts again with wave 1.

- **On Hard** the teleports are open all the time. Players who walk out start again with wave 1, but each enemy leaves its
  coins only once.

For example, a room with two waves:

1. Make a new room of 40 × 24 tiles. Insert a point near the left edge with the class `teleport`, the name `T1`, and
   the string property `to` that leads to a room you have, such as `crossroads/T9`. Add the other end there too.
2. Insert four points with the class `enemy`, at least 200 from the teleport. Give each the string property `kind`
   with the value `chaser`, and the property `wave`, of the type **int**, with the value `1`.
3. Insert three more, one of them with the `kind` `shooter`, and give these the `wave` `2`.
4. Draw some walls of about 160 × 20 to run around.

These are mistakes that the check reports: an enemy without `wave` in such a room, a missing number (waves 1 and 3, but
no 2), a boss, a shop, the start or the exit in it, no teleport that leads out, and an enemy nobody can reach.

Sentries can be in a wave as well: they stay where they appear, so put them where players can get to.

Some advice: 5 to 8 enemies in the first wave, a few more in each later one, at the edges and on all sides. Rooms of
up to 3 × 3 screens work best: enemies further than 4000 away don't find the way to a player.

## Easy, Medium and Hard

Players choose one in the lobby. Your rooms are the same on all three, and you don't have to set anything:

| | Easy | Medium | Hard |
|---|---|---|---|
| Bosses with an arena get 5 health back each second | no | yes | yes |
| Coins from enemies and bosses | all | half | half |
| Walking speed of a boss with an arena (a player has 240) | 45 | 70 | 95 |
| Lasers, and how often | 3, every 4 s | 5, every 3 s | 5, every 2.25 s |
| Rings of a blast wave, and how often | 1, every 5 s | 2, every 4 s | 2, every 3.25 s |
| Charges in a row, and their speed | 1, at 700 | 2, at 850 | 3, at 1000 |
| From the end of being stunned to the next charge | 2 s | 1.25 s | 0.75 s |
| The three great bosses: from one attack to the next | 2 s | 1.25 s | 0.75 s |
| The three great bosses: health | as you wrote | 1.5 times | 1.5 times |
| Frost King: ice walls | 4 | 5 | 6 |
| Frost King and Volcano King: rounds of circles, and circles in each | 2, 8 | 3, 10 | 4, 12 |
| Volcano King: volcanoes at once | 3 | 4 | 5 |
| A hot room heats players up fully in | 50 s | 40 s | 30 s |
| How far everyone in an arena walks to a player | 1500 | 4000 | 4000 |
| Crowd at half health, the three great bosses | none | 20, 30 | 30, 40 |
| Power-ups in an arena's fight | about 10 | 6 | 3 |
| A player's laser bot shoots | every second | every 3 s | every 3 s |
| Fight rooms and doors for a cleared room | closed until cleared | closed until cleared | open |

Every attack is marked for 1 second and rings are equally fast on all three, so a room that is fair on Easy is fair on
Hard. An arena stays closed on Hard too, until its boss is defeated, and doors with a key always need it. So put what nobody
may skip behind a boss or a key, not behind a fight.

## Snow and ice

A `ground` is a part of the floor that changes how players walk. Enemies, shots and lasers cross it as if it weren't there.

1. Insert a rectangle and give it the class `ground`.
2. Add the string property `kind`:

| `kind` | What it does |
|---|---|
| `snow` | Deep snow. Players walk at 60% of their speed. |
| `ice` | Sliding ice. Players keep their speed: from full speed to standing takes 0.6 seconds. |
| `thin-ice` | Breaking ice, in plates of 80 × 80. A plate cracks when a player steps on it, and is a hole once they have left it, but not before 1 second has passed. Players can't walk over holes. 5 seconds later it is whole again. |

For example, a field of breaking ice with 3 × 2 plates: a rectangle of 240 × 160 with the `kind` `thin-ice`.

- It must be inside the room. Two of them may touch, but not overlap, unless one of them waits for the fight in a
  [boss room](#boss-rooms).
- Width and height of `thin-ice` must be multiples of 80. Turn on **View > Snapping > Snap to Grid** and make it a number of whole tiles:
  one plate is 2 × 2 tiles of 40. It must be 20 away from every teleport, and 80 from the start, the exit and a shop.
- Walls, signs, items and enemies may be on all three.

Some advice:

- **Show it first** where nobody is hurt, and say in a sign what it does. The Ice Trial, `ice-trial.tmj`, does that for all three.
- **Leave usual floor** at least 100 wide beside every field, so that players can decide to go round or fight there.
- **Snow** makes runners dangerous. Keep fields smaller than a screen.
- **Ice** is best with some walls to stop at, and without enemies right behind them.
- **Breaking ice** may shut players in for up to 5 seconds. Don't put it where a sentry or a boss could hit them there.

## Heat, lava and water

In a room with the map property `hot` (type **bool**, switched on) players heat up. A bar shows it, and warns them from
three quarters on. When it is full they lose a life, and begin again from nothing. Outside of hot rooms they cool down by themselves.

| | What it does |
|---|---|
| the air | fills the bar in 50 seconds on Easy, 40 on Medium and 30 on Hard |
| `ground` with the `kind` `lava` | fills it in 2 seconds. Players can cross it, but not stay. |
| `ground` with the `kind` `water` | empties it in 2 seconds, and nothing burns on it |
| `volcano` | Every 6 seconds it marks three circles at the nearest player within 700. 1 second later rocks land there: they hurt like a shot, and leave lava for 4 seconds. The volcano itself is lava up to 50 from its middle. |

Lava and water follow the rules for snow and ice: inside the room, and not overlapping. `lava` can also wait for the fight in a
[boss room](#boss-rooms), and then it may lie over other ground, also over water. Enemies feel nothing of any of it.

For example, a small hot room:

1. Make a new room of 24 × 16 tiles. In **Map > Map Properties** add `hot`, choose the type **bool**, and switch it on. Add
   `theme` = `lava`.
2. Insert a teleport near the left edge, and connect it with a room you have.
3. Insert a rectangle of about 200 × 160 near the teleport, with the class `ground` and the string property `kind` = `water`.
4. Insert another one in the middle, with `kind` = `lava`.
5. Insert a point behind it, at least 80 from everything, with the class `volcano`.

Some advice:

- **Water everywhere:** from each place the next pool should be at most 900 of walking away, without crossing lava. The check
  only looks whether there is any at all.
- **Room around pools:** a pool right beside a wall is a trap when hounds come. Put the spitters where they can't see every pool.
- **Near a teleport** there should be usual floor. A teleport, shop, craftsman, start or exit on lava is a mistake.
- **Say it in a sign** in the first hot room of your world. `lava-1.tmj` does.

These are mistakes that the check reports: a hot room without water, lava or a volcano in a room that isn't hot, and a volcano
too close to something.

## Practice rooms

In a room with the map property `practice` (type **bool**, switched on) hits cost no life. Players see "That would have
cost a life" instead. Its enemies leave no coins, and all of them are back when nobody is left in the room. A
practice room needs at least one enemy, none with `wave`, and no boss. See `training.tmj` and `ice-trial.tmj` for examples.

## Coins and shops

Enemies that are shot leave coins. You don't have to set anything for that:

| Enemy | Coins |
|---|---|
| `chaser`, `runner` | 5 for each of its `hits` |
| `shooter`, `sentry`, `bomber` | 10 for each of its `hits` |
| `hound`, `spitter`, `golem` | 20, 30 and 50, however many `hits` they have |
| `boss` | 100 |
| a boss with an arena | 200 |

On Medium and Hard it is half of that. Half of 5 is 3 the first time, 2 the next, and so on.

An enemy that runs into a player or turret, or a bomber that explodes, leaves none, and neither do those that an arena's boss brings.

To add a shop, insert a point and give it the class `shop`. It needs 80 to every wall, door and edge, 100 to
teleports and 200 to enemies. It can't be in an arena or a fight room. A good place is right before one of those.
Players stand next to it and press E.

Every shop sells the same (but shows no hearts to someone who plays alone), in this order:

| | Coins | |
|---|---|---|
| The next character level | 50, then 25 more each time | 1 skill point; 16 is the highest level |
| A health potion | 150 | gives 1 lost life back when it is drunk; 5 at most |
| A mana potion | 40 | fills up the mana when it is drunk; 5 at most |
| 1 lost life | 100 | at once |
| A heart, in groups only | 60 | |

Everyone starts at level 1 with 2 lives. They spend skill points in the bag, at most 5 on each of these: 10% more
attack speed, 5% more walking speed, 20 more mana or 1 more life. Shops sell no buffs and no damage: put `speed` and
`attack-speed` into rooms, and better weapons and upgrades behind bosses.

All 15 levels together cost 3375. Add up the coins of the enemies on the way to see what players can afford.

## Materials and the craftsman

`steel`, `crystal` and `feather` are items that count for the whole group. Each player can use every piece once, also
someone who joins later. A `craftsman` makes eight things of them, one of each for every player:

| | Needs | What it does |
|---|---|---|
| Master rounds | 2 steel, 1 crystal | an upgrade: the weapon's level is 6 higher |
| Power core | 1 steel, 2 crystals | an upgrade: every fourth attack does three times its damage |
| Winged boots | 1 steel, 2 feathers | 25% faster, on top of all buffs |
| Snowshoes | 1 crystal, 1 feather | 10% faster, and deep snow doesn't slow |
| Plate armour | 2 steel, 1 feather | 2 more lives |
| Guardian helmet | 1 crystal, 1 feather | a shield that is back after 15 seconds |
| Heat cloak | 1 steel, 1 crystal, 1 feather | everything heats up only half as fast |
| Obsidian boots | 1 steel, 1 crystal, 1 feather | lava is like usual floor |

All boots share one place, and so do Plate armour and the leather vest, and the Guardian helmet and the leather cap. The
Heat cloak is worn on the shoulders.

8 steel, 7 crystals and 7 feathers are enough for everything. With all eight, a player deals about twice the damage,
so put the pieces where they have to be earned.

To add a craftsman, insert a point and give it the class `craftsman`. The rules for its place are those for a shop, and it
needs 120 to one. A world with materials needs a craftsman, and one with a craftsman enough for at least one thing.

### Crafters of the classes and upgrade gems

A `craftsman` with the property `role` = `hunter`, `mage` or `warrior` makes armour for that class, one of each piece
for every player. Others can only look. Head needs 1 hide and 1 iron, shoulders 2 iron, body 2 hide and 1 iron, boots
2 hide: 5 hide and 4 iron for a whole set. The sample world has 6 of each, lying openly in the levels of the three
kingdoms, and the three crafters stand in the portal yard.

| | Head | Shoulders | Body | Boots |
|---|---|---|---|---|
| Hunter | attacks +15 / 25 / 35% | +2 / 3 / 4 levels | 1 / 2 / 3 lives, attacks +5 / 10 / 15% | speed +15 / 25 / 35% |
| Mage | +2 / 3 / 4 levels | attacks +10 / 20 / 30% | 1 / 2 / 3 lives | speed +15 / 25 / 35% |
| Warrior | 1 / 2 / 3 lives | +2 / 3 / 4 levels | 2 / 3 / 4 lives | speed +15 / 20 / 25% |

These are the tiers 1, 2 and 3. Crafters make tier 1, and each upgrade gem raises a piece by one. Or it gives the
weapon in hand 2 levels for good, 3 times at most. Only the crafter of a player's class uses their gems, and nobody gets
them back. So put the crafters where players can return to. One `gem` counts for everyone in the group.

## Puzzles

A puzzle opens a door, for example one of a room with something good in it. Its parts belong together by a name that you
choose, such as `cellar`: give each part, and the door, the string property `puzzle` with that name. The door is a `door`
with `puzzle` instead of `key`. When all parts are done at the same time, all doors with that name in the room open for
good. Everything that isn't solved yet is as at first once the last player has left the room.

- **Floor plates:** points of the class `plate`, with the property `order` (type **int**): 1, 2, 3 and so on, at least 2 of
  them. Players have to step on them in this order. A wrong one puts all of them out.
- **Targets:** points of the class `target`. A player's shot lights one for 5 seconds. For another time give one of them
  the property `seconds` (type **int**), 2 to 20. Shots fly over plates and levers, but not through blocks.
- **Blocks:** rectangles of 40 × 40 of the class `block`, on the grid of 40, and a `spot` of the same size for each place where
  one has to go. Players push a block by walking against it, one tile at a time, and can't pull it. If it is stuck, they
  keep pushing for 2 seconds, and all blocks of the puzzle go back. Not in a room with a boss or waves.
- **Levers and gates:** these need no `puzzle` and no door. A `gate` is a rectangle with a **Name**, and the property `open`
  (type **bool**) if it is open at first. A `lever` is a point with the string property `gates`: the names of the gates it
  moves, divided by commas. Each time a player steps on it, those that are closed open, and the others close. At most 6
  levers in a room.

One puzzle can have several kinds: `fort-6.tmj` has two blocks and two targets with the same name.

For example, a small room with something in it, and two plates:

1. Draw walls around a place of about 300 × 200, with a gap of 100. Insert an item in it.
2. Insert a rectangle that fills the gap, with the class `door` and the property `puzzle` with the value `cellar`.
3. Insert two points with the class `plate`, at least 60 apart. Give both the property `puzzle` with the value `cellar`, and
   the property `order`, of the type **int**: `1` for the first and `2` for the second.
4. Add a sign that says which comes first.

The check tries every puzzle out. It reports parts that nobody can get to or hit, blocks that can't be pushed onto their
spots, blocks that would shut off a part of the room, and places where a gate could shut players in. So a place behind a
gate needs a lever inside that opens it: a teammate could close it from outside. A block puzzle in a large open room can
be too large to try out: draw walls around it.

Some advice:

- **One thing at a time:** begin with an easy one of each kind, and a sign that says how it works.
- **Give a hint** for the order of plates, in a sign or a letter.
- **Beside the way, not on it:** whoever doesn't like puzzles can walk past.
- **Show the reward:** players see what lies behind a door.
- **Targets** that can't be hit from one place need time: a player walks 240 in a second.

## Doors and cracked walls

They are rectangles that block the way like a wall. Let them fill a gap completely, from wall to wall.

- **Door:** add the string property `key` with the name of its key, written exactly like the key's
  **Name**. The key can lie in any room, and one key can open several doors. A door opens when a player with
  the key walks up to it, and then stays open for everyone.
- **Door for a cleared room:** instead of `key`, add the string property `opens` with the value `cleared`. It
  opens for everyone when all enemies in its room are defeated, also those that a boss calls. They must all be in front of the door, and
  players must be able to come back to those they left behind. On Hard it is open from the start, except in a boss's arena.
- **Cracked wall:** needs nothing else, but there must be `dynamite` somewhere in the world. Players next to it are told
  that dynamite can blow it up, and how to light theirs if they have some, but not where to find it.
- **Door of a puzzle:** instead of `key`, add the string property `puzzle`. See [Puzzles](#puzzles).

Don't make players need a key after a one-way teleport if the key lies before it: whoever forgot it is
stuck. The check below doesn't look for that.

## Check and play it

```
npm run check:world
```

lists every mistake, such as a key that lies behind its own door, or says that the world is fine. Then:

```
npm run dev
```

opens the game for playing alone. It reloads each time you save a room in Tiled.

The server that groups play on (`npm run server`, or the Docker image) has the rooms from when it was
built. Stop it and start it with `npm run server` again, or build the image again, to get your changes.

## Give an item to a player

To help someone, or to try out a room without collecting everything first, you can hand out items. Each item
has an id. These are always the same:

| Id | What it is |
|---|---|
| `speed` | Movement speed, at most 5 |
| `attack-speed` | Attack speed, at most 5 |
| `damage` | An upgrade for 1 level, any number |
| `piercing` | Piercing power |
| `heavy-rounds` | Heavy rounds |
| `shield` | Shield power |
| `life` | An extra life, at once |
| `heart` | A heart |
| `dynamite` | Dynamite. Unlike the one in a room, it is gone once used |
| `turret` | A turret |
| `laser-bot` | Laser bot |
| `blast-wave` | Blast wave |
| `ring-cannon` | Ring cannon |
| `dash` | Dash |
| `ricochet` | Ricochet |
| `frost-rounds` | Frost rounds |
| `shotgun`, `sniper-rifle`, `storm-staff`, `fire-staff`, `sword`, `spear` | A weapon, only for players of its class |
| `google-blaster` | Google blaster, for everyone |
| `leather-cap`, `shoulder-pads`, `leather-vest`, `leather-boots` | Gear. It is put on at once if nothing else is worn there |
| `master-rounds`, `power-core`, `winged-boots`, `snowshoes`, `plate-armour`, `guardian-helmet`, `heat-cloak`, `obsidian-boots` | What a craftsman makes. It uses no material |
| `hunter-hood`, `hunter-cloak`, `hunter-coat`, `hunter-boots`, `mage-hat`, `mage-mantle`, `mage-robe`, `mage-shoes`, `warrior-helm`, `warrior-pauldrons`, `warrior-mail`, `warrior-greaves` | Armour of a class, in tier 1. Only that class gets it |
| `steel`, `crystal`, `feather`, `hide`, `iron`, `gem` | One piece, for everyone in the group |

Keys and letters get their id from their name: `Laser key` is `laser-key`. A second letter of the same name is
`torn-note-2`.

**In a group**, type into the window where the game server runs:

- `items` lists all items of your world with their ids.
- `give laser-key Ana` gives Ana the Laser key.
- `give all Ana` gives Ana everything at once, see below.
- `give heart Ana in Friends` is for when several players are called Ana: it means the one in the group Friends.

**In a solo adventure**, press F12 in the browser, open the Console, and type:

- `adventure.items()`
- `adventure.give("laser-key")`
- `adventure.give("all")`

This doesn't work in a group: there only the host can give items.

**Everything at once** is for trying out whether all rewards work. `all` tops the player up to 5 of each speed buff,
2 upgrades for damage, one of every other item, of the weapons and armour of their class and of what a craftsman makes, all keys and letters, the lives of all arena bosses, and 1000 coins. It only adds
what is missing, so lost lives stay lost, and typing it twice changes nothing. Bosses and doors stay as they are.

## Move a player

In the same places you can send a player to another room, to try it out, to bring a late friend to the group, or
to help someone who is stuck. A room's id is its file name without `.tmj`.

**In a group**, type into the window where the game server runs:

- `rooms` lists all rooms with their ids.
- `teleport Ana throne` sends Ana to the throne room.
- `teleport Ana Ben` sends Ana to where Ben is, even if Ben is dead.
- `teleport Ana throne in Friends` means the Ana in the group Friends.

**In a solo adventure**, in the browser's console:

- `adventure.rooms()`
- `adventure.teleport("throne")`

Players arrive at the teleport where they would first come in on foot, and are safe for 1 second. This also works
into and out of arenas and fight rooms during a fight. When the last living player is taken out, the fight starts over.

Doors on the way stay locked. Someone who was sent past one may not be able to walk back, so send them again. Dead
players can't be moved, but you can bring them back.

## Bring a dead player back

A dead player can go on without a heart, also when everyone is dead and the screen says "Adventure lost".

**In a group**, type into the window where the game server runs:

- `respawn Ana` brings Ana back.
- `respawn Ana in Friends` means the Ana in the group Friends.

**In a solo adventure**, in the browser's console:

- `adventure.respawn()`

Players stand up where they died, with all the lives they had at most, and are safe for 2 seconds. They still have
their things; their hearts lie there, unless someone took them. A lost adventure goes on where it stopped. That only works until someone
continues or starts it again, so tell the others not to press Space, Enter or the screen. In a group, bring back one player after the other.
