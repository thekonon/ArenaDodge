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

Hold Ctrl while drawing to snap to the grid, or turn on **View > Snapping > Snap to Grid**.

Leave enough space:

- ways through at least 40 wide
- 20 from a teleport or an item to any wall, door or edge, and 80 from the start and the exit
- 100 between two teleports, and between a teleport and the start or exit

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
| `letter` | A piece of paper with your text. | the property `text` |

Names have at most 24 characters. The first player to walk over an item gets it. When someone leaves the
group, everything but their buffs stays where they stood.

### Write a letter

1. Insert a point, and give it the class `item`.
2. Give it a **Name**: this is the title players see, such as `Torn note`.
3. Add the property `kind` with the value `letter`.
4. Add the property `text`, also a string, and write your text in it (at most 1000 characters). For more
   than one line, click the **…** button next to the value: it opens a window where you can press Enter.

Players open their inventory with B and choose the letter to read it. Only the player who picked it up can
read it, so put several copies in the room if everyone should.

## Doors and cracked walls

Both are rectangles that block the way like a wall. Let them fill a gap completely, from wall to wall.

- **Door:** add the string property `key` with the name of its key, written exactly like the key's
  **Name**. The key can lie in any room, and one key can open several doors. A door opens when a player with
  the key walks up to it, and then stays open for everyone.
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
