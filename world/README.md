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

Hold Ctrl while drawing to snap to the grid, or turn on **View > Snapping > Snap to Grid**.

Leave enough space:

- ways through at least 40 wide
- 20 from a teleport to any wall or edge, and 80 from the start and the exit
- 100 between two teleports, and between a teleport and the start or exit

## Connect it

Select a teleport and add a custom string property called `to`. Its value is where the teleport leads,
written as `room/teleport`:

- In `hall`, a teleport `T3` with `to` = `attic/T1` takes players to the teleport `T1` in `attic`.
- To let them come back, give `T1` in `attic` the property `to` = `hall/T3`.
- A teleport without `to` only receives players, so the way there is one-way. Make sure they can still
  get to the exit from there: the check below doesn't look for dead ends.

## Check and play it

```
npm run check:world
```

lists every mistake, or says that the world is fine. Then:

```
npm run dev
```

opens the game for playing alone. It reloads each time you save a room in Tiled.

The server that groups play on (`npm run server`, or the Docker image) has the rooms from when it was
built. Stop it and start it with `npm run server` again, or build the image again, to get your changes.
