# Design

## Context

This change extends the existing game (see proposal.md, "Why"). The pieces it touches:

- **Simulation** (`src/game/`): pure and tick-based. `step(state, input)` runs once per 1/60 s tick.
- **`InputState`**: currently holds four direction flags and a one-tick `action` flag. `action` is set by a Space or Enter press and used to start or restart a run.
- **Keyboard** (`src/input/keyboard.ts`): already tracks held keys by `KeyboardEvent.code`.
- **Score**: worked out fresh every tick from run time and wave number (`src/game/scoring.ts`).
- **Canvas**: the fixed 960×640 arena is scaled with CSS to fit the window (`src/render/render.ts`).

The new behaviour is defined in `specs/player-shooting` and the modified `specs/game-session`.

## Goals / Non-Goals

**Goals:**
- Keep shooting in the pure simulation, so every scenario can be unit-tested without a browser, exactly as with the existing rules.
- Read the mouse in one small new module that hands the simulation an aim point in arena units. Nothing in the simulation knows about pixels.
- A fast bullet must never pass through an enemy between ticks.

**Non-Goals:**
- A general weapons system. One gun with fixed numbers is enough until a weapon power-up exists.
- Pooling bullet objects. At most about 10 bullets exist at once (6 per second, about 1.6 s to cross the arena), so plain arrays are fine.

## Decisions

### 1. Input: a held `fire` flag and an `aim` point
`InputState` gains:
- `fire: boolean`: Space is held right now. Enter is deliberately excluded.
- `aim: Vec | null`: the cursor's last known position over the game, in arena units. It is `null` until the cursor has been over the game.

`action` stays as it is, so a Space press still starts and restarts runs.

- *Alternative considered:* reusing `action` for firing. It's set for one tick per press, but firing needs "held", and the two meanings clash on the start screen.

### 2. Aim is worked out in the simulation
Each tick, if `aim` is set and not exactly on the player, `state.aimDir` becomes the unit vector from the player toward it. Otherwise it keeps its previous value. `startRun` resets it to `{ x: 1, y: 0 }`, which is "right".

Keeping the direction in state, rather than recomputing it from the raw cursor, is what makes "cursor on the centre keeps the previous direction" testable.

### 3. Fire cooldown counts down in ticks
- `state.fireCooldownTicks` decreases by one each tick, but never below 0.
- When `fire` is held and the cooldown is 0, a bullet spawns at the player's centre with velocity `aimDir × 600`, and the cooldown is set to 10.

With this, holding Space for 60 ticks fires on ticks 1, 11, 21, 31, 41 and 51, which is exactly 6 bullets. Tapping can't fire faster, because the cooldown runs whether or not Space is held.

### 4. Swept bullet hits
Each tick a bullet moves 10 units, while it and an enemy only overlap within a combined radius of 16. That means a bullet could skip past an enemy it only grazes.

So hit testing measures the distance from the enemy's centre to the line the bullet travelled during that tick, from its previous position to its new one, and counts a hit if that distance is less than 16. That catches every hit.

When several enemies are hit on the same tick, the first one in array order is destroyed. That satisfies the one-bullet, one-enemy rule and stays deterministic.

### 5. Order within a tick

```
movePlayer → updateAim → fire → moveBullets (cull off-arena)
→ advanceWave → moveEnemies → bulletHits → powerUps
→ enemyCollisions (player) → score
```

Bullet hits come before player–enemy collisions, so a point-blank shot that kills an enemy saves the player on that tick.

Bullets that are still flying stay in play when a new wave starts. Only enemies are cleared.

### 6. Scoring adds a kill count
`state.kills` counts only bullet kills. The score becomes:

```
10 × wholeSeconds + 100 × (wave − 1) + 25 × kills
```

The score is still worked out fresh each tick, so nothing can drift. Shield-absorbed enemies don't increment `kills`.

### 7. Mouse module
`src/input/mouse.ts` listens for `pointermove` on the window and converts the position to arena units:

```
x = (clientX − rect.left) / rect.width × 960
y = (clientY − rect.top) / rect.height × 640
```

`rect` is the canvas's `getBoundingClientRect()`. The point is stored only while it falls inside the canvas, which keeps "last known position over the game" automatically.

The canvas gets `cursor: crosshair`.

### 8. Rendering
- Bullets are small bright yellow circles.
- A short aim line runs from the player toward `aimDir`, so the aim is visible even when the cursor is far away.
- The start screen's controls hint adds "Aim: mouse · Shoot: hold Space".

## Risks / Trade-offs

- **The first Space press both starts a run and fires.** Pressing Space on the start screen starts the run, and if it's still held on the next tick the player fires. → Accepted. It's harmless and feels responsive.
- **Shooting may make the game too easy**, since enemies have 1 HP and are slower than the player. → Every number lives in `constants.ts`. Rebalancing (more enemies, a slower fire rate) is a follow-up change once it has been play-tested.
- **Holding Space makes some browsers' assistive tools repeat keys.** → The game uses held state, not key repeat, and Space already calls `preventDefault`.
