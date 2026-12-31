# Making rooms for Adventure

Every `.tmj` file in this folder is one room of the adventure world. You draw rooms in
[Tiled](https://www.mapeditor.org/), a free map editor.

The quickest start: open `hall.tmj` in Tiled and look around, or copy a room and change it.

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
   a string called `title`, such as `Dusty Attic` (at most 20 characters).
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
| `enemy` | Insert Point (I) | An enemy. See [Enemies](#enemies). |
| `shop` | Insert Point (I) | A shop. See [Coins and shops](#coins-and-shops). |

Hold Ctrl while drawing to snap to the grid, or turn on **View > Snapping > Snap to Grid**.

Leave enough space:

- ways through at least 40 wide
- 20 from a teleport or an item to any wall, door or edge, and 80 from the start, the exit and a shop
- 100 between two teleports, and between a teleport or shop and the start or exit, or each other
- 20 from an enemy to any wall, door or edge (50 for a boss of any kind), and 200 to every teleport, shop and the start

## Connect it

Select a teleport and add a custom string property called `to`. Its value is where the teleport leads,
written as `room/teleport`:

- In `hall`, a teleport `T3` with `to` = `attic/T1` takes players to the teleport `T1` in `attic`.
- To let them come back, give `T1` in `attic` the property `to` = `hall/T3`.
- A teleport without `to` only receives players, so the way there is one-way. Make sure they can still
  get to the exit from there: the check below doesn't look for dead ends.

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
| `piercing` | A power: every shot does 1 more damage until the adventure ends. | |
| `shield` | A power: takes one hit, and is back 30 seconds later, until the adventure ends. | |
| `heavy-rounds` | Ammunition: every shot does 3 more damage until the adventure ends, and flies on through what it defeats. A second box adds nothing. | the property `appears` = `boss-defeated`: only bosses leave them |
| `letter` | A piece of paper with your text. | the property `text` |
| `heart` | Brings a dead teammate back, once. It does nothing for someone who plays alone. | |

Names have at most 24 characters. The first player to walk over an item gets it. When someone leaves the
group, everything but their buffs and powers stays where they stood, their coins too.

### Write a letter

1. Insert a point, and give it the class `item`.
2. Give it a **Name**: this is the title players see, such as `Torn note`.
3. Add the property `kind` with the value `letter`.
4. Add the property `text`, also a string, and write your text in it (at most 1000 characters). For more
   than one line, click the **…** button next to the value: it opens a window where you can press Enter.

Players open their inventory with B and choose the letter to read it. Only the player who picked it up can
read it, so put several copies in the room if everyone should.

## Enemies

An `enemy` needs the string property `kind`, like an item. With the property `hits` (type **int**) you choose
how many hits it takes:

| `kind` | What it does | `hits` |
|---|---|---|
| `chaser` | Runs at players. Red takes 1 hit, yellow 2, green 3 and white 4. | 1 to 4, or 1 without it |
| `shooter` | Walks slowly and shoots at players. | 1 to 4, or 1 without it |
| `boss` | Big and slow, shoots three shots at once. | 1 to 500, or 50 without it |
| `laser-boss` | Marks three strips for 1 second, then fires lasers along them. Walls stop them. | 1 to 5000, or 1000 without it |
| `wave-boss` | Sends out slow rings that hurt everyone who isn't behind a wall. Its room needs walls. | 1 to 5000, or 1000 without it |

For example, a shooter that takes 2 hits:

1. Insert a point, and give it the class `enemy`.
2. Add the property `kind` with the value `shooter`.
3. Add the property `hits`, choose the type **int**, and enter `2`.

Enemies stand still until a player comes within 400 with no wall in between, or shoots them. They never leave
their room. When the last player leaves the room, they go back to their places. Once defeated, they are gone until
the adventure starts again. A `laser-boss` and a `wave-boss` are different: see [Arenas](#arenas).
So are enemies that come in waves: see [Fight rooms](#fight-rooms).

Players have 2 lives. Defeating a `laser-boss` or `wave-boss` gives a new one to everyone alive, and some of the
power-ups in its arena are lives. So be careful with numbers:

- Start with 2 to 4 enemies per screen, and mostly red ones.
- Put enemies behind corners, so that players can take them on one after another.
- A player without upgrades shoots 6 times a second: a `boss` with 50 hits takes about 10 seconds of good aim.
- For groups, put a heart in every second room or so. When nobody has one, the dead stay dead.
- The whole world can have 150 enemies, and each room one boss of any kind. An arena's boss brings new
  enemies, but never more than fit into these 150.

## Boss rooms

In a room with a boss, enemies and items can wait for the fight. Give them the string property `appears`:

| On | Value | What happens |
|---|---|---|
| a `chaser` or `shooter` | `boss-half` | It comes when the boss has half its health left. Its place is marked for 1 second first. |
| an `item` of any kind | `boss-defeated` | It lies there once the boss is defeated. Until then nobody sees it. |

For example, a key that the boss leaves behind:

1. Insert a point near the boss, and give it the class `item` and a **Name**, such as `Sun key`.
2. Add the property `kind` with the value `key`.
3. Add the property `appears`, also a string, with the value `boss-defeated`.

What makes a good boss room:

- **Size:** 2 × 2 screens, with the boss in the middle and the teleport in a corner. A boss needs ways at least 100
  wide, or it gets stuck.
- **Laser boss:** some pillars of about 100 × 100, at least 150 apart. Players stand behind them or step out of the
  strips, so leave room to the side.
- **Wave boss:** walls of about 20 × 160 on all sides of the boss, 200 to 350 away from it. Its first ring starts 3
  seconds after it sees a player, and then one comes every 5 seconds. From everywhere in the room the next wall
  should be at most 400 away. The check only looks whether there is a wall at all.
- **Called enemies:** 2 or 3, at least 300 away from where players fight, not next to the teleport. When an arena's
  boss is defeated, they disappear with it, even if it hasn't called them yet.
- **Reward:** a power or a key next to the boss's place. A heart near the teleport helps groups to try again.
- **The plain boss:** players can leave its room through the teleport at any time. It then goes back to its place, but
  keeps its damage.

## Arenas

A room with a `laser-boss` or a `wave-boss` is an arena. You don't have to set anything for that. In an arena:

- **Nobody gets out** before the boss is defeated. Teleports that lead to other rooms are closed and look red.
  Teammates can still come in.
- **The boss wakes** as soon as a player arrives, wherever it stands. It regains 5 health every second.
- **New enemies** come every 10 seconds: 8 chasers and 2 shooters that take 1 hit each. They appear anywhere that
  players can walk to, at least 200 away from them.
- **Power-ups** appear for every 100 damage: more damage, faster shots, faster walking, a shield or a life. Players
  keep them until the adventure ends, so the next boss is easier.
- **If everyone in it dies** while a teammate lives elsewhere, the boss gets all its health back.
- **When the boss is defeated,** all enemies in the room disappear with it, and the teleports open.

You choose how long the fight is with `hits`. With 1000, someone alone who hits with half their shots needs about
4 to 6 minutes. With much less than half, healing takes back most of what they do. For a short fight try 300.

These are mistakes that the check reports:

- **No way out:** an arena needs at least one teleport that leads to another room.
- **Start or exit in an arena:** put them in other rooms.
- **A boss nobody can reach,** such as one behind a door whose key lies in another room: players would be locked in
  for good.

For example, a small arena with a wave boss:

1. Make a new room of 48 × 32 tiles. Insert a point near the left edge, with the class `teleport`, the name `T1`,
   and the string property `to` that leads to a room you have, such as `hall/T9`. Add the other end there too.
2. Insert a point in the middle, with the class `enemy`, the property `kind` with the value `wave-boss`, and the
   property `hits`, of the type **int**, with the value `300`.
3. Draw four walls of about 20 × 160 around it, 200 to 350 away, one on each side.

## Fight rooms

A room whose enemies come in waves is a fight room: nobody gets out until all of them are defeated. All you have to
do is give every enemy in the room the property `wave` (type **int**): the wave it comes with, from `1` to `5`.

- **It begins** when a player arrives. Red crosses mark for 1 second where the enemies of wave 1 will stand. They
  go for the players at once, wherever those are.
- **The next wave** comes when nobody of the one before is left. Players see "Wave 2 of 3" and how many are left.
- **The teleports** to other rooms are closed and look red until the last wave is defeated. Teammates can still come
  in. Afterwards the room stays empty until the adventure starts again.
- **If everyone in it dies** while a teammate lives elsewhere, the next one to enter starts again with wave 1.

For example, a room with two waves:

1. Make a new room of 40 × 24 tiles. Insert a point near the left edge with the class `teleport`, the name `T1`, and
   the string property `to` that leads to a room you have, such as `hall/T9`. Add the other end there too.
2. Insert four points with the class `enemy`, at least 200 from the teleport. Give each the string property `kind`
   with the value `chaser`, and the property `wave`, of the type **int**, with the value `1`.
3. Insert three more, one of them with the `kind` `shooter`, and give these the `wave` `2`.
4. Draw some walls of about 160 × 20 to run around.

These are mistakes that the check reports: an enemy without `wave` in such a room, a missing number (waves 1 and 3, but
no 2), a boss, a shop, the start or the exit in it, no teleport that leads out, and an enemy nobody can reach.

Some advice: 5 to 8 enemies in the first wave, a few more in each later one, at the edges and on all sides. Rooms of
up to 3 × 3 screens work best: enemies further than 4000 away don't find the way to a player.

## Coins and shops

Enemies that are shot leave coins. You don't have to set anything for that:

| Enemy | Coins |
|---|---|
| `chaser` | 5 for each of its `hits` |
| `shooter` | 10 for each of its `hits` |
| `boss` | 100 |
| `laser-boss`, `wave-boss` | 200 |

An enemy that runs into a player or turret leaves none, and neither do those that an arena's boss brings.

To add a shop, insert a point and give it the class `shop`. It needs 80 to every wall, door and edge, 100 to
teleports and 200 to enemies. It can't be in an arena or a fight room. A good place is right before one of those.
Players stand next to it and press E.

Every shop sells the same, for each player 2 levels of each in the whole adventure:

| | First | Second |
|---|---|---|
| Attack speed | 60 | 120 |
| Movement speed | 40 | 80 |
| Damage | 80 | 160 |
| A heart, for groups only | 60 | 60, and as many as they want |

All levels together cost 540. Add up the coins of the enemies on the way to see what players can afford.

## Doors and cracked walls

They are rectangles that block the way like a wall. Let them fill a gap completely, from wall to wall.

- **Door:** add the string property `key` with the name of its key, written exactly like the key's
  **Name**. The key can lie in any room, and one key can open several doors. A door opens when a player with
  the key walks up to it, and then stays open for everyone.
- **Door for a cleared room:** instead of `key`, add the string property `opens` with the value `cleared`. It
  opens for everyone when all enemies in its room are defeated, also those that a boss calls. They must all be in front of the door, and
  players must be able to come back to those they left behind.
- **Cracked wall:** needs nothing else, but there must be `dynamite` somewhere in the world.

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
